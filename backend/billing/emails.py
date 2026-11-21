"""
FocusMate AI - Bilingual transactional emails for billing (Receipt & Voucher Gift).
Strictly privacy-preserving: No tracking pixels or external web beacons.
"""

import logging
from django.core.mail import send_mail
from django.conf import settings

logger = logging.getLogger(__name__)


def send_receipt_email(payment):
    """Sends bilingual receipt confirmation email to buyer."""
    receipt = getattr(payment, 'receipt', None)
    receipt_no = receipt.number if receipt else 'N/A'
    user = payment.user
    amount_major = f"{payment.amount_minor / 100:.2f}"

    subject = f"[FocusMate AI] Payment Receipt / ক্রয়ের রসিদ ({receipt_no})"
    message = f"""Dear Student,

Thank you for your study pass purchase on FocusMate AI!
আপনার ফোকাসমেট এআই স্টাডি পাস ক্রয়ের জন্য আন্তরিক ধন্যবাদ।

--- Payment Details / ক্রয়ের বিবরণ ---
Receipt Number / রসিদ নম্বর: {receipt_no}
Plan / প্যাকেজ: {payment.plan.name_en} ({payment.plan.name_bn})
Duration / সময়সীমা: {payment.plan.period_days} Days / দিন
Amount Paid / পরিশোধিত মূল্য: {payment.currency} {amount_major}
Payment Method / মাধ্যম: {payment.provider.upper()}
Date / তারিখ: {payment.paid_at.strftime('%Y-%m-%d %H:%M UTC') if payment.paid_at else 'N/A'}

You can view and print your full official receipt anytime in your dashboard:
{settings.FRONTEND_URL}/app/billing

Best wishes for your productive study sessions!
আপনার সুন্দর ও মনোযোগী পড়াশোনার শুভকামনায়,
FocusMate AI Team
"""
    try:
        send_mail(
            subject=subject,
            message=message,
            from_email=settings.DEFAULT_FROM_EMAIL,
            recipient_list=[user.email],
            fail_silently=True,
        )
    except Exception as e:
        logger.warning(f"[Billing Email] Failed to send receipt email: {e}")
