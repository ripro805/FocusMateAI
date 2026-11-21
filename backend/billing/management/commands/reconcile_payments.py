"""
FocusMate AI - Payment Reconciliation Command.
Cron job scheduled every 10 minutes to resolve stranded pending payments.
"""

from datetime import timedelta
from django.core.management.base import BaseCommand
from django.utils import timezone
from billing.models import Payment
from billing.constants import (
    PAYMENT_STATUS_PENDING,
    PAYMENT_STATUS_CREATED,
    PAYMENT_STATUS_EXPIRED,
    PAYMENT_STATUS_PAID,
)
from billing.providers import get_provider
from billing.services import finalize_payment


class Command(BaseCommand):
    help = "Reconciles pending and abandoned payments against provider status."

    def add_arguments(self, parser):
        parser.add_argument('--dry-run', action='store_true', help="Report without applying status transitions.")

    def handle(self, *args, **options):
        dry_run = options['dry_run']
        now = timezone.now()

        # 1. Abandoned payments in 'created' older than 2 hours -> 'expired'
        created_cutoff = now - timedelta(hours=2)
        abandoned_qs = Payment.objects.filter(
            status=PAYMENT_STATUS_CREATED,
            created_at__lt=created_cutoff
        )
        abandoned_count = abandoned_qs.count()
        if not dry_run and abandoned_count > 0:
            abandoned_qs.update(status=PAYMENT_STATUS_EXPIRED)
        self.stdout.write(f"Expired {abandoned_count} abandoned payments created > 2h ago.")

        # 2. Stranded payments in 'pending' older than 15 minutes -> query provider
        pending_cutoff = now - timedelta(minutes=15)
        pending_qs = Payment.objects.filter(
            status=PAYMENT_STATUS_PENDING,
            created_at__lt=pending_cutoff
        )

        total_checked = 0
        finalized_count = 0
        expired_count = 0
        errors = 0

        for payment in pending_qs:
            total_checked += 1
            try:
                provider = get_provider(payment.provider)
                query_ref = payment.provider_ref or str(payment.id)
                status_res = provider.query_status(query_ref)
                remote_status = status_res.get('status')

                if remote_status == PAYMENT_STATUS_PAID:
                    if not dry_run:
                        finalize_payment(
                            payment.id,
                            provider_event_id=f"reconcile_{payment.id.hex[:12]}",
                            provider_ref=query_ref,
                            validated_amount_minor=status_res.get('amount_minor'),
                            validated_currency=status_res.get('currency'),
                        )
                    finalized_count += 1
                elif remote_status in ('failed', 'cancelled'):
                    if not dry_run:
                        payment.status = remote_status
                        payment.save(update_fields=['status', 'updated_at'])
                else:
                    # If still pending after 24 hours, expire
                    if payment.created_at < now - timedelta(hours=24):
                        if not dry_run:
                            payment.status = PAYMENT_STATUS_EXPIRED
                            payment.save(update_fields=['status', 'updated_at'])
                        expired_count += 1

            except Exception as e:
                errors += 1
                self.stderr.write(f"Error querying payment {payment.id} on {payment.provider}: {e}")

        self.stdout.write(
            f"Reconciliation Complete: {total_checked} pending checked, "
            f"{finalized_count} finalized, {expired_count} expired, {errors} errors."
        )

        if total_checked > 0 and (errors / total_checked) > 0.5:
            self.stderr.write("High failure rate during payment reconciliation. Provider outage suspected.")
            return
