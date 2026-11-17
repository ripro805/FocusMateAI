/**
 * FocusMate AI - Pure Translation Engine
 * Dot-notation lookup, parameter interpolation, and ICU-style pluralization.
 */

import bnLocale from './locales/bn.json';
import enLocale from './locales/en.json';
import { toBengaliDigits } from './formatters.js';

export const locales = {
  bn: bnLocale,
  en: enLocale,
};

/**
 * Resolve a dot-separated key in an object.
 */
function resolveKey(obj, path) {
  if (!obj || !path) return undefined;
  const parts = path.split('.');
  let current = obj;
  for (const part of parts) {
    if (current && typeof current === 'object' && part in current) {
      current = current[part];
    } else {
      return undefined;
    }
  }
  return typeof current === 'string' ? current : undefined;
}

/**
 * Pure translation function.
 * @param {string} key - e.g. "coach.title", "common.items_count"
 * @param {object} [params] - interpolation parameters
 * @param {string} [locale='bn'] - 'bn' or 'en'
 * @param {boolean} [useBengaliDigits=true]
 * @returns {string} translated text
 */
export function t(key, params = {}, locale = 'bn', useBengaliDigits = true) {
  const dict = locales[locale] || locales.bn;
  let text = resolveKey(dict, key);

  // Fallback to English if not found in Bengali, or vice versa
  if (text === undefined) {
    const fallbackDict = locale === 'bn' ? locales.en : locales.bn;
    text = resolveKey(fallbackDict, key);
  }

  if (text === undefined) {
    // Return key itself if missing
    return key;
  }

  // 1. Process ICU-style plural patterns:
  // e.g. {count, plural, one {# item} other {# items}}
  const pluralRegex = /\{(\w+),\s*plural,\s*one\s*\{([^}]+)\}\s*other\s*\{([^}]+)\}\}/g;
  text = text.replace(pluralRegex, (match, paramName, oneClause, otherClause) => {
    const countVal = Number(params[paramName]) || 0;
    const clause = countVal === 1 ? oneClause : otherClause;
    const formattedCount = (locale === 'bn' && useBengaliDigits)
      ? toBengaliDigits(countVal)
      : String(countVal);
    return clause.replace(/#/g, formattedCount);
  });

  // 2. Process standard parameter interpolations: {paramName}
  for (const [k, v] of Object.entries(params)) {
    const formattedVal = (locale === 'bn' && useBengaliDigits && typeof v === 'number')
      ? toBengaliDigits(v)
      : String(v ?? '');
    text = text.replace(new RegExp(`\\{${k}\\}`, 'g'), formattedVal);
  }

  return text;
}

export * from './formatters.js';
