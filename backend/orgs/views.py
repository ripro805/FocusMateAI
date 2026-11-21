import uuid
from datetime import timedelta
from django.utils import timezone
from django.shortcuts import get_object_or_404
from django.contrib.auth import get_user_model
from django.db.models import Avg, Sum
from rest_framework import views, status, generics, permissions
from rest_framework.response import Response
from drf_spectacular.utils import extend_schema

from studies.models import StudySession
from .models import (
    Organization,
    OrgMember,
    Classroom,
    ClassTeacher,
    Enrollment,
    Announcement,
    StudyHall,
    ViewAudit,
    SeatLicense,
    SeatAssignment,
    WeeklyCohortSnapshot,
)
from .constants import (
    ORG_ROLE_OWNER,
    ORG_ROLE_ADMIN,
    ORG_ROLE_TEACHER,
    CONSENT_LEVEL_INDIVIDUAL,
)
from .rules import (
    generate_totp_secret,
    get_totp_provisioning_uri,
    verify_totp_code,
    can_view_individual_summary,
    aggregate_class_week,
    hash_ip,
)
from .serializers import (
    OrganizationSerializer,
    OrgMemberSerializer,
    ClassroomSerializer,
    ClassroomJoinSerializer,
    EnrollmentSerializer,
    ConsentUpdateSerializer,
    AnnouncementSerializer,
    StudyHallSerializer,
    SeatLicenseSerializer,
    SeatAssignRequestSerializer,
    ViewAuditSerializer,
    TOTPVerifySerializer,
)

User = get_user_model()


class OrganizationListCreateView(views.APIView):
    """
    List user's organizations or create a new Organization.
    """
    permission_classes = [permissions.IsAuthenticated]

    @extend_schema(responses={200: OrganizationSerializer(many=True)})
    def get(self, request):
        memberships = OrgMember.objects.filter(user=request.user).values_list('organization_id', flat=True)
        orgs = Organization.objects.filter(id__in=memberships)
        serializer = OrganizationSerializer(orgs, many=True)
        return Response(serializer.data)

    @extend_schema(request=OrganizationSerializer, responses={201: OrganizationSerializer})
    def post(self, request):
        serializer = OrganizationSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        org = serializer.save(created_by=request.user)

        # Creator is default Owner
        OrgMember.objects.create(
            organization=org,
            user=request.user,
            role=ORG_ROLE_OWNER
        )

        # Create initial SeatLicense (10 seats valid for 1 year)
        SeatLicense.objects.create(
            organization=org,
            total_seats=org.license_seats,
            expires_at=timezone.now() + timedelta(days=365)
        )

        return Response(OrganizationSerializer(org).data, status=status.HTTP_201_CREATED)


