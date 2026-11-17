from django.test import TestCase, override_settings
from django.core.cache import cache
from django.core import mail
from django.contrib.auth import get_user_model
from rest_framework.test import APIClient
from rest_framework import status
from django.conf import settings
from rest_framework_simplejwt.token_blacklist.models import OutstandingToken, BlacklistedToken

from accounts.models import DeviceSession
from accounts.tokens import (
    generate_email_verification_token,
    generate_password_reset_token,
)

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
        self.verify_email_url = '/api/v1/auth/verify-email/'
        self.resend_verify_url = '/api/v1/auth/resend-verification/'
        self.password_reset_url = '/api/v1/auth/password-reset/'
        self.password_reset_confirm_url = '/api/v1/auth/password-reset-confirm/'
        self.device_sessions_url = '/api/v1/auth/sessions/'
        self.logout_all_url = '/api/v1/auth/logout-all/'

        self.user_data = {
            'email': 'student@focusmate.ai',
            'password': 'StrongPassword123!',
            'display_name': 'Tanvir Rahman',
            'age_confirmed': True,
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

        # Device session created
        user = User.objects.get(email='student@focusmate.ai')
        self.assertTrue(DeviceSession.objects.filter(user=user, is_active=True).exists())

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
            'age_confirmed': True,
        }
        resp = self.client.post(self.register_url, data, format='json')
        self.assertEqual(resp.status_code, status.HTTP_400_BAD_REQUEST)

    def test_login_success_and_bad_password(self):
        self.client.post(self.register_url, self.user_data, format='json')

        # Valid login
        resp = self.client.post(self.login_url, {
            'email': 'STUDENT@focusmate.ai',  # case-insensitive normalization test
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

    def test_login_brute_force_lockout(self):
        cache.clear()
        self.client.post(self.register_url, self.user_data, format='json')

        # 5 failed password attempts
        for _ in range(5):
            res = self.client.post(self.login_url, {
                'email': 'student@focusmate.ai',
                'password': 'WrongPassword!',
            }, format='json')
            self.assertEqual(res.status_code, status.HTTP_401_UNAUTHORIZED)

        # 6th attempt must be locked out with 429
        locked_resp = self.client.post(self.login_url, {
            'email': 'student@focusmate.ai',
            'password': 'WrongPassword!',
        }, format='json')
        self.assertEqual(locked_resp.status_code, status.HTTP_429_TOO_MANY_REQUESTS)
        self.assertEqual(locked_resp.data['error']['code'], 'account_locked_temporarily')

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

    def test_email_verification_flow(self):
        mail.outbox = []
        reg = self.client.post(self.register_url, self.user_data, format='json')
        user = User.objects.get(email='student@focusmate.ai')
        self.assertIsNone(user.email_verified_at)

        # Token verification test
        uidb64, token = generate_email_verification_token(user)
        verify_resp = self.client.post(self.verify_email_url, {
            'uid': uidb64,
            'token': token,
        }, format='json')
        self.assertEqual(verify_resp.status_code, status.HTTP_200_OK)
        user.refresh_from_db()
        self.assertIsNotNone(user.email_verified_at)

        # Invalid token rejection
        bad_resp = self.client.post(self.verify_email_url, {
            'uid': uidb64,
            'token': 'invalid-token',
        }, format='json')
        self.assertEqual(bad_resp.status_code, status.HTTP_400_BAD_REQUEST)

    def test_resend_verification_throttling(self):
        cache.clear()
        reg = self.client.post(self.register_url, self.user_data, format='json')
        user = User.objects.get(email='student@focusmate.ai')

        # 3 resend attempts allowed per hour
        for _ in range(3):
            resp = self.client.post(self.resend_verify_url, {'email': user.email}, format='json')
            self.assertEqual(resp.status_code, status.HTTP_200_OK)

        # 4th attempt throttled
        throttled = self.client.post(self.resend_verify_url, {'email': user.email}, format='json')
        self.assertEqual(throttled.status_code, status.HTTP_429_TOO_MANY_REQUESTS)
        self.assertEqual(throttled.data['error']['code'], 'rate_limit_exceeded')

    def test_password_reset_flow_and_session_revocation(self):
        reg = self.client.post(self.register_url, self.user_data, format='json')
        user = User.objects.get(email='student@focusmate.ai')

        # Reset request (always 200, enumeration-resistant)
        req_resp = self.client.post(self.password_reset_url, {'email': 'student@focusmate.ai'}, format='json')
        self.assertEqual(req_resp.status_code, status.HTTP_200_OK)

        # Non-existent email also returns 200
        req_resp_unknown = self.client.post(self.password_reset_url, {'email': 'unknown@focusmate.ai'}, format='json')
        self.assertEqual(req_resp_unknown.status_code, status.HTTP_200_OK)

        # Confirm password reset with valid token
        uidb64, token = generate_password_reset_token(user)
        confirm_resp = self.client.post(self.password_reset_confirm_url, {
            'uid': uidb64,
            'token': token,
            'new_password': 'BrandNewPassword999!',
        }, format='json')
        self.assertEqual(confirm_resp.status_code, status.HTTP_200_OK)

        # Old password fails
        old_login = self.client.post(self.login_url, {
            'email': 'student@focusmate.ai',
            'password': 'StrongPassword123!',
        }, format='json')
        self.assertEqual(old_login.status_code, status.HTTP_401_UNAUTHORIZED)

        # New password succeeds
        new_login = self.client.post(self.login_url, {
            'email': 'student@focusmate.ai',
            'password': 'BrandNewPassword999!',
        }, format='json')
        self.assertEqual(new_login.status_code, status.HTTP_200_OK)

        # All prior device sessions deactivated
        self.assertEqual(DeviceSession.objects.filter(user=user, is_active=True).count(), 1)  # only new login is active

    def test_device_sessions_lifecycle_and_idor(self):
        reg = self.client.post(self.register_url, self.user_data, format='json')
        access_a = reg.data['access']
        user_a = User.objects.get(email='student@focusmate.ai')

        # Create user B
        user_b = User.objects.create_user(
            email='victim@focusmate.ai',
            password='Password123!',
        )
        session_b = DeviceSession.objects.create(
            user=user_b,
            session_family_id='b-family',
            refresh_token_jti='b-jti',
            ua_family='Safari',
            ip_hash='b-ip',
            is_active=True
        )

        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {access_a}')

        # List user A's sessions
        list_resp = self.client.get(self.device_sessions_url)
        self.assertEqual(list_resp.status_code, status.HTTP_200_OK)
        # Should only see user A's session, not user B's
        session_ids = [s['id'] for s in list_resp.data]
        self.assertNotIn(session_b.id, session_ids)

        # IDOR check: User A attempts to delete User B's session -> 404
        idor_resp = self.client.delete(f"{self.device_sessions_url}{session_b.id}/")
        self.assertEqual(idor_resp.status_code, status.HTTP_404_NOT_FOUND)
        session_b.refresh_from_db()
        self.assertTrue(session_b.is_active)

        # User A revokes their own session
        session_a = DeviceSession.objects.filter(user=user_a).first()
        del_resp = self.client.delete(f"{self.device_sessions_url}{session_a.id}/")
        self.assertEqual(del_resp.status_code, status.HTTP_200_OK)
        session_a.refresh_from_db()
        self.assertFalse(session_a.is_active)

        # Logout all devices
        logout_all_resp = self.client.post(self.logout_all_url, {}, HTTP_X_FOCUSMATE_CLIENT='web')
        self.assertEqual(logout_all_resp.status_code, status.HTTP_200_OK)
        self.assertEqual(DeviceSession.objects.filter(user=user_a, is_active=True).count(), 0)
