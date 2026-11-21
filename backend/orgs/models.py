import uuid
import secrets
from django.db import models
from django.conf import settings
from django.utils import timezone
from .constants import (
    ORG_ROLE_CHOICES,
    ORG_ROLE_OWNER,
    CONSENT_LEVEL_CHOICES,
    CONSENT_LEVEL_AGGREGATE,
)


def generate_class_code():
    """Generates an 8-character unique alphanumeric join code, e.g. 'FMAT-7X9K'."""
    chars = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ"
    suffix = "".join(secrets.choice(chars) for _ in range(4))
    return f"FMAT-{suffix}"


def generate_pseudonym():
    """Generates a pseudonymous identifier for students in classroom views."""
    chars = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ"
    suffix = "".join(secrets.choice(chars) for _ in range(4))
    return f"Student-{suffix}"


class Organization(models.Model):
    """
    Organization entity (e.g. School, Coaching Center, University Department).
    """
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    name = models.CharField(max_length=200)
    slug = models.SlugField(max_length=220, unique=True)
    billing_contact_email = models.EmailField()
    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='created_organizations'
    )
    license_seats = models.PositiveIntegerField(default=10)
    max_classrooms = models.PositiveIntegerField(default=20)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return self.name


class OrgMember(models.Model):
    """
    Membership of a user in an Organization with assigned role and 2FA secrets.
    """
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    organization = models.ForeignKey(
        Organization,
        on_delete=models.CASCADE,
        related_name='members'
    )
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='org_memberships'
    )
    role = models.CharField(max_length=20, choices=ORG_ROLE_CHOICES, default=ORG_ROLE_OWNER)
    totp_secret = models.CharField(max_length=64, blank=True, default='')
    totp_verified_at = models.DateTimeField(null=True, blank=True)
    joined_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = ('organization', 'user')
        ordering = ['joined_at']

    def __str__(self):
        return f"{self.user.email} in {self.organization.name} ({self.role})"

    @property
    def is_staff_or_above(self):
        return self.role in ['owner', 'admin', 'teacher', 'staff']


class OrgInvite(models.Model):
    """
    Pending invitations to join an organization.
    """
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    organization = models.ForeignKey(
        Organization,
        on_delete=models.CASCADE,
        related_name='invites'
    )
    email = models.EmailField()
    role = models.CharField(max_length=20, choices=ORG_ROLE_CHOICES)
    code = models.CharField(max_length=32, unique=True)
    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='sent_org_invites'
    )
    expires_at = models.DateTimeField()
    accepted_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    def is_valid(self):
        return self.accepted_at is None and timezone.now() < self.expires_at

    def __str__(self):
        return f"Invite for {self.email} to {self.organization.name}"


class Classroom(models.Model):
    """
    Classroom or cohort within an organization (e.g. 'Class 10 Physics Batch A').
    """
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    organization = models.ForeignKey(
        Organization,
        on_delete=models.CASCADE,
        related_name='classrooms'
    )
    name = models.CharField(max_length=200)
    code = models.CharField(max_length=20, unique=True, default=generate_class_code)
    subject = models.CharField(max_length=100, blank=True, default='')
    grade_level = models.CharField(max_length=50, blank=True, default='')
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.name} ({self.code})"


class ClassTeacher(models.Model):
    """
    Teacher assigned to supervise a classroom.
    """
    classroom = models.ForeignKey(
        Classroom,
        on_delete=models.CASCADE,
        related_name='teachers'
    )
    teacher = models.ForeignKey(
        OrgMember,
        on_delete=models.CASCADE,
        related_name='assigned_classes'
    )
    can_view_individual = models.BooleanField(default=False)
    assigned_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = ('classroom', 'teacher')

    def __str__(self):
        return f"{self.teacher.user.email} -> {self.classroom.name}"


class Enrollment(models.Model):
    """
    Student enrollment in a classroom with explicit, revocable consent tier.
    """
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    classroom = models.ForeignKey(
        Classroom,
        on_delete=models.CASCADE,
        related_name='enrollments'
    )
    student = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='class_enrollments'
    )
    consent_level = models.CharField(
        max_length=20,
        choices=CONSENT_LEVEL_CHOICES,
        default=CONSENT_LEVEL_AGGREGATE
    )
    student_pseudonym = models.CharField(
        max_length=50,
        blank=True,
        default=generate_pseudonym
    )
    is_active = models.BooleanField(default=True)
    enrolled_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = ('classroom', 'student')
        ordering = ['enrolled_at']

    def __str__(self):
        return f"{self.student.email} in {self.classroom.name} ({self.consent_level})"


