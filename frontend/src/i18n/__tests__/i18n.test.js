import { describe, it, expect } from 'vitest';
import {
  t,
  toBengaliDigits,
  toEnglishDigits,
  formatNumber,
  formatDuration,
  formatDate,
  formatTime,
} from '../index.js';

describe('FocusMate AI - i18n & Pluralization Engine', () => {
  it('translates simple dot-notation keys in Bengali and English', () => {
    expect(t('common.save', {}, 'bn')).toBe('সংরক্ষণ করুন');
    expect(t('common.save', {}, 'en')).toBe('Save');
    expect(t('live.status_focused', {}, 'bn')).toBe('মনোযোগী');
    expect(t('live.status_focused', {}, 'en')).toBe('Focused');
  });

  it('handles parameter interpolation with numeral conversions', () => {
    const resBn = t('live.adaptive_pomo_chip', { mins: 25 }, 'bn', true);
    expect(resBn).toBe('সুপারিশকৃত ব্লক: ২৫ মিনিট');

    const resEn = t('live.adaptive_pomo_chip', { mins: 25 }, 'en', false);
    expect(resEn).toBe('Suggested Block: 25 min');
  });

  it('handles ICU-style plurals correctly in both English and Bengali', () => {
    // English singular & plural
    expect(t('common.items_count', { count: 1 }, 'en', false)).toBe('1 item');
    expect(t('common.items_count', { count: 5 }, 'en', false)).toBe('5 items');

    // Bengali with Bengali numerals
    expect(t('common.items_count', { count: 1 }, 'bn', true)).toBe('১টি');
    expect(t('common.items_count', { count: 5 }, 'bn', true)).toBe('৫টি');
  });

  it('converts digits between Bengali and English', () => {
    expect(toBengaliDigits('1234567890')).toBe('১২৩৪৫৬৭৮৯০');
    expect(toEnglishDigits('১২৩৪৫৬৭৮৯০')).toBe('1234567890');
    expect(toBengaliDigits(45)).toBe('৪৫');
  });

  it('formats numbers with Bengali digits toggle', () => {
    expect(formatNumber(1250, { useBengaliDigits: true })).toBe('১,২৫০');
    expect(formatNumber(1250, { useBengaliDigits: false })).toBe('1,250');
  });

  it('formats duration in human readable Bengali and English', () => {
    expect(formatDuration(3665, { locale: 'bn', useBengaliDigits: true, compact: false })).toBe('১ ঘণ্টা ১ মিনিট');
    expect(formatDuration(3665, { locale: 'bn', useBengaliDigits: true, compact: true })).toBe('১ঘ. ১মি.');
    expect(formatDuration(3665, { locale: 'en', compact: false })).toBe('1h 1m');
  });
});
