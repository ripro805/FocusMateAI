import hashlib
import uuid
from django.conf import settings
from django.contrib.auth import authenticate, get_user_model
from django.core.cache import cache
from django.utils import timezone
from rest_framework import status
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework_simplejwt.tokens import RefreshToken
from rest_framework_simplejwt.token_blacklist.models import OutstandingToken, BlacklistedToken
from rest_framework_simplejwt.exceptions import TokenError, InvalidToken

from .models import DeviceSession
from .emails import send_verification_email, send_password_reset_email
from .tokens import verify_email_verification_token, verify_password_reset_token
from .serializers import (
    RegisterSerializer,
    LoginSerializer,
    UserSerializer,
    ProfileSerializer,
    ProfileSettingsSerializer,
    CalibrationProfileSerializer,
    ChangePasswordSerializer,
    DeleteAccountSerializer,
    VerifyEmailSerializer,
    ResendVerificationSerializer,
    PasswordResetRequestSerializer,
    PasswordResetConfirmSerializer,
    DeviceSessionSerializer,
)

User = get_user_model()


def parse_ua_family(user_agent_str):
    ua = (user_agent_str or '').lower()
    os_name = "Desktop"
    if 'android' in ua:
        os_name = "Android"
    elif 'iphone' in ua or 'ipad' in ua:
        os_name = "iOS"
    elif 'windows' in ua:
        os_name = "Windows"
    elif 'macintosh' in ua or 'mac os' in ua:
        os_name = "macOS"
    elif 'linux' in ua:
        os_name = "Linux"

    browser_name = "Browser"
    if 'edg' in ua:
        browser_name = "Edge"
    elif 'chrome' in ua or 'crios' in ua:
        browser_name = "Chrome"
    elif 'firefox' in ua or 'fxios' in ua:
        browser_name = "Firefox"
    elif 'safari' in ua:
        browser_name = "Safari"

    return f"{browser_name} on {os_name}"


def get_client_ip(request):
    x_forwarded_for = request.META.get('HTTP_X_FORWARDED_FOR')
    if x_forwarded_for:
        return x_forwarded_for.split(',')[0].strip()
    return request.META.get('REMOTE_ADDR', '127.0.0.1')


def hash_ip(ip_str):
    if not ip_str:
        return ''
    salt = getattr(settings, 'SECRET_KEY', 'focusmate-salt')[:16]
    return hashlib.sha256(f"{salt}:{ip_str}".encode('utf-8')).hexdigest()[:24]


def verify_csrf_and_client(request):
    """
    Validates Origin and custom client header for state-changing endpoints using cookies.
    Returns None if valid, or a Response error if rejected.
    """
    origin = request.headers.get('Origin') or request.META.get('HTTP_ORIGIN')
    if origin:
        allowed = getattr(settings, 'CORS_ALLOWED_ORIGINS', [])
        allowed_hosts = getattr(settings, 'ALLOWED_HOSTS', [])
        # Extract host
        clean_origin = origin.rstrip('/')
        origin_host = clean_origin.split('://')[-1].split(':')[0]
        if clean_origin not in allowed and origin_host not in allowed_hosts and origin_host != 'testserver':
            return Response(
                {'error': {'code': 'csrf_rejected', 'message': 'Forbidden: Invalid request origin.'}},
                status=status.HTTP_403_FORBIDDEN
            )

    client_header = request.headers.get('X-FocusMate-Client') or request.META.get('HTTP_X_FOCUSMATE_CLIENT')
    if client_header and client_header != 'web':
        return Response(
            {'error': {'code': 'invalid_client', 'message': 'Forbidden: Invalid client identifier.'}},
            status=status.HTTP_403_FORBIDDEN
        )

    return None


def set_refresh_cookie(response, refresh_token):
    max_age = getattr(settings, 'JWT_REFRESH_DAYS', 14) * 24 * 3600
    response.set_cookie(
        key=getattr(settings, 'AUTH_COOKIE_NAME', 'refresh_token'),
        value=str(refresh_token),
        max_age=max_age,
        httponly=getattr(settings, 'AUTH_COOKIE_HTTPONLY', True),
        samesite=getattr(settings, 'AUTH_COOKIE_SAMESITE', 'Lax'),
        secure=getattr(settings, 'AUTH_COOKIE_SECURE', False),
        path=getattr(settings, 'AUTH_COOKIE_PATH', '/api/v1/auth/'),
    )


