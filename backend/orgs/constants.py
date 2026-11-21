"""
FocusMate AI - Module 12 Organizations & Classrooms Constants.
Defines role choices, consent policies, k-anonymity limits, and audit actions.
"""

# K-Anonymity privacy thresholds
K_MIN_STUDENTS = 5       # Minimum active students required to present aggregated cohort distributions
K_MIN_HISTORICAL_SESSIONS = 10

# Org Roles
ORG_ROLE_OWNER = 'owner'
ORG_ROLE_ADMIN = 'admin'
ORG_ROLE_TEACHER = 'teacher'
ORG_ROLE_STAFF = 'staff'

ORG_ROLE_CHOICES = [
    (ORG_ROLE_OWNER, 'Owner'),
    (ORG_ROLE_ADMIN, 'Administrator'),
    (ORG_ROLE_TEACHER, 'Teacher'),
    (ORG_ROLE_STAFF, 'Staff Member'),
]

# Student Consent Levels for Classrooms
CONSENT_LEVEL_NONE = 'none'              # Student is enrolled but shares zero study data
CONSENT_LEVEL_AGGREGATE = 'aggregate'    # Contributes only to anonymized k-anonymity cohort aggregates
CONSENT_LEVEL_INDIVIDUAL = 'individual'  # Allows assigned teachers with 2FA to view individual weekly study summary

CONSENT_LEVEL_CHOICES = [
    (CONSENT_LEVEL_NONE, 'No Data Sharing'),
    (CONSENT_LEVEL_AGGREGATE, 'Cohort Aggregate Only'),
    (CONSENT_LEVEL_INDIVIDUAL, 'Teacher Weekly Summary Allowed'),
]

# 2FA / Session constraints
TOTP_SESSION_DURATION_SECONDS = 4 * 3600  # 4 hours
AUDIT_REASON_STUDENT_SUMMARY = 'student_weekly_summary_view'
AUDIT_REASON_ROSTER_VIEW = 'classroom_roster_view'
