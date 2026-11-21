/**
 * FocusMate AI - Module 12 Organization & Classroom Privacy Rules (Client-side helper).
 */

export const K_MIN_STUDENTS = 5;

export const CONSENT_TIERS = {
  NONE: 'none',
  AGGREGATE: 'aggregate',
  INDIVIDUAL: 'individual',
};

/**
 * Checks whether cohort data meets the K-anonymity privacy standard.
 */
export function isKAnonymitySatisfied(studentCount) {
  return typeof studentCount === 'number' && studentCount >= K_MIN_STUDENTS;
}

/**
 * Masks student name based on consent level.
 */
export function getMaskedStudentIdentifier(enrollment) {
  if (!enrollment) return 'Unknown Student';
  if (enrollment.consent_level === CONSENT_TIERS.INDIVIDUAL && enrollment.student) {
    return enrollment.student.display_name || enrollment.student.email;
  }
  return enrollment.student_pseudonym || 'Pseudonymous Student';
}