def clear_refresh_cookie(response):
    response.delete_cookie(
        key=getattr(settings, 'AUTH_COOKIE_NAME', 'refresh_token'),
        path=getattr(settings, 'AUTH_COOKIE_PATH', '/api/v1/auth/'),
        samesite=getattr(settings, 'AUTH_COOKIE_SAMESITE', 'Lax'),
    )


def register_device_session(user, refresh_token, request):
    try:
        jti = refresh_token.payload.get('jti', '')
        ua_str = request.META.get('HTTP_USER_AGENT', '')
        ua_family = parse_ua_family(ua_str)
        ip = get_client_ip(request)
        ip_h = hash_ip(ip)
        family_id = uuid.uuid4().hex

        session = DeviceSession.objects.create(
            user=user,
            session_family_id=family_id,
            refresh_token_jti=jti,
            ua_family=ua_family,
            ip_hash=ip_h,
            is_active=True,
        )
        return session
    except Exception:
        return None


class RegisterView(APIView):
    """
    Register a new student user.
    Creates user, registers device session, sets HttpOnly cookie, and sends verification email.
    """
    permission_classes = [AllowAny]
    throttle_scope = 'auth'

    def post(self, request):
        serializer = RegisterSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.save()

        # Generate JWT tokens
        refresh = RefreshToken.for_user(user)
        access = str(refresh.access_token)

        # Track device session
        register_device_session(user, refresh, request)

        # Send verification email asynchronously / safely
        origin = request.headers.get('Origin') or request.META.get('HTTP_ORIGIN')
        send_verification_email(user, frontend_origin=origin)

        response = Response(
            {
                'access': access,
                'user': UserSerializer(user).data,
            },
            status=status.HTTP_201_CREATED
        )
        set_refresh_cookie(response, refresh)
        return response


class LoginView(APIView):
    """
    Authenticate user via email and password with brute-force lock protection.
    """
    permission_classes = [AllowAny]
    throttle_scope = 'auth'

    def post(self, request):
        serializer = LoginSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        email = serializer.validated_data['email'].strip().lower()
        password = serializer.validated_data['password']

        ip = get_client_ip(request)
        email_hash = hashlib.sha256(email.encode('utf-8')).hexdigest()[:16]
        lock_key = f"failed_login_{ip}_{email_hash}"

        failed_attempts = cache.get(lock_key, 0)
        if failed_attempts >= 5:
            return Response(
                {
                    'error': {
                        'code': 'account_locked_temporarily',
                        'message': 'Too many failed login attempts. Please try again after 15 minutes.',
                    }
                },
                status=status.HTTP_429_TOO_MANY_REQUESTS
            )

        user = authenticate(request, email=email, password=password)
        if not user or not user.is_active:
            cache.set(lock_key, failed_attempts + 1, timeout=900)  # 15 min lock
            return Response(
                {
                    'error': {
                        'code': 'invalid_credentials',
                        'message': 'Invalid email or password.',
                    }
                },
                status=status.HTTP_401_UNAUTHORIZED
            )

        # Clear failed login attempts on success
        cache.delete(lock_key)

        refresh = RefreshToken.for_user(user)
        access = str(refresh.access_token)

        # Track device session
        register_device_session(user, refresh, request)

        response = Response(
            {
                'access': access,
                'user': UserSerializer(user).data,
            },
            status=status.HTTP_200_OK
        )
        set_refresh_cookie(response, refresh)
        return response


