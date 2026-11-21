import uuid
from datetime import timedelta
from django.utils import timezone
from django.test import TestCase
from django.contrib.auth import get_user_model
from rest_framework.test import APIClient
from rest_framework import status
from studies.models import Subject, StudySession, SessionEvent

User = get_user_model()


class StudySessionAndSubjectTests(TestCase):
    def setUp(self):
        self.user_a = User.objects.create_user(email='user_a@focusmate.ai', password='PassUserA123!')
        self.user_b = User.objects.create_user(email='user_b@focusmate.ai', password='PassUserB123!')

        self.client_a = APIClient()
        self.client_b = APIClient()

        # Generate tokens
        from rest_framework_simplejwt.tokens import RefreshToken
        token_a = str(RefreshToken.for_user(self.user_a).access_token)
        token_b = str(RefreshToken.for_user(self.user_b).access_token)

        self.client_a.credentials(HTTP_AUTHORIZATION=f'Bearer {token_a}')
        self.client_b.credentials(HTTP_AUTHORIZATION=f'Bearer {token_b}')

        self.subject_a = Subject.objects.create(user=self.user_a, name='Physics', color='#38bdf8')

        self.subjects_url = '/api/v1/subjects/'
        self.sessions_url = '/api/v1/sessions/'
        self.bulk_sessions_url = '/api/v1/sessions/bulk/'

    def test_subject_crud_and_user_isolation(self):
        # User A creates a subject
        resp = self.client_a.post(self.subjects_url, {'name': 'Chemistry', 'color': '#34d399'}, format='json')
        self.assertEqual(resp.status_code, status.HTTP_201_CREATED)
        chem_id = resp.data['id']

        # User B cannot see User A's subjects
        list_b = self.client_b.get(self.subjects_url)
        self.assertEqual(len(list_b.data), 0)

        # User B cannot retrieve, patch or delete User A's subject (returns 404)
        detail_b = self.client_b.get(f'/api/v1/subjects/{chem_id}/')
        self.assertEqual(detail_b.status_code, status.HTTP_404_NOT_FOUND)

        patch_b = self.client_b.patch(f'/api/v1/subjects/{chem_id}/', {'name': 'Hacked'}, format='json')
        self.assertEqual(patch_b.status_code, status.HTTP_404_NOT_FOUND)

        del_b = self.client_b.delete(f'/api/v1/subjects/{chem_id}/')
        self.assertEqual(del_b.status_code, status.HTTP_404_NOT_FOUND)

        # User A can patch and delete
        del_a = self.client_a.delete(f'/api/v1/subjects/{chem_id}/')
        self.assertEqual(del_a.status_code, status.HTTP_204_NO_CONTENT)

    def test_subject_max_30_limit(self):
        for i in range(29): # already has 1 ('Physics')
            Subject.objects.create(user=self.user_a, name=f'Subj {i}')

        # 31st subject should be rejected
        resp = self.client_a.post(self.subjects_url, {'name': 'Overflow Subject'}, format='json')
        self.assertEqual(resp.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn('30 subjects', str(resp.data))

    def test_session_create_valid_and_server_focus_score(self):
        now = timezone.now()
        start = now - timedelta(minutes=10)
        end = now
        duration = 600 # 10 min

        client_id = str(uuid.uuid4())
        payload = {
            'client_id': client_id,
            'subject': self.subject_a.id,
            'started_at': start.isoformat(),
            'ended_at': end.isoformat(),
            'duration_seconds': duration,
            'focused_seconds': 400,
            'reading_seconds': 100,
            'distracted_seconds': 60,
            'drowsy_seconds': 30,
            'away_seconds': 10,
            'focus_score': 99.9, # Client sent bogus 99.9% score
            'timeline': 'F' * 50 + 'R' * 10, # 60 buckets (600 / 10 = 60)
            'notes': 'Good session on Mechanics',
            'events': [
                {'type': 'mode_reading_on', 'offset_seconds': 120, 'payload': {'pitch': 22.0}},
                {'type': 'alert_l1', 'offset_seconds': 350, 'payload': {'reason': 'gaze_away'}}
            ]
        }

        resp = self.client_a.post(self.sessions_url, payload, format='json')
        self.assertEqual(resp.status_code, status.HTTP_201_CREATED)

        # Server-side recomputed focus_score: (400 + 100) / 600 * 100 = 83.3%
        self.assertEqual(resp.data['focus_score'], 83.3)
        self.assertEqual(len(resp.data['events']), 2)

    def test_session_idempotent_creation_by_client_id(self):
        now = timezone.now()
        client_id = str(uuid.uuid4())
        payload = {
            'client_id': client_id,
            'started_at': (now - timedelta(minutes=5)).isoformat(),
            'ended_at': now.isoformat(),
            'duration_seconds': 300,
            'focused_seconds': 300,
            'timeline': 'F' * 30,
        }

        # 1st creation -> 201 Created
        resp1 = self.client_a.post(self.sessions_url, payload, format='json')
        self.assertEqual(resp1.status_code, status.HTTP_201_CREATED)
        session_id = resp1.data['id']

        # 2nd creation with exact same client_id -> 200 OK (idempotent, returns existing)
        resp2 = self.client_a.post(self.sessions_url, payload, format='json')
        self.assertEqual(resp2.status_code, status.HTTP_200_OK)
        self.assertEqual(resp2.data['id'], session_id)

        # Ensure database count is still exactly 1
        self.assertEqual(StudySession.objects.filter(user=self.user_a, client_id=client_id).count(), 1)

    def test_session_validation_rejections(self):
        now = timezone.now()

        # 1. Under 30 seconds rejected
        short_payload = {
            'client_id': str(uuid.uuid4()),
            'started_at': (now - timedelta(seconds=20)).isoformat(),
            'ended_at': now.isoformat(),
            'duration_seconds': 20,
            'focused_seconds': 20,
            'timeline': 'FF',
        }
        res_short = self.client_a.post(self.sessions_url, short_payload, format='json')
        self.assertEqual(res_short.status_code, status.HTTP_400_BAD_REQUEST)

        # 2. State time sum mismatch > 5% rejected
        mismatch_payload = {
            'client_id': str(uuid.uuid4()),
            'started_at': (now - timedelta(minutes=5)).isoformat(),
            'ended_at': now.isoformat(),
            'duration_seconds': 300,
            'focused_seconds': 100, # sum = 100 != 300 (diff 200 > 15 tolerance)
            'timeline': 'F' * 30,
        }
        res_mismatch = self.client_a.post(self.sessions_url, mismatch_payload, format='json')
        self.assertEqual(res_mismatch.status_code, status.HTTP_400_BAD_REQUEST)

        # 3. Invalid timeline characters rejected
        invalid_tl_payload = {
            'client_id': str(uuid.uuid4()),
            'started_at': (now - timedelta(minutes=5)).isoformat(),
            'ended_at': now.isoformat(),
            'duration_seconds': 300,
            'focused_seconds': 300,
            'timeline': 'F' * 29 + 'X', # 'X' is invalid
        }
        res_tl = self.client_a.post(self.sessions_url, invalid_tl_payload, format='json')
        self.assertEqual(res_tl.status_code, status.HTTP_400_BAD_REQUEST)

    def test_bulk_session_sync_207_multi_status(self):
        now = timezone.now()
        cid1 = str(uuid.uuid4())
        cid2 = str(uuid.uuid4())

        bulk_data = [
            # Item 1: Valid
            {
                'client_id': cid1,
                'started_at': (now - timedelta(minutes=10)).isoformat(),
                'ended_at': (now - timedelta(minutes=5)).isoformat(),
                'duration_seconds': 300,
                'focused_seconds': 300,
                'timeline': 'F' * 30,
            },
            # Item 2: Invalid (duration < 30s)
            {
                'client_id': cid2,
                'started_at': (now - timedelta(seconds=15)).isoformat(),
                'ended_at': now.isoformat(),
                'duration_seconds': 15,
                'focused_seconds': 15,
            }
        ]

        resp = self.client_a.post(self.bulk_sessions_url, bulk_data, format='json')
        self.assertEqual(resp.status_code, status.HTTP_207_MULTI_STATUS)
        results = resp.data['results']
        self.assertEqual(len(results), 2)
        self.assertEqual(results[0]['status'], 'created')
        self.assertEqual(results[1]['status'], 'error')

        # Retry item 1 -> duplicate status
        resp2 = self.client_a.post(self.bulk_sessions_url, [bulk_data[0]], format='json')
        self.assertEqual(resp2.data['results'][0]['status'], 'duplicate')

    def test_cross_user_session_isolation(self):
        now = timezone.now()
        session_a = StudySession.objects.create(
            client_id=uuid.uuid4(),
            user=self.user_a,
            started_at=now - timedelta(minutes=5),
            ended_at=now,
            duration_seconds=300,
            focused_seconds=300,
            focus_score=100.0,
            timeline='F' * 30,
        )

        # User B cannot access User A's session -> 404
        resp_b = self.client_b.get(f'/api/v1/sessions/{session_a.id}/')
        self.assertEqual(resp_b.status_code, status.HTTP_404_NOT_FOUND)

        del_b = self.client_b.delete(f'/api/v1/sessions/{session_a.id}/')
        self.assertEqual(del_b.status_code, status.HTTP_404_NOT_FOUND)

    def test_csv_export_and_today_summary(self):
        self.user_a.profile.timezone = 'UTC'
        self.user_a.profile.save()

        now = timezone.now()
        StudySession.objects.create(
            client_id=uuid.uuid4(),
            user=self.user_a,
            started_at=now - timedelta(minutes=2),
            ended_at=now,
            duration_seconds=120,
            focused_seconds=120,
            reading_seconds=0,
            focus_score=100.0,
            timeline='F' * 12,
        )

        # CSV Export
        csv_resp = self.client_a.get('/api/v1/sessions/export.csv')
        self.assertEqual(csv_resp.status_code, status.HTTP_200_OK)
        self.assertEqual(csv_resp['Content-Type'], 'text/csv')
        self.assertIn('duration_seconds', csv_resp.content.decode('utf-8'))

        # Today Summary
        summary_resp = self.client_a.get('/api/v1/sessions/today/')
        self.assertEqual(summary_resp.status_code, status.HTTP_200_OK)
        self.assertEqual(summary_resp.data['session_count'], 1)
        self.assertEqual(summary_resp.data['total_minutes'], 2)

    def test_phone_fields_validation(self):
        # 1. Valid payload with phone fields
        valid_payload = {
            'client_id': str(uuid.uuid4()),
            'started_at': '2026-05-10T10:00:00Z',
            'ended_at': '2026-05-10T10:30:00Z',
            'duration_seconds': 1800,
            'focused_seconds': 1500,
            'distracted_seconds': 300,
            'timeline': 'F' * 150 + 'D' * 30,
            'phone_seconds': 120,
            'phone_count': 3,
            'phone_detection_active_seconds': 1750,
            'phone_frames_checked': 5200,
            'phone_visible_idle_seconds': 400,
            'phone_allowed_seconds': 60,
            'phone_model_version': 'efficientdet-lite0-v1',
        }
        res = self.client_a.post('/api/v1/sessions/', valid_payload, format='json')
        self.assertEqual(res.status_code, status.HTTP_201_CREATED)
        self.assertEqual(res.data['phone_seconds'], 120)
        self.assertEqual(res.data['phone_count'], 3)

        # 2. Invalid: phone_seconds > distracted_seconds + 10
        invalid_phone_sec = dict(
            valid_payload,
            client_id=str(uuid.uuid4()),
            focused_seconds=1500,
            distracted_seconds=300,
            phone_seconds=320,
        )
        res_inv1 = self.client_a.post('/api/v1/sessions/', invalid_phone_sec, format='json')
        self.assertEqual(res_inv1.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn('phone_seconds', str(res_inv1.data))

        # 3. Invalid: phone_detection_active_seconds > duration_seconds
        invalid_active = dict(valid_payload, client_id=str(uuid.uuid4()), phone_detection_active_seconds=2000, duration_seconds=1800)
        res_inv2 = self.client_a.post('/api/v1/sessions/', invalid_active, format='json')
        self.assertEqual(res_inv2.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn('phone_detection_active_seconds', str(res_inv2.data))

        # 4. Invalid: phone_count > 200
        invalid_count = dict(valid_payload, client_id=str(uuid.uuid4()), phone_count=205)
        res_inv3 = self.client_a.post('/api/v1/sessions/', invalid_count, format='json')
        self.assertEqual(res_inv3.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn('phone_count', str(res_inv3.data))

    def test_phone_privacy_invariants(self):
        """
        Phone detection metrics must NEVER be leaked to shared / public endpoints
        like circle activity, parent views, or public leaderboards.
        """
        now = timezone.now()
        StudySession.objects.create(
            client_id=uuid.uuid4(),
            user=self.user_a,
            started_at=now - timedelta(minutes=25),
            ended_at=now,
            duration_seconds=1500,
            focused_seconds=1200,
            distracted_seconds=300,
            phone_seconds=200,
            phone_count=4,
            phone_detection_active_seconds=1500,
            focus_score=80.0,
            timeline='F' * 120 + 'D' * 30,
        )

        forbidden_keys = {'phone_seconds', 'phone_count', 'phone_detection_active_seconds', 'phone_share',
                          'web_offtask_seconds', 'web_hidden_distraction_seconds', 'web_study_seconds', 'web_tab_switches', 'extension_version'}

        # Check circle endpoints if registered
        for url in ['/api/v1/circles/', '/api/v1/gamification/leaderboard/']:
            resp = self.client_a.get(url)
            if resp.status_code == status.HTTP_200_OK:
                raw_json = resp.content.decode('utf-8')
                for k in forbidden_keys:
                    self.assertNotIn(k, raw_json, f"Forbidden privacy metric {k} found in {url}!")

    def test_web_session_validation_success_and_caps(self):
        now = timezone.now()
        start = now - timedelta(minutes=10)
        end = now
        duration = 600

        client_id = str(uuid.uuid4())
        payload = {
            'client_id': client_id,
            'subject': self.subject_a.id,
            'started_at': start.isoformat(),
            'ended_at': end.isoformat(),
            'duration_seconds': duration,
            'focused_seconds': 350,
            'reading_seconds': 100,
            'distracted_seconds': 120,
            'drowsy_seconds': 20,
            'away_seconds': 10,
            'timeline': 'F' * 35 + 'R' * 10 + 'D' * 12 + 'Z' * 2 + 'A' * 1,
            'web_tracking_active_seconds': 600,
            'web_study_seconds': 300,
            'web_mixed_seconds': 60,
            'web_offtask_seconds': 120,
            'web_neutral_seconds': 60,
            'web_outside_seconds': 60,
            'web_hidden_distraction_seconds': 40,
            'web_allowed_seconds': 30,
            'web_tab_switches': 25,
            'web_offtask_episodes': 2,
            'web_nudges_shown': 2,
            'web_nudges_dismissed': 1,
            'web_counted_as_distracted': True,
            'extension_version': '1.0.0',
            'events': [
                {'type': 'web_offtask_start', 'offset_seconds': 100, 'payload': {'category': 'offtask'}},
                {'type': 'web_offtask_end', 'offset_seconds': 220, 'payload': {'duration_seconds': 120}},
                {'type': 'web_allowed_on', 'offset_seconds': 250, 'payload': {'duration_seconds': 30}},
                {'type': 'extension_connected', 'offset_seconds': 0, 'payload': {}},
            ]
        }

        resp = self.client_a.post(self.sessions_url, payload, format='json')
        self.assertEqual(resp.status_code, status.HTTP_201_CREATED)
        self.assertEqual(resp.data['web_study_seconds'], 300)
        self.assertEqual(resp.data['web_offtask_seconds'], 120)
        self.assertEqual(resp.data['web_tab_switches'], 25)
        self.assertEqual(len(resp.data['events']), 4)

    def test_web_session_validation_exceeds_duration_and_caps(self):
        now = timezone.now()
        start = now - timedelta(minutes=10)
        end = now
        duration = 600

        base_payload = {
            'client_id': str(uuid.uuid4()),
            'started_at': start.isoformat(),
            'ended_at': end.isoformat(),
            'duration_seconds': duration,
            'focused_seconds': 500,
            'reading_seconds': 0,
            'distracted_seconds': 100,
            'drowsy_seconds': 0,
            'away_seconds': 0,
            'timeline': 'F' * 50 + 'D' * 10,
        }

        # 1. Sum of categories exceeds duration + 5s tolerance (400 + 300 = 700 > 605)
        bad_sum = dict(base_payload, client_id=str(uuid.uuid4()), web_study_seconds=400, web_offtask_seconds=300)
        resp1 = self.client_a.post(self.sessions_url, bad_sum, format='json')
        self.assertEqual(resp1.status_code, status.HTTP_400_BAD_REQUEST)

        # 2. tab switches exceeds cap (5001 > 5000)
        bad_switches = dict(base_payload, client_id=str(uuid.uuid4()), web_tab_switches=5001)
        resp2 = self.client_a.post(self.sessions_url, bad_switches, format='json')
        self.assertEqual(resp2.status_code, status.HTTP_400_BAD_REQUEST)

        # 3. nudges dismissed > nudges shown
        bad_nudges = dict(base_payload, client_id=str(uuid.uuid4()), web_nudges_shown=2, web_nudges_dismissed=5)
        resp3 = self.client_a.post(self.sessions_url, bad_nudges, format='json')
        self.assertEqual(resp3.status_code, status.HTTP_400_BAD_REQUEST)

        # 4. Unknown domain fields rejected
        bad_domain = dict(base_payload, client_id=str(uuid.uuid4()), domains=['facebook.com'])
        resp4 = self.client_a.post(self.sessions_url, bad_domain, format='json')
        self.assertEqual(resp4.status_code, status.HTTP_400_BAD_REQUEST)

