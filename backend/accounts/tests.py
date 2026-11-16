from django.test import TestCase, override_settings
from django.core.cache import cache
from django.contrib.auth import get_user_model
from rest_framework.test import APIClient
from rest_framework import status
from django.conf import settings

User = get_user_model()


class AuthAndAccountTests(TestCase):
    def setUp(self):
        cache.clear()
        self.client = APIClient()
        self.register_url = '/api/v1/auth/register/'
        self.login_url = '/api/v1/auth/login/'
        self.refresh_url = '/api/v1/auth/refresh/'
        self.logout_url = '/api/v1/auth/logout/'
        self.me_url = '/api/v1/me/'
        self.settings_url = '/api/v1/me/settings/'
        self.calibration_url = '/api/v1/me/calibration/'
        self.change_pw_url = '/api/v1/me/change-password/'

        self.user_data = {
            'email': 'student@focusmate.ai',
            'password': 'StrongPassword123!',
            'display_name': 'Tanvir Rahman',
        }

    def test_register_success_and_cookie_flags(self):
        resp = self.client.post(self.register_url, self.user_data, format='json')
        self.assertEqual(resp.status_code, status.HTTP_201_CREATED)
        self.assertIn('access', resp.data)
        self.assertEqual(resp.data['user']['email'], 'student@focusmate.ai')
        self.assertEqual(resp.data['user']['profile']['display_name'], 'Tanvir Rahman')

        # Verify HttpOnly refresh token cookie
        cookie = resp.cookies.get(settings.AUTH_COOKIE_NAME)
        self.assertIsNotNone(cookie)
        self.assertTrue(cookie['httponly'])
        self.assertEqual(cookie['path'], settings.AUTH_COOKIE_PATH)
        self.assertEqual(cookie['samesite'], settings.AUTH_COOKIE_SAMESITE)

    def test_register_duplicate_email_rejected(self):
        self.client.post(self.register_url, self.user_data, format='json')
        resp = self.client.post(self.register_url, self.user_data, format='json')
        self.assertEqual(resp.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn('error', resp.data)

    def test_register_weak_password_rejected(self):
        data = {
            'email': 'weak@focusmate.ai',
            'password': '123',
            'display_name': 'Weak Pass',
        }
        resp = self.client.post(self.register_url, data, format='json')
        self.assertEqual(resp.status_code, status.HTTP_400_BAD_REQUEST)

    def test_login_success_and_bad_password(self):
        self.client.post(self.register_url, self.user_data, format='json')

        # Valid login
        resp = self.client.post(self.login_url, {
            'email': 'STUDENT@focusmate.ai', # case-insensitive normalization test
            'password': 'StrongPassword123!',
        }, format='json')
        self.assertEqual(resp.status_code, status.HTTP_200_OK)
        self.assertIn('access', resp.data)
        self.assertIsNotNone(resp.cookies.get(settings.AUTH_COOKIE_NAME))

        # Bad password
        bad_resp = self.client.post(self.login_url, {
            'email': 'student@focusmate.ai',
            'password': 'WrongPassword!',
        }, format='json')
        self.assertEqual(bad_resp.status_code, status.HTTP_401_UNAUTHORIZED)
        self.assertEqual(bad_resp.data['error']['code'], 'invalid_credentials')

    def test_cookie_refresh_rotation(self):
        reg = self.client.post(self.register_url, self.user_data, format='json')
        refresh_cookie = reg.cookies.get(settings.AUTH_COOKIE_NAME).value

        # Make refresh request with cookie
        self.client.cookies[settings.AUTH_COOKIE_NAME] = refresh_cookie
        ref_resp = self.client.post(self.refresh_url, {}, format='json')

        self.assertEqual(ref_resp.status_code, status.HTTP_200_OK)
        self.assertIn('access', ref_resp.data)

        # Verify rotated new refresh cookie was set
        new_cookie = ref_resp.cookies.get(settings.AUTH_COOKIE_NAME).value
        self.assertNotEqual(refresh_cookie, new_cookie)

    def test_logout_blacklists_cookie(self):
        reg = self.client.post(self.register_url, self.user_data, format='json')
        refresh_cookie = reg.cookies.get(settings.AUTH_COOKIE_NAME).value

        self.client.cookies[settings.AUTH_COOKIE_NAME] = refresh_cookie
        logout_resp = self.client.post(self.logout_url, {}, format='json')
        self.assertEqual(logout_resp.status_code, status.HTTP_200_OK)

        # Trying to refresh with the blacklisted cookie should now fail
        self.client.cookies[settings.AUTH_COOKIE_NAME] = refresh_cookie
        retry_ref = self.client.post(self.refresh_url, {}, format='json')
        self.assertEqual(retry_ref.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_me_profile_and_settings(self):
        reg = self.client.post(self.register_url, self.user_data, format='json')
        access = reg.data['access']
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {access}')

        # GET /me/
        me_resp = self.client.get(self.me_url)
        self.assertEqual(me_resp.status_code, status.HTTP_200_OK)
        self.assertEqual(me_resp.data['email'], 'student@focusmate.ai')

        # PATCH /me/
        patch_resp = self.client.patch(self.me_url, {
            'display_name': 'Tanvir R.',
            'daily_goal_minutes': 180,
        }, format='json')
        self.assertEqual(patch_resp.status_code, status.HTTP_200_OK)
        self.assertEqual(patch_resp.data['profile']['display_name'], 'Tanvir R.')
        self.assertEqual(patch_resp.data['profile']['daily_goal_minutes'], 180)

        # PUT /me/settings/
        new_settings = {
            'sensitivity': 'high',
            'gentleMode': True,
            'soundEnabled': False,
            'volume': 0.5,
            'language': 'bn',
        }
        set_resp = self.client.put(self.settings_url, new_settings, format='json')
        self.assertEqual(set_resp.status_code, status.HTTP_200_OK)

        get_set = self.client.get(self.settings_url)
        self.assertEqual(get_set.data['sensitivity'], 'high')
        self.assertTrue(get_set.data['gentleMode'])

    def test_calibration_profile_lifecycle(self):
        reg = self.client.post(self.register_url, self.user_data, format='json')
        access = reg.data['access']
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {access}')

        # Initially uncalibrated -> 404
        get_cal = self.client.get(self.calibration_url)
        self.assertEqual(get_cal.status_code, status.HTTP_404_NOT_FOUND)

        # Save calibration profile
        cal_data = {
            'isCalibrated': True,
            'openEAR': 0.33,
            'closedEAR': 0.14,
            'earThreshold': 0.235,
            'neutralYaw': 1.0,
            'neutralPitch': -1.0,
        }
        put_cal = self.client.put(self.calibration_url, {'data': cal_data, 'version': 1}, format='json')
        self.assertEqual(put_cal.status_code, status.HTTP_200_OK)

        # Now GET /me/calibration/ returns 200
        get_cal_ok = self.client.get(self.calibration_url)
        self.assertEqual(get_cal_ok.status_code, status.HTTP_200_OK)
        self.assertEqual(get_cal_ok.data['data']['openEAR'], 0.33)

    def test_change_password_and_delete_account(self):
        reg = self.client.post(self.register_url, self.user_data, format='json')
        access = reg.data['access']
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {access}')

        # Change password
        ch_resp = self.client.post(self.change_pw_url, {
            'old_password': 'StrongPassword123!',
            'new_password': 'NewPassword987654!',
        }, format='json')
        self.assertEqual(ch_resp.status_code, status.HTTP_200_OK)

        # Delete account with password confirmation
        del_resp = self.client.delete(self.me_url, {
            'current_password': 'NewPassword987654!',
        }, format='json')
        self.assertEqual(del_resp.status_code, status.HTTP_200_OK)
        self.assertFalse(User.objects.filter(email='student@focusmate.ai').exists())

    def test_auth_throttling_scope(self):
        cache.clear()
        # 10 calls allowed per minute under 'auth' scope
        for i in range(10):
            res = self.client.post(self.login_url, {'email': f'anon{i}@focusmate.ai', 'password': 'pass'}, format='json')
            self.assertEqual(res.status_code, status.HTTP_401_UNAUTHORIZED)
        # 11th call must trigger HTTP 429
        throttled = self.client.post(self.login_url, {'email': 'anon11@focusmate.ai', 'password': 'pass'}, format='json')
        self.assertEqual(throttled.status_code, status.HTTP_429_TOO_MANY_REQUESTS)
