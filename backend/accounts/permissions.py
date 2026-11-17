from rest_framework.permissions import BasePermission
from rest_framework.exceptions import PermissionDenied


class IsEmailVerified(BasePermission):
    """
    Allows access only to authenticated users who have verified their email address.
    """
    message = "Email verification is required to access this feature."

    def has_permission(self, request, view):
        if not request.user or not request.user.is_authenticated:
            return False

        if not request.user.email_verified_at:
            raise PermissionDenied(self.message, code='EMAIL_NOT_VERIFIED')

        return True