class OrganizationDetailView(views.APIView):
    permission_classes = [permissions.IsAuthenticated]

    def _get_org_and_member(self, request, org_id):
        org = get_object_or_404(Organization, id=org_id)
        member = OrgMember.objects.filter(organization=org, user=request.user).first()
        return org, member

    def get(self, request, org_id):
        org, member = self._get_org_and_member(request, org_id)
        if not member:
            return Response({"detail": "Not a member of this organization."}, status=status.HTTP_403_FORBIDDEN)
        return Response(OrganizationSerializer(org).data)

    def patch(self, request, org_id):
        org, member = self._get_org_and_member(request, org_id)
        if not member or member.role not in [ORG_ROLE_OWNER, ORG_ROLE_ADMIN]:
            return Response({"detail": "Admin permission required."}, status=status.HTTP_403_FORBIDDEN)
        serializer = OrganizationSerializer(org, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(serializer.data)


class OrgMemberListCreateView(views.APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request, org_id):
        org = get_object_or_404(Organization, id=org_id)
        if not OrgMember.objects.filter(organization=org, user=request.user).exists():
            return Response({"detail": "Forbidden."}, status=status.HTTP_403_FORBIDDEN)
        members = OrgMember.objects.filter(organization=org)
        return Response(OrgMemberSerializer(members, many=True).data)

    def post(self, request, org_id):
        org = get_object_or_404(Organization, id=org_id)
        current_member = OrgMember.objects.filter(organization=org, user=request.user).first()
        if not current_member or current_member.role not in [ORG_ROLE_OWNER, ORG_ROLE_ADMIN]:
            return Response({"detail": "Admin permission required to add members."}, status=status.HTTP_403_FORBIDDEN)

        email = request.data.get('email', '').strip().lower()
        role = request.data.get('role', ORG_ROLE_TEACHER)
        target_user = User.objects.filter(email=email).first()
        if not target_user:
            return Response({"detail": "User with this email not registered yet."}, status=status.HTTP_404_NOT_FOUND)

        if OrgMember.objects.filter(organization=org, user=target_user).exists():
            return Response({"detail": "User is already an organization member."}, status=status.HTTP_400_BAD_REQUEST)

        member = OrgMember.objects.create(
            organization=org,
            user=target_user,
            role=role
        )
        return Response(OrgMemberSerializer(member).data, status=status.HTTP_201_CREATED)


class OrgMemberDeleteView(views.APIView):
    permission_classes = [permissions.IsAuthenticated]

    def delete(self, request, org_id, member_id):
        org = get_object_or_404(Organization, id=org_id)
        current_member = OrgMember.objects.filter(organization=org, user=request.user).first()
        if not current_member or current_member.role not in [ORG_ROLE_OWNER, ORG_ROLE_ADMIN]:
            return Response({"detail": "Admin permission required."}, status=status.HTTP_403_FORBIDDEN)

        target_member = get_object_or_404(OrgMember, id=member_id, organization=org)
        if target_member.role == ORG_ROLE_OWNER:
            return Response({"detail": "Cannot remove the owner of the organization."}, status=status.HTTP_400_BAD_REQUEST)

        target_member.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


class OrgSeatsView(views.APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request, org_id):
        org = get_object_or_404(Organization, id=org_id)
        license_obj = SeatLicense.objects.filter(organization=org).order_by('-created_at').first()
        if not license_obj:
            license_obj = SeatLicense.objects.create(
                organization=org,
                total_seats=org.license_seats,
                expires_at=timezone.now() + timedelta(days=365)
            )

        assignments = license_obj.assignments.filter(revoked_at__isnull=True).select_related('user', 'user__profile')
        assigned_list = [
            {
                "assignment_id": str(a.id),
                "user_id": a.user.id,
                "email": a.user.email,
                "display_name": getattr(a.user.profile, 'display_name', '') if hasattr(a.user, 'profile') else '',
                "assigned_at": a.assigned_at,
            }
            for a in assignments
        ]

        return Response({
            "license": SeatLicenseSerializer(license_obj).data,
            "assignments": assigned_list
        })


class OrgSeatAssignView(views.APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request, org_id):
        org = get_object_or_404(Organization, id=org_id)
        current_member = OrgMember.objects.filter(organization=org, user=request.user).first()
        if not current_member or current_member.role not in [ORG_ROLE_OWNER, ORG_ROLE_ADMIN]:
            return Response({"detail": "Admin permission required to assign seats."}, status=status.HTTP_403_FORBIDDEN)

        serializer = SeatAssignRequestSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        email = serializer.validated_data['email'].strip().lower()

        target_user = User.objects.filter(email=email).first()
        if not target_user:
            return Response({"detail": "User with this email is not registered."}, status=status.HTTP_404_NOT_FOUND)

        license_obj = SeatLicense.objects.filter(organization=org).order_by('-created_at').first()
        if not license_obj or license_obj.available_seats_count() <= 0:
            return Response({"detail": "No available seat licenses remaining."}, status=status.HTTP_400_BAD_REQUEST)

        existing = SeatAssignment.objects.filter(license=license_obj, user=target_user, revoked_at__isnull=True).first()
        if existing:
            return Response({"detail": "Student already holds an active seat assignment."}, status=status.HTTP_400_BAD_REQUEST)

        assignment = SeatAssignment.objects.create(license=license_obj, user=target_user)
        return Response({
            "detail": "Seat assigned successfully.",
            "assignment_id": str(assignment.id),
            "email": target_user.email
        }, status=status.HTTP_201_CREATED)


class OrgSeatRevokeView(views.APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request, org_id):
        org = get_object_or_404(Organization, id=org_id)
        current_member = OrgMember.objects.filter(organization=org, user=request.user).first()
        if not current_member or current_member.role not in [ORG_ROLE_OWNER, ORG_ROLE_ADMIN]:
            return Response({"detail": "Admin permission required."}, status=status.HTTP_403_FORBIDDEN)

        assignment_id = request.data.get('assignment_id')
        assignment = get_object_or_404(SeatAssignment, id=assignment_id, license__organization=org, revoked_at__isnull=True)
        assignment.revoked_at = timezone.now()
        assignment.save(update_fields=['revoked_at'])
        return Response({"detail": "Seat license revoked."})


class Org2FASetupView(views.APIView):
    """
    Staff 2FA Setup endpoint: Generates Base32 TOTP secret and provisioning URI.
    """
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        secret = generate_totp_secret()
        uri = get_totp_provisioning_uri(secret, request.user.email)

        # Store secret provisionally on user's org membership(s)
        OrgMember.objects.filter(user=request.user).update(totp_secret=secret)

        return Response({
            "secret": secret,
            "provisioning_uri": uri,
            "instructions": "Scan with Google Authenticator, Authy, or 1Password, then verify with a 6-digit code."
        })


class Org2FAVerifyView(views.APIView):
    """
    Staff 2FA Verify endpoint: Activates 4-hour verified staff session.
    """
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        serializer = TOTPVerifySerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        code = serializer.validated_data['code']

        membership = OrgMember.objects.filter(user=request.user).first()
        if not membership or not membership.totp_secret:
            return Response({"detail": "2FA setup not initiated. Call /2fa/setup first."}, status=status.HTTP_400_BAD_REQUEST)

        if not verify_totp_code(membership.totp_secret, code):
            return Response({"detail": "Invalid TOTP code. Please try again."}, status=status.HTTP_400_BAD_REQUEST)

        # Mark all user memberships as verified
        OrgMember.objects.filter(user=request.user).update(totp_verified_at=timezone.now())

        return Response({
            "detail": "2FA verified successfully.",
            "expires_in_seconds": 4 * 3600
        })


class ClassroomListCreateView(views.APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        # Return classrooms where user is a teacher, org staff, or enrolled student
        teacher_classes = Classroom.objects.filter(
            teachers__teacher__user=request.user
        )
        enrolled_classes = Classroom.objects.filter(
            enrollments__student=request.user,
            enrollments__is_active=True
        )
        staff_orgs = OrgMember.objects.filter(user=request.user).values_list('organization_id', flat=True)
        staff_classes = Classroom.objects.filter(organization_id__in=staff_orgs)

        combined = (teacher_classes | enrolled_classes | staff_classes).distinct()
        return Response(ClassroomSerializer(combined, many=True).data)

    def post(self, request):
        org_id = request.data.get('organization')
        org = get_object_or_404(Organization, id=org_id)
        member = OrgMember.objects.filter(organization=org, user=request.user).first()
        if not member or not member.is_staff_or_above:
            return Response({"detail": "Teacher or Staff permission required to create a classroom."}, status=status.HTTP_403_FORBIDDEN)

        serializer = ClassroomSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        classroom = serializer.save(organization=org)

        # Assign creator as teacher with individual view enabled
        ClassTeacher.objects.create(
            classroom=classroom,
            teacher=member,
            can_view_individual=True
        )

        # Auto-create StudyHall
        StudyHall.objects.create(
            classroom=classroom,
            title=f"{classroom.name} Study Hall"
        )

        return Response(ClassroomSerializer(classroom).data, status=status.HTTP_201_CREATED)


class ClassroomDetailView(views.APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request, class_id):
        classroom = get_object_or_404(Classroom, id=class_id)
        return Response(ClassroomSerializer(classroom).data)

    def patch(self, request, class_id):
        classroom = get_object_or_404(Classroom, id=class_id)
        member = OrgMember.objects.filter(organization=classroom.organization, user=request.user).first()
        if not member or not member.is_staff_or_above:
            return Response({"detail": "Forbidden."}, status=status.HTTP_403_FORBIDDEN)

        serializer = ClassroomSerializer(classroom, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(serializer.data)


class ClassroomJoinView(views.APIView):
    """
    Student joins a classroom via unique class code (e.g. 'FMAT-7X9K').
    """
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        serializer = ClassroomJoinSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        code = serializer.validated_data['code'].strip().upper()

        classroom = Classroom.objects.filter(code=code, is_active=True).first()
        if not classroom:
            return Response({"detail": "Invalid or expired classroom code."}, status=status.HTTP_404_NOT_FOUND)

        enrollment, created = Enrollment.objects.get_or_create(
            classroom=classroom,
            student=request.user,
            defaults={'is_active': True}
        )

        if not created and not enrollment.is_active:
            enrollment.is_active = True
            enrollment.save(update_fields=['is_active'])

        return Response({
            "detail": "Successfully joined classroom.",
            "enrollment": EnrollmentSerializer(enrollment).data
        }, status=status.HTTP_200_OK if not created else status.HTTP_201_CREATED)


class ClassroomRosterView(views.APIView):
    """
    Returns student roster for teachers and admins.
    """
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request, class_id):
        classroom = get_object_or_404(Classroom, id=class_id)
        member = OrgMember.objects.filter(organization=classroom.organization, user=request.user).first()
        if not member or not member.is_staff_or_above:
            return Response({"detail": "Staff access required."}, status=status.HTTP_403_FORBIDDEN)

        enrollments = classroom.enrollments.filter(is_active=True).select_related('student', 'student__profile')
        return Response(EnrollmentSerializer(enrollments, many=True).data)


class ClassroomEnrollmentConsentView(views.APIView):
    """
    Student updates their own consent tier for a classroom.
    """
    permission_classes = [permissions.IsAuthenticated]

    def patch(self, request, class_id):
        classroom = get_object_or_404(Classroom, id=class_id)
        enrollment = get_object_or_404(Enrollment, classroom=classroom, student=request.user, is_active=True)

        serializer = ConsentUpdateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        enrollment.consent_level = serializer.validated_data['consent_level']
        enrollment.save(update_fields=['consent_level'])

        return Response(EnrollmentSerializer(enrollment).data)


class ClassroomCohortAnalyticsView(views.APIView):
    """
    Returns weekly aggregated cohort analytics enforcing K-Anonymity.
    """
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request, class_id):
        classroom = get_object_or_404(Classroom, id=class_id)
        week_start = request.query_params.get('week_start')
        if not week_start:
            # Default to start of current week (Monday)
            today = timezone.localdate()
            week_start = today - timedelta(days=today.weekday())

        data = aggregate_class_week(classroom, week_start)
        return Response(data)


class ClassroomStudentSummaryView(views.APIView):
    """
    Gated endpoint for teachers to inspect an individual student's weekly study summary.
    Enforces student consent, teacher assignment, fresh 2FA, and logs ViewAudit.
    """
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request, class_id, student_id):
        classroom = get_object_or_404(Classroom, id=class_id)
        student_user = get_object_or_404(User, id=student_id)

        ip = request.META.get('REMOTE_ADDR')
        can_view, error_msg = can_view_individual_summary(
            viewer_user=request.user,
            student_user=student_user,
            classroom=classroom,
            ip_address=ip
        )

        if not can_view:
            return Response({"detail": error_msg}, status=status.HTTP_403_FORBIDDEN)

        # Compute student's summary for last 7 days
        week_start = timezone.localdate() - timedelta(days=7)
        sessions = StudySession.objects.filter(
            user=student_user,
            started_at__date__gte=week_start
        )

        total_seconds = sessions.aggregate(s=Sum('duration_seconds'))['s'] or 0
        avg_focus = sessions.aggregate(a=Avg('focus_score'))['a'] or 0.0

        return Response({
            "student_id": student_user.id,
            "display_name": getattr(student_user.profile, 'display_name', '') if hasattr(student_user, 'profile') else '',
            "classroom_name": classroom.name,
            "days_studied": sessions.values('started_at__date').distinct().count(),
            "total_study_seconds": total_seconds,
            "avg_focus_score": round(float(avg_focus), 1),
            "sessions_count": sessions.count(),
        })


