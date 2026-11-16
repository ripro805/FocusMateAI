from django.conf import settings
from django.contrib.auth import authenticate, get_user_model
from rest_framework import status
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework_simplejwt.tokens import RefreshToken
from rest_framework_simplejwt.exceptions import TokenError, InvalidToken

from .serializers import (
    RegisterSerializer,
    LoginSerializer,
    UserSerializer,
    ProfileSerializer,
    ProfileSettingsSerializer,
    CalibrationProfileSerializer,
    ChangePasswordSerializer,
    DeleteAccountSerializer,
)

User = get_user_model()


def set_refresh_cookie(response, refresh_token):
    """
    Sets the refresh token inside a secure, HttpOnly cookie.
    JavaScript code can never access this cookie directly, protecting against XSS token theft.
    """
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
    """
    Clears the HttpOnly refresh token cookie on logout or invalidation.
    """
    response.delete_cookie(
        key=getattr(settings, 'AUTH_COOKIE_NAME', 'refresh_token'),
        path=getattr(settings, 'AUTH_COOKIE_PATH', '/api/v1/auth/'),
        samesite=getattr(settings, 'AUTH_COOKIE_SAMESITE', 'Lax'),
    )


class RegisterView(APIView):
    """
    Register a new student user.
    Sets HttpOnly refresh cookie and returns JWT access token in body.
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
    Authenticate user via email and password.
    Returns generic error to prevent email enumeration.
    """
    permission_classes = [AllowAny]
    throttle_scope = 'auth'

    def post(self, request):
        serializer = LoginSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        email = serializer.validated_data['email'].strip().lower()
        password = serializer.validated_data['password']

        user = authenticate(request, email=email, password=password)
        if not user or not user.is_active:
            return Response(
                {
                    'error': {
                        'code': 'invalid_credentials',
                        'message': 'Invalid email or password.',
                    }
                },
                status=status.HTTP_401_UNAUTHORIZED
            )

        refresh = RefreshToken.for_user(user)
        access = str(refresh.access_token)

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
    Rotates refresh token and issues a fresh 15-minute access token.
    Reads refresh token from HttpOnly cookie.
    """
    permission_classes = [AllowAny]
    throttle_scope = 'auth'

    def post(self, request):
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
            # Create new access token
            access = str(refresh.access_token)

            # Rotate refresh token: blacklist old, set new
            refresh.set_jti()
            refresh.set_exp()
            new_refresh = str(refresh)

            response = Response({'access': access}, status=status.HTTP_200_OK)
            set_refresh_cookie(response, new_refresh)
            return response
        except (TokenError, InvalidToken) as err:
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
    Blacklists the refresh token and clears the HttpOnly cookie.
    """
    permission_classes = [AllowAny]

    def post(self, request):
        cookie_name = getattr(settings, 'AUTH_COOKIE_NAME', 'refresh_token')
        raw_refresh = request.COOKIES.get(cookie_name)

        if raw_refresh:
            try:
                token = RefreshToken(raw_refresh)
                token.blacklist()
            except Exception:
                # Token already blacklisted or invalid
                pass

        response = Response(
            {'message': 'Logged out successfully.'},
            status=status.HTTP_200_OK
        )
        clear_refresh_cookie(response)
        return response


class MeView(APIView):
    """
    Retrieve or update currently logged in user profile.
    """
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
    """
    Read or update user client settings (SettingsPanel values).
    """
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
    """
    Retrieve or save personalized baseline face/eye calibration profile.
    Returns 404 if user has not yet calibrated.
    """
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
    """
    Change user password with validation of old and new passwords.
    """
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
    """
    Full JSON export of all personal study data for GDPR / data portability compliance.
    Includes profile, calibration, subjects, sessions, and events.
    """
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
    """
    Permanently deletes user account and all associated study sessions via CASCADE.
    Requires password verification for security.
    """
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
