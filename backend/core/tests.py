from django.test import TestCase
from django.urls import reverse
from rest_framework import status
from django.contrib.auth import get_user_model
from rest_framework.test import APIClient
from core.models import AppConfig, ClientError, Feedback, DetectionFeedback

User = get_user_model()


class CoreOpsTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.user = User.objects.create_user(
            email='opsuser@focusmate.ai',
            password='Password123!',
        )
        self.staff_user = User.objects.create_user(
            email='adminops@focusmate.ai',
            password='Password123!',
            is_staff=True,
        )

    def test_health_check_endpoint(self):
        url = reverse('health-check')
        response = self.client.get(url)
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        data = response.json()
        self.assertEqual(data["status"], "ok")
        self.assertEqual(data["service"], "FocusMate AI")
        self.assertEqual(data["module"], 8)
        self.assertIn("timestamp", data)

    def test_readiness_endpoint(self):
        url = reverse('readiness-probe')
        response = self.client.get(url)
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        data = response.json()
        self.assertTrue(data["ready"])
        self.assertEqual(data["checks"]["database"], "ok")
        self.assertEqual(data["checks"]["cache"], "ok")

    def test_version_endpoint(self):
        url = reverse('version-info')
        response = self.client.get(url)
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        data = response.json()
        self.assertEqual(data["version"], "1.0.0")
        self.assertIn("environment", data)

    def test_remote_config_endpoint(self):
        url = reverse('remote-config')
        response = self.client.get(url)
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        data = response.json()
        self.assertIn("maintenance_mode", data)
        self.assertIn("coach_enabled", data)
        self.assertIn("social_enabled", data)
        self.assertFalse(data["maintenance_mode"])

    def test_client_error_logging(self):
        url = reverse('client-errors')
        payload = {
            "fingerprint": "a1b2c3d4e5f600112233445566778899aabbccddeeff00112233445566778899",
            "message": "Cannot read property of undefined",
            "component_stack": "App.jsx:10",
            "app_version": "1.0.0"
        }
        response = self.client.post(url, payload, format='json')
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(ClientError.objects.count(), 1)
        err = ClientError.objects.first()
        self.assertEqual(err.message, "Cannot read property of undefined")
        self.assertEqual(err.count, 1)

        # Repeating the error should increment count (deduplication)
        response2 = self.client.post(url, payload, format='json')
        self.assertEqual(response2.status_code, status.HTTP_201_CREATED)
        self.assertEqual(ClientError.objects.count(), 1)
        err.refresh_from_db()
        self.assertEqual(err.count, 2)

    def test_feedback_submission(self):
        url = reverse('feedback')
        payload = {
            "category": "feature",
            "message": "Please add dark mode toggle for video stream.",
        }
        # Anonymous submission
        response = self.client.post(url, payload, format='json')
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(Feedback.objects.count(), 1)

        # Authenticated submission
        self.client.force_authenticate(user=self.user)
        payload_auth = {
            "category": "bug",
            "message": "Audio volume slider resets on refresh.",
        }
        response_auth = self.client.post(url, payload_auth, format='json')
        self.assertEqual(response_auth.status_code, status.HTTP_201_CREATED)
        self.assertEqual(Feedback.objects.count(), 2)
        fb = Feedback.objects.filter(category="bug").first()
        self.assertEqual(fb.user, self.user)

    def test_detection_feedback_privacy(self):
        url = reverse('detection-feedback')
        payload = {
            "alert_type": "drowsy",
            "alert_level": 2,
            "verdict": "false_alarm",
            "sensitivity": "medium",
            "reading_mode": True,
            "ear_value": 0.22,
            "mar_value": 0.15,
            "perclos_value": 0.05,
        }
        # Must succeed and NEVER store images or landmarks
        response = self.client.post(url, payload, format='json')
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(DetectionFeedback.objects.count(), 1)
        df = DetectionFeedback.objects.first()
        self.assertEqual(df.alert_type, "drowsy")
        self.assertEqual(df.verdict, "false_alarm")
        self.assertEqual(float(df.ear_value), 0.22)

    def test_ops_stats_rbac(self):
        url = reverse('ops-stats')
        # Anonymous blocked
        res_anon = self.client.get(url)
        self.assertEqual(res_anon.status_code, status.HTTP_401_UNAUTHORIZED)

        # Normal user blocked
        self.client.force_authenticate(user=self.user)
        res_user = self.client.get(url)
        self.assertEqual(res_user.status_code, status.HTTP_403_FORBIDDEN)

        # Staff user allowed
        self.client.force_authenticate(user=self.staff_user)
        res_staff = self.client.get(url)
        self.assertEqual(res_staff.status_code, status.HTTP_200_OK)
        data = res_staff.json()
        self.assertIn("total_users", data)
        self.assertIn("active_users_24h", data)
