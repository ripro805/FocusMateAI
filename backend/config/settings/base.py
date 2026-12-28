"""
FocusMate AI - Base Settings
Shared configuration across all development, test, and production environments.
"""

from pathlib import Path
import os
from datetime import timedelta
from dotenv import load_dotenv

# BASE_DIR points to backend/ directory
BASE_DIR = Path(__file__).resolve().parent.parent.parent

# Load environment variables
load_dotenv(BASE_DIR / '.env')

SECRET_KEY = os.getenv(
    'SECRET_KEY',
    'focusmate-ai-default-insecure-secret-key-change-in-production-123456789'
)

AUTH_USER_MODEL = 'accounts.User'

INSTALLED_APPS = [
    'django.contrib.admin',
    'django.contrib.auth',
    'django.contrib.contenttypes',
    'django.contrib.sessions',
    'django.contrib.messages',
    'django.contrib.staticfiles',

    # Third-party apps
    'rest_framework',
    'rest_framework_simplejwt',
    'rest_framework_simplejwt.token_blacklist',
    'corsheaders',
    'django_filters',
    'drf_spectacular',

    # Local apps
    'core',
    'accounts',
    'studies',
    'analytics',
    'gamification',
    'coach',
    'billing',
    'orgs',
    'scheduling',
]

MIDDLEWARE = [
    'corsheaders.middleware.CorsMiddleware',
    'core.middleware.RequestIDAndLoggingMiddleware',
    'django.middleware.security.SecurityMiddleware',
    'whitenoise.middleware.WhiteNoiseMiddleware',
    'django.contrib.sessions.middleware.SessionMiddleware',
    'django.middleware.common.CommonMiddleware',
    'django.middleware.csrf.CsrfViewMiddleware',
    'django.contrib.auth.middleware.AuthenticationMiddleware',
    'django.contrib.messages.middleware.MessageMiddleware',
    'django.middleware.clickjacking.XFrameOptionsMiddleware',
]

ROOT_URLCONF = 'config.urls'

TEMPLATES = [
    {
        'BACKEND': 'django.template.backends.django.DjangoTemplates',
        'DIRS': [BASE_DIR / 'accounts' / 'templates'],
        'APP_DIRS': True,
        'OPTIONS': {
            'context_processors': [
                'django.template.context_processors.debug',
                'django.template.context_processors.request',
                'django.contrib.auth.context_processors.auth',
                'django.contrib.messages.context_processors.messages',
            ],
        },
    },
]

WSGI_APPLICATION = 'config.wsgi.application'

AUTH_PASSWORD_VALIDATORS = [
    {'NAME': 'django.contrib.auth.password_validation.UserAttributeSimilarityValidator'},
    {'NAME': 'django.contrib.auth.password_validation.MinimumLengthValidator', 'OPTIONS': {'min_length': 8}},
    {'NAME': 'django.contrib.auth.password_validation.CommonPasswordValidator'},
    {'NAME': 'django.contrib.auth.password_validation.NumericPasswordValidator'},
]

LANGUAGE_CODE = 'en-us'
TIME_ZONE = 'UTC'
USE_I18N = True
USE_TZ = True

STATIC_URL = '/static/'
STATIC_ROOT = BASE_DIR / 'staticfiles'

DEFAULT_AUTO_FIELD = 'django.db.models.BigAutoField'

REST_FRAMEWORK = {
    'DEFAULT_AUTHENTICATION_CLASSES': (
        'rest_framework_simplejwt.authentication.JWTAuthentication',
    ),
    'DEFAULT_PERMISSION_CLASSES': (
        'rest_framework.permissions.IsAuthenticated',
    ),
    'DEFAULT_FILTER_BACKENDS': (
        'django_filters.rest_framework.DjangoFilterBackend',
        'rest_framework.filters.OrderingFilter',
        'rest_framework.filters.SearchFilter',
    ),
    'DEFAULT_SCHEMA_CLASS': 'drf_spectacular.openapi.AutoSchema',
    'EXCEPTION_HANDLER': 'core.exceptions.custom_exception_handler',
    'DEFAULT_THROTTLE_CLASSES': (
        'rest_framework.throttling.AnonRateThrottle',
        'rest_framework.throttling.UserRateThrottle',
        'rest_framework.throttling.ScopedRateThrottle',
    ),
    'DEFAULT_THROTTLE_RATES': {
        'anon': '60/minute',
        'user': '180/minute',
        'auth': '15/minute',
    },
    'DEFAULT_PAGINATION_CLASS': 'rest_framework.pagination.PageNumberPagination',
    'PAGE_SIZE': 20,
    'DEFAULT_RENDERER_CLASSES': [
        'rest_framework.renderers.JSONRenderer',
    ],
}