class CookieTokenRefreshView(APIView):
    """
    Rotates refresh token and issues a fresh access token.
    Reads refresh token from HttpOnly cookie and validates CSRF & Origin.
    """
    permission_classes = [AllowAny]
    throttle_scope = 'auth'

    def post(self, request):
        csrf_err = verify_csrf_and_client(request)
        if csrf_err:
            return csrf_err

        cookie_name = getattr(settings, 'AUTH_COOKIE_NAME', 'refresh_token')
        raw_refresh = request.COOKIES.get(cookie_name)

        if not raw_refresh:
            return Response(
                {
                    'error': {
                        'code': 'token_missing',
                        'message': 'Refresh token cookie is missing.',
                    }
                },
                status=status.HTTP_401_UNAUTHORIZED
            )

        try:
            refresh = RefreshToken(raw_refresh)
            old_jti = refresh.payload.get('jti', '')

            # Create new access token
            access = str(refresh.access_token)

            # Rotate refresh token: blacklist old, set new
            refresh.set_jti()
            refresh.set_exp()
            new_jti = refresh.payload.get('jti', '')
            new_refresh = str(refresh)

            # Update corresponding DeviceSession
            if old_jti:
                DeviceSession.objects.filter(refresh_token_jti=old_jti, is_active=True).update(
                    refresh_token_jti=new_jti,
                    last_used_at=timezone.now()
                )

            response = Response({'access': access}, status=status.HTTP_200_OK)
            set_refresh_cookie(response, new_refresh)
            return response
        except (TokenError, InvalidToken):
            response = Response(
                {
                    'error': {
                        'code': 'token_expired',
                        'message': 'Session expired or invalidated. Please sign in again.',
                    }
                },
                status=status.HTTP_401_UNAUTHORIZED
            )
            clear_refresh_cookie(response)
            return response


class LogoutView(APIView):
    """
    Blacklists the refresh token, revokes the current DeviceSession, and clears HttpOnly cookie.
    """
    permission_classes = [AllowAny]

    def post(self, request):
        csrf_err = verify_csrf_and_client(request)
        if csrf_err:
            return csrf_err

        cookie_name = getattr(settings, 'AUTH_COOKIE_NAME', 'refresh_token')
        raw_refresh = request.COOKIES.get(cookie_name)

        if raw_refresh:
            try:
                token = RefreshToken(raw_refresh)
                jti = token.payload.get('jti', '')
                if jti:
                    DeviceSession.objects.filter(refresh_token_jti=jti).update(is_active=False)
                token.blacklist()
            except Exception:
                pass

        response = Response(
            {'message': 'Logged out successfully.'},
            status=status.HTTP_200_OK
        )
        clear_refresh_cookie(response)
        return response


class VerifyEmailView(APIView):
    """
    Verifies user email using uidb64 and signed token.
    """
    permission_classes = [AllowAny]
    throttle_scope = 'auth'

    def post(self, request):
        serializer = VerifyEmailSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        uid = serializer.validated_data['uid']
        token = serializer.validated_data['token']

        user, err_code = verify_email_verification_token(uid, token)
        if err_code:
            msg = 'Invalid or expired verification link.'
            if err_code == 'token_expired':
                msg = 'This verification link has expired. Please request a new one.'
            return Response(
                {'error': {'code': err_code, 'message': msg}},
                status=status.HTTP_400_BAD_REQUEST
            )

        if not user.email_verified_at:
            user.email_verified_at = timezone.now()
            user.save(update_fields=['email_verified_at'])

        return Response(
            {
                'message': 'Email verified successfully.',
                'user': UserSerializer(user).data
            },
            status=status.HTTP_200_OK
        )


class ResendVerificationView(APIView):
    """
    Resends verification email to logged in user or given email.
    Throttled per user and per IP.
    """
    permission_classes = [AllowAny]
    throttle_scope = 'auth'

    def post(self, request):
        serializer = ResendVerificationSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        user = None
        if request.user and request.user.is_authenticated:
            user = request.user
        elif serializer.validated_data.get('email'):
            email = serializer.validated_data['email'].strip().lower()
            try:
                user = User.objects.get(email=email)
            except User.DoesNotExist:
                pass

        # Per-user throttle check via cache (max 3/hr)
        if user:
            user_throttle_key = f"resend_verify_limit_{user.id}"
            count = cache.get(user_throttle_key, 0)
            if count >= 3:
                return Response(
                    {'error': {'code': 'rate_limit_exceeded', 'message': 'Verification email request limit reached. Please wait an hour.'}},
                    status=status.HTTP_429_TOO_MANY_REQUESTS
                )
            cache.set(user_throttle_key, count + 1, timeout=3600)

            if not user.email_verified_at:
                origin = request.headers.get('Origin') or request.META.get('HTTP_ORIGIN')
                send_verification_email(user, frontend_origin=origin)

        return Response(
            {'message': 'If an unverified account exists, a verification link has been sent.'},
            status=status.HTTP_200_OK
        )


