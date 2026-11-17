from django.core.signing import TimestampSigner, BadSignature, SignatureExpired
from django.utils.http import urlsafe_base64_encode, urlsafe_base64_decode
from django.utils.encoding import force_bytes, force_str
from django.contrib.auth import get_user_model
from django.contrib.auth.tokens import default_token_generator

User = get_user_model()
signer = TimestampSigner(salt='focusmate-email-verification')

# Verification tokens valid for 24 hours
VERIFICATION_TOKEN_MAX_AGE_SECONDS = 24 * 3600


def encode_uid(user_id):
    return urlsafe_base64_encode(force_bytes(str(user_id)))


def decode_uid(uidb64):
    try:
        return force_str(urlsafe_base64_decode(uidb64))
    except Exception:
        return None


def generate_email_verification_token(user):
    """
    Generate signed verification token containing user pk and email.
    """
    uidb64 = encode_uid(user.pk)
    payload = f"{user.pk}:{user.email.lower()}"
    token = signer.sign(payload)
    return uidb64, token


def verify_email_verification_token(uidb64, token):
    """
    Verify the token, return (user, None) on success or (None, error_code).
    """
    user_id = decode_uid(uidb64)
    if not user_id:
        return None, 'invalid_uid'

    try:
        user = User.objects.get(pk=user_id)
    except User.DoesNotExist:
        return None, 'user_not_found'

    try:
        unsigned = signer.unsign(token, max_age=VERIFICATION_TOKEN_MAX_AGE_SECONDS)
        expected = f"{user.pk}:{user.email.lower()}"
        if unsigned != expected:
            return None, 'invalid_token'
    except SignatureExpired:
        return None, 'token_expired'
    except BadSignature:
        return None, 'invalid_token'

    return user, None


def generate_password_reset_token(user):
    """
    Generate password reset token using Django default token generator.
    """
    uidb64 = encode_uid(user.pk)
    token = default_token_generator.make_token(user)
    return uidb64, token


def verify_password_reset_token(uidb64, token):
    """
    Verify password reset token.
    """
    user_id = decode_uid(uidb64)
    if not user_id:
        return None, 'invalid_uid'

    try:
        user = User.objects.get(pk=user_id)
    except User.DoesNotExist:
        return None, 'user_not_found'

    if not default_token_generator.check_token(user, token):
        return None, 'invalid_token'

    return user, None