JWT_ACCESS_MINUTES = int(os.getenv('JWT_ACCESS_MINUTES', 15))
JWT_REFRESH_DAYS = int(os.getenv('JWT_REFRESH_DAYS', 14))

SIMPLE_JWT = {
    'ACCESS_TOKEN_LIFETIME': timedelta(minutes=JWT_ACCESS_MINUTES),
    'REFRESH_TOKEN_LIFETIME': timedelta(days=JWT_REFRESH_DAYS),
    'ROTATE_REFRESH_TOKENS': True,
    'BLACKLIST_AFTER_ROTATION': True,
    'UPDATE_LAST_LOGIN': True,
    'ALGORITHM': 'HS256',
    'SIGNING_KEY': SECRET_KEY,
    'AUTH_HEADER_TYPES': ('Bearer',),
    'AUTH_TOKEN_CLASSES': ('rest_framework_simplejwt.tokens.AccessToken',),
}

SPECTACULAR_SETTINGS = {
    'TITLE': 'FocusMate AI API',
    'DESCRIPTION': 'REST API for FocusMate AI - Production Ready & Privacy-Preserving',
    'VERSION': '8.0.0',
    'SERVE_INCLUDE_SCHEMA': False,
    'COMPONENT_SPLIT_REQUEST': True,
}

from corsheaders.defaults import default_headers

CORS_ALLOW_CREDENTIALS = True
CORS_ALLOW_HEADERS = list(default_headers) + [
    'x-focusmate-client',
    'x-focusmate-profile-id',
]

AUTH_COOKIE_NAME = 'refresh_token'
AUTH_COOKIE_PATH = '/api/v1/auth/'

DEFAULT_FROM_EMAIL = os.getenv('DEFAULT_FROM_EMAIL', 'FocusMate AI <noreply@focusmate.ai>')
FRONTEND_URL = os.getenv('FRONTEND_URL', 'http://localhost:5173')

# Module 11: Billing & Payment Configuration
BILLING_ENABLED_PROVIDERS = [p.strip() for p in os.getenv('BILLING_ENABLED_PROVIDERS', 'mock').split(',') if p.strip()]
ALLOW_MOCK_PAYMENTS_STAGING = os.getenv('ALLOW_MOCK_PAYMENTS_STAGING', '0') == '1'
BILLING_DEFAULT_TRIAL_DAYS = int(os.getenv('BILLING_DEFAULT_TRIAL_DAYS', '14'))
BILLING_REFERRAL_REWARD_DAYS = int(os.getenv('BILLING_REFERRAL_REWARD_DAYS', '7'))
BILLING_UPSELL_COOLDOWN_DAYS = int(os.getenv('BILLING_UPSELL_COOLDOWN_DAYS', '7'))
BILLING_GRACE_PERIOD_DAYS = int(os.getenv('BILLING_GRACE_PERIOD_DAYS', '3'))

# Provider Credentials
SSLCOMMERZ_STORE_ID = os.getenv('SSLCOMMERZ_STORE_ID', '')
SSLCOMMERZ_STORE_PASSWD = os.getenv('SSLCOMMERZ_STORE_PASSWD', '')
SSLCOMMERZ_IS_SANDBOX = os.getenv('SSLCOMMERZ_IS_SANDBOX', 'true').lower() == 'true'

BKASH_APP_KEY = os.getenv('BKASH_APP_KEY', '')
BKASH_APP_SECRET = os.getenv('BKASH_APP_SECRET', '')
BKASH_USERNAME = os.getenv('BKASH_USERNAME', '')
BKASH_PASSWORD = os.getenv('BKASH_PASSWORD', '')
BKASH_IS_SANDBOX = os.getenv('BKASH_IS_SANDBOX', 'true').lower() == 'true'

STRIPE_PUBLISHABLE_KEY = os.getenv('STRIPE_PUBLISHABLE_KEY', '')
STRIPE_SECRET_KEY = os.getenv('STRIPE_SECRET_KEY', '')
STRIPE_WEBHOOK_SECRET = os.getenv('STRIPE_WEBHOOK_SECRET', '')

# Seller info snapshot for receipts
BILLING_SELLER_INFO = {
    'company_name': os.getenv('SELLER_COMPANY_NAME', 'FocusMate AI (Md. Rifat Islam Rizvi)'),
    'address': os.getenv('SELLER_ADDRESS', 'Dhaka, Bangladesh'),
    'bin_vat_number': os.getenv('SELLER_BIN_VAT', 'N/A (Individual Developer)'),
    'support_email': os.getenv('SELLER_SUPPORT_EMAIL', 'rifatrizviofficial001@gmail.com'),
    'contact_phone': os.getenv('SELLER_CONTACT_PHONE', '+8801779554391'),
}
