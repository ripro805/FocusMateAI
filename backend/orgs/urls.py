from django.urls import path
from .views import (
    OrganizationListCreateView,
    OrganizationDetailView,
    OrgMemberListCreateView,
    OrgMemberDeleteView,
    OrgSeatsView,
    OrgSeatAssignView,
    OrgSeatRevokeView,
    Org2FASetupView,
    Org2FAVerifyView,
    OrgAuditListView,
)

urlpatterns = [
    path('', OrganizationListCreateView.as_view(), name='org-list-create'),
    path('<uuid:org_id>/', OrganizationDetailView.as_view(), name='org-detail'),
    path('<uuid:org_id>/members/', OrgMemberListCreateView.as_view(), name='org-members'),
    path('<uuid:org_id>/members/<uuid:member_id>/', OrgMemberDeleteView.as_view(), name='org-member-delete'),
    path('<uuid:org_id>/seats/', OrgSeatsView.as_view(), name='org-seats'),
    path('<uuid:org_id>/seats/assign/', OrgSeatAssignView.as_view(), name='org-seat-assign'),
    path('<uuid:org_id>/seats/revoke/', OrgSeatRevokeView.as_view(), name='org-seat-revoke'),
    path('<uuid:org_id>/audits/', OrgAuditListView.as_view(), name='org-audits'),
    path('2fa/setup/', Org2FASetupView.as_view(), name='org-2fa-setup'),
    path('2fa/verify/', Org2FAVerifyView.as_view(), name='org-2fa-verify'),
]
