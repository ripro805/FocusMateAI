"""
FocusMate AI - Module 11 Billing Permissions.
Protects premium endpoints while strictly preventing paywalling of protected core features.
"""

from rest_framework.permissions import BasePermission
from rest_framework.exceptions import PermissionDenied
from .services import get_user_entitlements
from .constants import NEVER_PAYWALLED_FEATURES, ERROR_CODES
from core.models import AppConfig


class RequiresFeature:
    """
    DRF Permission factory checking user feature entitlement.
    Raises immediate AssertionError if applied to any protected core feature.
    """
    def __init__(self, feature_key: str):
        if feature_key in NEVER_PAYWALLED_FEATURES:
            raise AssertionError(
                f"Security & Privacy Invariant Violation: Attempted to paywall protected core feature '{feature_key}'!"
            )
        self.feature_key = feature_key

    def __call__(self):
        feature_key = self.feature_key

        class FeaturePermission(BasePermission):
            def has_permission(self, request, view):
                app_cfg = AppConfig.get_solo()
                if not app_cfg.premium_enabled:
                    # If premium system is kill-switched, grant open access to prevent disruption
                    return True

                if not request.user or not request.user.is_authenticated:
                    raise PermissionDenied({
                        'code': ERROR_CODES['PREMIUM_REQUIRED'],
                        'message': 'Sign in and an active study pass are required to access this feature.',
                        'feature_key': feature_key,
                    })

                entitlements = get_user_entitlements(request.user)
                features = entitlements.get('features', {})

                has_feature = features.get(feature_key, False)
                if not has_feature:
                    raise PermissionDenied({
                        'code': ERROR_CODES['PREMIUM_REQUIRED'],
                        'message': f"Feature '{feature_key}' requires an active premium pass.",
                        'feature_key': feature_key,
                    })

                return True

        return FeaturePermission()
