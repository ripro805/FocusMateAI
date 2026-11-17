/**
 * FocusMate AI - Localization Formatters
 * Formats numbers, durations, dates and times using native Intl API
 * with toggleable Bengali numeral conversion (0-9 -> ০-৯).
 */

const BN_DIGITS = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];

export function toBengaliDigits(input) {
  if (input === null || input === undefined) return '';
  return String(input).replace(/[0-9]/g, (digit) => BN_DIGITS[parseInt(digit, 10)]);
}

export function toEnglishDigits(input) {
  if (input === null || input === undefined) return '';
  return String(input).replace(/[০-৯]/g, (char) => String(BN_DIGITS.indexOf(char)));
}

/**
 * Format number with optional Bengali digit substitution
 */
export function formatNumber(num, options = {}) {
  const {
    locale = 'bn-BD',
    useBengaliDigits = true,
    decimals = 0,
  } = options;

  if (num === null || num === undefined || isNaN(Number(num))) {
    return '0';
  }

  const formatted = Number(num).toLocaleString('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });

  return useBengaliDigits ? toBengaliDigits(formatted) : formatted;
}

/**
 * Format duration in seconds into human-readable text
 * e.g. "2h 15m" or "২ ঘণ্টা ১৫ মিনিট"
 */
export function formatDuration(seconds, options = {}) {
  const {
    locale = 'bn',
    useBengaliDigits = true,
    compact = false,
  } = options;

  const totalSecs = Math.max(0, Math.floor(Number(seconds) || 0));
  const hrs = Math.floor(totalSecs / 3600);
  const mins = Math.floor((totalSecs % 3600) / 60);
  const secs = totalSecs % 60;

  const num = (n) => (useBengaliDigits ? toBengaliDigits(n) : String(n));

  if (locale === 'bn') {
    if (hrs > 0) {
      return compact
        ? `${num(hrs)}ঘ. ${num(mins)}মি.`
        : `${num(hrs)} ঘণ্টা ${num(mins)} মিনিট`;
    }
    if (mins > 0) {
      return compact ? `${num(mins)}মি.` : `${num(mins)} মিনিট`;
    }
    return compact ? `${num(secs)}সে.` : `${num(secs)} সেকেন্ড`;
  }

  // English
  if (hrs > 0) {
    return `${hrs}h ${mins}m`;
  }
  if (mins > 0) {
    return `${mins}m ${secs}s`;
  }
  return `${secs}s`;
}

/**
 * Format Date using Intl.DateTimeFormat
 */
export function formatDate(dateInput, options = {}) {
  const {
    locale = 'bn-BD',
    useBengaliDigits = true,
    format = 'medium',
  } = options;

  const d = dateInput instanceof Date ? dateInput : new Date(dateInput);
  if (isNaN(d.getTime())) return '';

  const dateOpts = format === 'short'
    ? { day: 'numeric', month: 'numeric', year: 'numeric' }
    : { day: 'numeric', month: 'short', year: 'numeric' };

  const formatted = new Intl.DateTimeFormat('en-US', dateOpts).format(d);
  return useBengaliDigits ? toBengaliDigits(formatted) : formatted;
}

/**
 * Format Time using Intl.DateTimeFormat
 */
export function formatTime(dateInput, options = {}) {
  const {
    useBengaliDigits = true,
  } = options;

  const d = dateInput instanceof Date ? dateInput : new Date(dateInput);
  if (isNaN(d.getTime())) return '';

  const formatted = new Intl.DateTimeFormat('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  }).format(d);

  return useBengaliDigits ? toBengaliDigits(formatted) : formatted;
}
