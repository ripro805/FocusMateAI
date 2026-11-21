import uuid
from datetime import timedelta
from django.test import TestCase
from django.contrib.auth import get_user_model
from django.utils import timezone
from rest_framework.test import APIClient
from rest_framework import status

from studies.models import StudySession
from billing.models import EntitlementGrant
from orgs.models import (
    Organization,
    OrgMember,
    Classroom,
    ClassTeacher,
    Enrollment,
    SeatLicense,
    SeatAssignment,
    ViewAudit,
)
from orgs.constants import (
    ORG_ROLE_OWNER,
    ORG_ROLE_TEACHER,
    CONSENT_LEVEL_INDIVIDUAL,
    CONSENT_LEVEL_AGGREGATE,
    CONSENT_LEVEL_NONE,
)
from orgs.rules import (
    generate_totp_secret,
    verify_totp_code,
    can_view_individual_summary,
    aggregate_class_week,
)

User = get_user_model()


class OrganizationAndClassroomTests(TestCase):
    def setUp(self):
        self.client = APIClient()

        # Users
        self.owner_user = User.objects.create_user(email="owner@school.org", password="Password123!")
        self.teacher_user = User.objects.create_user(email="teacher@school.org", password="Password123!")
        self.student_users = [
            User.objects.create_user(email=f"student{i}@school.org", password="Password123!")
            for i in range(1, 8)
        ]
        self.outsider_user = User.objects.create_user(email="outsider@other.org", password="Password123!")

        # Create Org and Membership
        self.org = Organization.objects.create(
            name="Dhaka Science Academy",
            slug="dhaka-science-academy",
            billing_contact_email="admin@school.org",
            created_by=self.owner_user,
            license_seats=20
        )
        self.owner_member = OrgMember.objects.create(
            organization=self.org,
            user=self.owner_user,
            role=ORG_ROLE_OWNER
        )
        self.teacher_member = OrgMember.objects.create(
            organization=self.org,
            user=self.teacher_user,
            role=ORG_ROLE_TEACHER
        )

        # Classroom
        self.classroom = Classroom.objects.create(
            organization=self.org,
            name="Physics 101 Batch A",
            code="PHY-A101"
        )
        self.class_teacher = ClassTeacher.objects.create(
            classroom=self.classroom,
            teacher=self.teacher_member,
            can_view_individual=True
        )

    def test_org_creation_and_default_license(self):
        self.client.force_authenticate(user=self.owner_user)
        res = self.client.post("/api/v1/org/", {
            "name": "Chittagong High School",
            "slug": "chittagong-high-school",
            "billing_contact_email": "billing@chs.edu.bd"
        })
        self.assertEqual(res.status_code, status.HTTP_201_CREATED)
        new_org_id = res.data["id"]
        self.assertTrue(SeatLicense.objects.filter(organization_id=new_org_id).exists())

    def test_student_joins_classroom_and_consent_levels(self):
        student = self.student_users[0]
        self.client.force_authenticate(user=student)

        # Join via class code
        join_res = self.client.post("/api/v1/classes/join/", {"code": "PHY-A101"})
        self.assertEqual(join_res.status_code, status.HTTP_201_CREATED)
        self.assertEqual(join_res.data["enrollment"]["consent_level"], CONSENT_LEVEL_AGGREGATE)

        # Update consent to individual
        class_id = str(self.classroom.id)
        consent_res = self.client.patch(f"/api/v1/classes/{class_id}/enrollment/", {
            "consent_level": CONSENT_LEVEL_INDIVIDUAL
        })
        self.assertEqual(consent_res.status_code, status.HTTP_200_OK)
        self.assertEqual(consent_res.data["consent_level"], CONSENT_LEVEL_INDIVIDUAL)

    def test_k_anonymity_suppression_when_under_5_students(self):
        today = timezone.localdate()
        week_start = today - timedelta(days=today.weekday())

        # Only 3 students enroll and study
        for s in self.student_users[:3]:
            Enrollment.objects.create(classroom=self.classroom, student=s, consent_level=CONSENT_LEVEL_AGGREGATE)
            StudySession.objects.create(
                client_id=uuid.uuid4(),
                user=s,
                started_at=timezone.now(),
                ended_at=timezone.now() + timedelta(seconds=3600),
                duration_seconds=3600,
                focus_score=85.0
            )

        data = aggregate_class_week(self.classroom, week_start)
        self.assertFalse(data["k_anonymity_satisfied"])
        self.assertIn("Fewer than 5 students studied", data["suppression_notice"])
        self.assertIsNone(data["daily_trends"])

    def test_k_anonymity_satisfied_when_5_or_more_students(self):
        today = timezone.localdate()
        week_start = today - timedelta(days=today.weekday())

        # 6 students enroll and study
        for s in self.student_users[:6]:
            Enrollment.objects.create(classroom=self.classroom, student=s, consent_level=CONSENT_LEVEL_AGGREGATE)
            StudySession.objects.create(
                client_id=uuid.uuid4(),
                user=s,
                started_at=timezone.now(),
                ended_at=timezone.now() + timedelta(seconds=3600),
                duration_seconds=3600,
                focus_score=88.0
            )

        data = aggregate_class_week(self.classroom, week_start)
        self.assertTrue(data["k_anonymity_satisfied"])
        self.assertIsNotNone(data["daily_trends"])
        self.assertEqual(len(data["daily_trends"]), 7)

    def test_staff_2fa_and_individual_summary_view_with_audit(self):
        student = self.student_users[0]
        # Student gives individual consent
        Enrollment.objects.create(classroom=self.classroom, student=student, consent_level=CONSENT_LEVEL_INDIVIDUAL)
        StudySession.objects.create(
            client_id=uuid.uuid4(),
            user=student,
            started_at=timezone.now(),
            ended_at=timezone.now() + timedelta(seconds=1800),
            duration_seconds=1800,
            focus_score=92.0
        )

        # 1. Teacher attempts view without 2FA -> Blocked
        can_view, err = can_view_individual_summary(self.teacher_user, student, self.classroom)
        self.assertFalse(can_view)
        self.assertIn("2FA verification expired", err)

        # 2. Teacher activates 2FA
        secret = generate_totp_secret()
        self.teacher_member.totp_secret = secret
        self.teacher_member.totp_verified_at = timezone.now()
        self.teacher_member.save()

        # 3. Teacher attempts view with 2FA -> Allowed and Audited
        can_view, err = can_view_individual_summary(self.teacher_user, student, self.classroom, ip_address="127.0.0.1")
        self.assertTrue(can_view)
        self.assertIsNone(err)

        # Verify audit log was created
        audit = ViewAudit.objects.filter(viewer=self.teacher_user, target_student=student).first()
        self.assertIsNotNone(audit)
        self.assertEqual(audit.classroom, self.classroom)

    def test_individual_summary_blocked_if_student_opted_out(self):
        student = self.student_users[1]
        # Student chooses aggregate only
        Enrollment.objects.create(classroom=self.classroom, student=student, consent_level=CONSENT_LEVEL_AGGREGATE)

        # Teacher has 2FA
        self.teacher_member.totp_verified_at = timezone.now()
        self.teacher_member.save()

        can_view, err = can_view_individual_summary(self.teacher_user, student, self.classroom)
        self.assertFalse(can_view)
        self.assertIn("opted out", err)

    def test_seat_assignment_and_billing_grant_synchronization(self):
        license_obj = SeatLicense.objects.create(
            organization=self.org,
            total_seats=10,
            expires_at=timezone.now() + timedelta(days=180)
        )
        student = self.student_users[2]

        # Assign seat
        assignment = SeatAssignment.objects.create(license=license_obj, user=student)

        # Signal should create EntitlementGrant with source='org_seat'
        grants = EntitlementGrant.objects.filter(user=student, source='org_seat', ends_at__gt=timezone.now())
        self.assertTrue(grants.exists())

        # Revoke seat
        assignment.revoked_at = timezone.now()
        assignment.save()

        # Signal should deactivate grant
        active_grants = EntitlementGrant.objects.filter(user=student, source='org_seat', ends_at__gt=timezone.now())
        self.assertFalse(active_grants.exists())

    def test_cross_tenant_isolation(self):
        self.client.force_authenticate(user=self.outsider_user)

        # Outsider cannot fetch org details or roster
        res = self.client.get(f"/api/v1/org/{self.org.id}/")
        self.assertEqual(res.status_code, status.HTTP_403_FORBIDDEN)

        res_roster = self.client.get(f"/api/v1/classes/{self.classroom.id}/roster/")
        self.assertEqual(res_roster.status_code, status.HTTP_403_FORBIDDEN)