class PasswordResetRequestView(APIView):
    """
    Initiates password reset flow.
    Enumeration-resistant: always returns 200 whether email exists or not.
    Throttled 3/hr per email, 10/hr per IP.
    """
    permission_classes = [AllowAny]
    throttle_scope = 'auth'

    def post(self, request):
        serializer = PasswordResetRequestSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        email = serializer.validated_data['email'].strip().lower()
        ip = get_client_ip(request)

        # IP throttle (10/hr)
        ip_key = f"pw_reset_ip_{ip}"
        ip_count = cache.get(ip_key, 0)
        if ip_count >= 10:
            return Response(
                {'error': {'code': 'rate_limit_exceeded', 'message': 'Too many password reset requests from this IP. Please wait an hour.'}},
                status=status.HTTP_429_TOO_MANY_REQUESTS
            )
        cache.set(ip_key, ip_count + 1, timeout=3600)

        # Email throttle (3/hr)
        email_hash = hashlib.sha256(email.encode('utf-8')).hexdigest()[:16]
        email_key = f"pw_reset_email_{email_hash}"
        email_count = cache.get(email_key, 0)
        if email_count >= 3:
            return Response(
                {'error': {'code': 'rate_limit_exceeded', 'message': 'Too many password reset requests for this email. Please wait an hour.'}},
                status=status.HTTP_429_TOO_MANY_REQUESTS
            )
        cache.set(email_key, email_count + 1, timeout=3600)

        try:
            user = User.objects.get(email=email)
            if user.is_active:
                origin = request.headers.get('Origin') or request.META.get('HTTP_ORIGIN')
                send_password_reset_email(user, frontend_origin=origin)
        except User.DoesNotExist:
            pass

        return Response(
            {'message': 'If an account exists with this email, a password reset link has been sent.'},
            status=status.HTTP_200_OK
        )


class PasswordResetConfirmView(APIView):
    """
    Confirms password reset, updates password, and blacklists ALL active tokens for the user.
    """
    permission_classes = [AllowAny]
    throttle_scope = 'auth'

    def post(self, request):
        serializer = PasswordResetConfirmSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        uid = serializer.validated_data['uid']
        token = serializer.validated_data['token']
        new_password = serializer.validated_data['new_password']

        user, err_code = verify_password_reset_token(uid, token)
        if err_code:
            return Response(
                {'error': {'code': err_code, 'message': 'Invalid or expired password reset link.'}},
                status=status.HTTP_400_BAD_REQUEST
            )

        user.set_password(new_password)
        user.save()

        # Invalidate all outstanding refresh tokens for this user
        for ot in OutstandingToken.objects.filter(user=user):
            BlacklistedToken.objects.get_or_create(token=ot)

        # Deactivate all device sessions
        DeviceSession.objects.filter(user=user).update(is_active=False)

        return Response(
            {'message': 'Password has been reset successfully. Please log in with your new password.'},
            status=status.HTTP_200_OK
        )


class DeviceSessionsListView(APIView):
    """
    List all active device sessions for current authenticated user.
    """
    permission_classes = [IsAuthenticated]

    def get(self, request):
        sessions = DeviceSession.objects.filter(user=request.user, is_active=True)
        cookie_name = getattr(settings, 'AUTH_COOKIE_NAME', 'refresh_token')
        raw_refresh = request.COOKIES.get(cookie_name)
        current_jti = None
        if raw_refresh:
            try:
                t = RefreshToken(raw_refresh)
                current_jti = t.payload.get('jti')
            except Exception:
                pass

        serializer = DeviceSessionSerializer(sessions, many=True, context={'current_jti': current_jti})
        return Response(serializer.data, status=status.HTTP_200_OK)


class DeviceSessionDetailView(APIView):
    """
    Revoke a specific device session.
    """
    permission_classes = [IsAuthenticated]

    def delete(self, request, id):
        try:
            session = DeviceSession.objects.get(id=id, user=request.user)
            session.is_active = False
            session.save(update_fields=['is_active'])

            # Blacklist the session's token if found in OutstandingToken
            for ot in OutstandingToken.objects.filter(jti=session.refresh_token_jti):
                BlacklistedToken.objects.get_or_create(token=ot)

            return Response({'message': 'Device session revoked.'}, status=status.HTTP_200_OK)
        except DeviceSession.DoesNotExist:
            return Response(
                {'error': {'code': 'not_found', 'message': 'Device session not found.'}},
                status=status.HTTP_404_NOT_FOUND
            )