class Announcement(models.Model):
    """
    Classroom broadcast announcement from a teacher or admin.
    """
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    classroom = models.ForeignKey(
        Classroom,
        on_delete=models.CASCADE,
        related_name='announcements'
    )
    author = models.ForeignKey(
        OrgMember,
        on_delete=models.CASCADE,
        related_name='announcements'
    )
    title = models.CharField(max_length=200)
    content = models.TextField()
    pinned = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-pinned', '-created_at']

    def __str__(self):
        return f"[{self.classroom.name}] {self.title}"


class StudyHall(models.Model):
    """
    Virtual synchronized study hall room for a classroom.
    """
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    classroom = models.OneToOneField(
        Classroom,
        on_delete=models.CASCADE,
        related_name='study_hall'
    )
    title = models.CharField(max_length=200, default='Class Study Hall')
    is_live = models.BooleanField(default=False)
    active_students_count = models.PositiveIntegerField(default=0)
    avg_focus_score = models.FloatField(default=0.0)
    started_at = models.DateTimeField(null=True, blank=True)
    ended_at = models.DateTimeField(null=True, blank=True)

    def __str__(self):
        return f"StudyHall for {self.classroom.name} (Live: {self.is_live})"


class ViewAudit(models.Model):
    """
    Tamper-evident audit log recording every staff inspection of student data.
    """
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    viewer = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='view_audits_performed'
    )
    target_student = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='view_audits_received'
    )
    classroom = models.ForeignKey(
        Classroom,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='audit_records'
    )
    reason = models.CharField(max_length=255)
    ip_hash = models.CharField(max_length=64, blank=True, default='')
    timestamp = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-timestamp']

    def __str__(self):
        return f"{self.viewer.email} viewed {self.target_student.email} at {self.timestamp}"


class SeatLicense(models.Model):
    """
    B2B seat license bucket purchased by an organization.
    """
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    organization = models.ForeignKey(
        Organization,
        on_delete=models.CASCADE,
        related_name='seat_licenses'
    )
    total_seats = models.PositiveIntegerField(default=10)
    expires_at = models.DateTimeField()
    created_at = models.DateTimeField(auto_now_add=True)

    def active_seats_count(self):
        return self.assignments.filter(revoked_at__isnull=True).count()

    def available_seats_count(self):
        return max(0, self.total_seats - self.active_seats_count())

    def __str__(self):
        return f"Seats for {self.organization.name}: {self.active_seats_count()}/{self.total_seats}"


class SeatAssignment(models.Model):
    """
    Individual student assignment to an organization seat license.
    """
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    license = models.ForeignKey(
        SeatLicense,
        on_delete=models.CASCADE,
        related_name='assignments'
    )
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='seat_assignments'
    )
    assigned_at = models.DateTimeField(auto_now_add=True)
    revoked_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        ordering = ['-assigned_at']

    def __str__(self):
        return f"{self.user.email} assigned to {self.license.organization.name}"


class WeeklyCohortSnapshot(models.Model):
    """
    Precomputed k-anonymized weekly study summary for a classroom cohort.
    """
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    classroom = models.ForeignKey(
        Classroom,
        on_delete=models.CASCADE,
        related_name='cohort_snapshots'
    )
    week_start = models.DateField()
    student_count = models.PositiveIntegerField(default=0)
    k_anonymity_satisfied = models.BooleanField(default=False)
    total_study_seconds = models.PositiveIntegerField(default=0)
    avg_focus_score = models.FloatField(default=0.0)
    metrics_json = models.JSONField(default=dict)
    computed_at = models.DateTimeField(auto_now=True)

    class Meta:
        unique_together = ('classroom', 'week_start')
        ordering = ['-week_start']

    def __str__(self):
        return f"Cohort {self.classroom.name} Week {self.week_start} (K={self.k_anonymity_satisfied})"
