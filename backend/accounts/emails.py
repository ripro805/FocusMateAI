import logging
from django.core.mail import EmailMultiAlternatives
from django.template.loader import render_to_string
from django.conf import settings
from .tokens import generate_email_verification_token, generate_password_reset_token

logger = logging.getLogger(__name__)


def send_verification_email(user, frontend_origin=None):
    """
    Safely send email verification link to user. Never raises exceptions.
    """
    try:
        uidb64, token = generate_email_verification_token(user)
        origin = frontend_origin or getattr(settings, 'FRONTEND_URL', 'http://localhost:5173')
        verify_url = f"{origin.rstrip('/')}/verify-email?uid={uidb64}&token={token}"

        display_name = ''
        if hasattr(user, 'profile') and user.profile.display_name:
            display_name = user.profile.display_name

        context = {
            'user': user,
            'display_name': display_name,
            'verify_url': verify_url,
        }

        subject = 'Verify your email — FocusMate AI'
        text_body = render_to_string('accounts/email/verify_email.txt', context)
        html_body = render_to_string('accounts/email/verify_email.html', context)

        from_email = getattr(settings, 'DEFAULT_FROM_EMAIL', 'noreply@focusmate.ai')
        msg = EmailMultiAlternatives(subject, text_body, from_email, [user.email])
        msg.attach_alternative(html_body, 'text/html')
        msg.send(fail_silently=False)
        logger.info(f"Sent email verification to {user.id}")
        return True
    except Exception as e:
        logger.warning(f"Failed to send email verification to user {user.id}: {e}")
        return False


def send_password_reset_email(user, frontend_origin=None):
    """
    Safely send password reset link to user. Never raises exceptions.
    """
    try:
        uidb64, token = generate_password_reset_token(user)
        origin = frontend_origin or getattr(settings, 'FRONTEND_URL', 'http://localhost:5173')
        reset_url = f"{origin.rstrip('/')}/reset-password?uid={uidb64}&token={token}"

        display_name = ''
        if hasattr(user, 'profile') and user.profile.display_name:
            display_name = user.profile.display_name

        context = {
            'user': user,
            'display_name': display_name,
            'reset_url': reset_url,
        }

        subject = 'Reset your password — FocusMate AI'
        text_body = render_to_string('accounts/email/password_reset.txt', context)
        html_body = render_to_string('accounts/email/password_reset.html', context)

        from_email = getattr(settings, 'DEFAULT_FROM_EMAIL', 'noreply@focusmate.ai')
        msg = EmailMultiAlternatives(subject, text_body, from_email, [user.email])
        msg.attach_alternative(html_body, 'text/html')
        msg.send(fail_silently=False)
        logger.info(f"Sent password reset email to {user.id}")
        return True
    except Exception as e:
        logger.warning(f"Failed to send password reset email to user {user.id}: {e}")
        return False