class ClassroomStudyHallView(views.APIView):
    """
    Study Hall synchronization and heartbeat endpoint.
    """
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request, class_id):
        classroom = get_object_or_404(Classroom, id=class_id)
        hall, _ = StudyHall.objects.get_or_create(classroom=classroom)
        return Response(StudyHallSerializer(hall).data)

    def post(self, request, class_id):
        """Heartbeat ping from student in active session."""
        classroom = get_object_or_404(Classroom, id=class_id)
        hall, _ = StudyHall.objects.get_or_create(classroom=classroom)

        focus_score = request.data.get('focus_score', 80.0)
        hall.is_live = True
        hall.active_students_count = max(1, hall.active_students_count + 1 if not hall.is_live else hall.active_students_count)
        hall.avg_focus_score = round((hall.avg_focus_score + float(focus_score)) / 2, 1)
        hall.save(update_fields=['is_live', 'active_students_count', 'avg_focus_score'])

        return Response({
            "status": "acknowledged",
            "active_students": hall.active_students_count,
            "room_focus": hall.avg_focus_score
        })


class ClassroomAnnouncementListCreateView(views.APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request, class_id):
        classroom = get_object_or_404(Classroom, id=class_id)
        announcements = classroom.announcements.all()
        return Response(AnnouncementSerializer(announcements, many=True).data)

    def post(self, request, class_id):
        classroom = get_object_or_404(Classroom, id=class_id)
        member = OrgMember.objects.filter(organization=classroom.organization, user=request.user).first()
        if not member or not member.is_staff_or_above:
            return Response({"detail": "Teacher or Staff permission required."}, status=status.HTTP_403_FORBIDDEN)

        serializer = AnnouncementSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        announcement = serializer.save(classroom=classroom, author=member)
        return Response(AnnouncementSerializer(announcement).data, status=status.HTTP_201_CREATED)


class OrgAuditListView(views.APIView):
    """
    Audit log list view for organization owners/admins.
    """
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request, org_id):
        org = get_object_or_404(Organization, id=org_id)
        member = OrgMember.objects.filter(organization=org, user=request.user).first()
        if not member or member.role not in [ORG_ROLE_OWNER, ORG_ROLE_ADMIN]:
            return Response({"detail": "Owner/Admin permission required to view audit logs."}, status=status.HTTP_403_FORBIDDEN)

        audits = ViewAudit.objects.filter(classroom__organization=org)
        return Response(ViewAuditSerializer(audits, many=True).data)