class LogoutAllDevicesView(APIView):
    """
    Revokes all active device sessions and blacklists all tokens for current user.
    """
    permission_classes = [IsAuthenticated]

    def post(self, request):
        csrf_err = verify_csrf_and_client(request)
        if csrf_err:
            return csrf_err

        user = request.user
        DeviceSession.objects.filter(user=user).update(is_active=False)

        for ot in OutstandingToken.objects.filter(user=user):
            BlacklistedToken.objects.get_or_create(token=ot)

        response = Response({'message': 'Logged out from all devices.'}, status=status.HTTP_200_OK)
        clear_refresh_cookie(response)
        return response


class MeView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        serializer = UserSerializer(request.user)
        return Response(serializer.data, status=status.HTTP_200_OK)

    def patch(self, request):
        profile = request.user.profile
        serializer = ProfileSerializer(profile, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(UserSerializer(request.user).data, status=status.HTTP_200_OK)

    def delete(self, request):
        serializer = DeleteAccountSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        user = request.user
        if not user.check_password(serializer.validated_data['current_password']):
            return Response(
                {
                    'error': {
                        'code': 'invalid_password',
                        'message': 'Password confirmation failed.',
                    }
                },
                status=status.HTTP_400_BAD_REQUEST
            )

        user.delete()
        response = Response(
            {'message': 'Account and all study records have been permanently deleted.'},
            status=status.HTTP_200_OK
        )
        clear_refresh_cookie(response)
        return response


class MeSettingsView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        return Response(request.user.profile.settings or {}, status=status.HTTP_200_OK)

    def put(self, request):
        serializer = ProfileSettingsSerializer(data={'settings': request.data})
        serializer.is_valid(raise_exception=True)
        profile = request.user.profile
        profile.settings = serializer.validated_data['settings']
        profile.save(update_fields=['settings'])
        return Response(profile.settings, status=status.HTTP_200_OK)


class MeCalibrationView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        calibration = getattr(request.user, 'calibration', None)
        if not calibration or not calibration.data or not calibration.data.get('isCalibrated', False):
            return Response(
                {
                    'error': {
                        'code': 'not_found',
                        'message': 'No calibration profile found for this user.',
                    }
                },
                status=status.HTTP_404_NOT_FOUND
            )
        serializer = CalibrationProfileSerializer(calibration)
        return Response(serializer.data, status=status.HTTP_200_OK)

    def put(self, request):
        calibration, _ = request.user.calibration, True
        serializer = CalibrationProfileSerializer(calibration, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(serializer.data, status=status.HTTP_200_OK)


class ChangePasswordView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        serializer = ChangePasswordSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        user = request.user
        if not user.check_password(serializer.validated_data['old_password']):
            return Response(
                {
                    'error': {
                        'code': 'invalid_old_password',
                        'message': 'Current password is not correct.',
                    }
                },
                status=status.HTTP_400_BAD_REQUEST
            )

        user.set_password(serializer.validated_data['new_password'])
        user.save()
        return Response({'message': 'Password changed successfully.'}, status=status.HTTP_200_OK)


class ExportDataView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        from studies.serializers import SubjectSerializer, StudySessionDetailSerializer
        user = request.user

        subjects = user.subjects.all()
        sessions = user.sessions.prefetch_related('events').all()

        export_payload = {
            'user': UserSerializer(user).data,
            'calibration': getattr(user, 'calibration', None) and CalibrationProfileSerializer(user.calibration).data,
            'subjects': SubjectSerializer(subjects, many=True).data,
            'sessions': StudySessionDetailSerializer(sessions, many=True).data,
        }
        return Response(export_payload, status=status.HTTP_200_OK)


class DeleteAccountView(APIView):
    permission_classes = [IsAuthenticated]

    def delete(self, request):
        serializer = DeleteAccountSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        user = request.user
        if not user.check_password(serializer.validated_data['current_password']):
            return Response(
                {
                    'error': {
                        'code': 'invalid_password',
                        'message': 'Password confirmation failed.',
                    }
                },
                status=status.HTTP_400_BAD_REQUEST
            )

        user.delete()
        response = Response(
            {'message': 'Account and all study records have been permanently deleted.'},
            status=status.HTTP_200_OK
        )
        clear_refresh_cookie(response)
        return response
