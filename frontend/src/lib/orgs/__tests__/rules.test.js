import { describe, it, expect } from 'vitest';
import {
  K_MIN_STUDENTS,
  CONSENT_TIERS,
  isKAnonymitySatisfied,
  getMaskedStudentIdentifier,
} from '../rules.js';

describe('Module 12 Organization Privacy Rules', () => {
  it('enforces K_MIN_STUDENTS threshold of 5', () => {
    expect(K_MIN_STUDENTS).toBe(5);
    expect(isKAnonymitySatisfied(4)).toBe(false);
    expect(isKAnonymitySatisfied(5)).toBe(true);
    expect(isKAnonymitySatisfied(12)).toBe(true);
    expect(isKAnonymitySatisfied(0)).toBe(false);
  });

  it('masks student name when consent is aggregate or none', () => {
    const enrollment = {
      consent_level: CONSENT_TIERS.AGGREGATE,
      student_pseudonym: 'Student-7X9K',
      student: { display_name: 'Anika Rahman', email: 'anika@example.com' },
    };

    expect(getMaskedStudentIdentifier(enrollment)).toBe('Student-7X9K');
  });

  it('reveals real display name only when consent is individual', () => {
    const enrollment = {
      consent_level: CONSENT_TIERS.INDIVIDUAL,
      student_pseudonym: 'Student-7X9K',
      student: { display_name: 'Anika Rahman', email: 'anika@example.com' },
    };

    expect(getMaskedStudentIdentifier(enrollment)).toBe('Anika Rahman');
  });
});
