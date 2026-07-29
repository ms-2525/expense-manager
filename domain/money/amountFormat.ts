/**
 * Amount display / input helpers (UI only).
 * Storage remains integer minor units always.
 *
 * Presets (Settings):
 * - indian  → Indian grouping + 2 decimals   e.g. 12,34,567.89
 * - western → US/UK grouping + 2 decimals    e.g. 1,234,567.89
 * - integer → no decimals (+ western groups) e.g. 1,234,568
 */

import {
  assertIntegerMinor,
  displayToMinor,
  minorToDisplay,
  MoneyFormatError,
} from './minorUnits';

export const AMOUNT_DISPLAY_FORMATS = [
  'indian',
  'western',
  'integer',
] as const;

export type AmountDisplayFormat = (typeof AMOUNT_DISPLAY_FORMATS)[number];

export const DEFAULT_AMOUNT_DISPLAY_FORMAT: AmountDisplayFormat = 'indian';

export const AMOUNT_DISPLAY_FORMAT_LABELS: Record<
  AmountDisplayFormat,
  { title: string; sample: string }
> = {
  indian: {
    title: 'Indian (lakhs)',
    sample: '12,34,567.89',
  },
  western: {
    title: 'USA / International',
    sample: '1,234,567.89',
  },
  integer: {
    title: 'No decimals',
    sample: '12,34,568',
  },
};

export function isAmountDisplayFormat(
  value: string,
): value is AmountDisplayFormat {
  return (AMOUNT_DISPLAY_FORMATS as readonly string[]).includes(value);
}

export function allowsDecimals(format: AmountDisplayFormat): boolean {
  return format !== 'integer';
}

/** Strip grouping commas/spaces before domain parse. */
export function stripAmountGrouping(display: string): string {
  return display.replace(/,/g, '').replace(/\s/g, '').trim();
}

/**
 * Parse user amount text (with or without commas) → minor units.
 * Integer mode: whole major units only (×100).
 */
export function parseAmountToMinor(
  display: string,
  format: AmountDisplayFormat,
): number {
  const plain = stripAmountGrouping(display);
  if (!plain || plain === '-' || plain === '.') {
    throw new MoneyFormatError('Amount is required.');
  }

  if (format === 'integer') {
    if (!/^-?\d+$/.test(plain)) {
      throw new MoneyFormatError('Use whole numbers only (no decimals).');
    }
    const major = Number.parseInt(plain, 10);
    if (!Number.isSafeInteger(major)) {
      throw new MoneyFormatError('Amount out of range.');
    }
    return major * 100;
  }

  return displayToMinor(plain);
}

/** Group integer digit string (no sign, no fraction). */
export function groupIntegerDigits(
  digits: string,
  style: 'indian' | 'western',
): string {
  if (!digits) return '';
  // Keep leading zeros only if the whole thing is zeros
  const normalized = digits.replace(/^0+(?=\d)/, '') || '0';

  if (style === 'western') {
    return normalized.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  }

  // Indian: last 3, then pairs
  if (normalized.length <= 3) return normalized;
  const last3 = normalized.slice(-3);
  let rest = normalized.slice(0, -3);
  const pairs: string[] = [];
  while (rest.length > 2) {
    pairs.unshift(rest.slice(-2));
    rest = rest.slice(0, -2);
  }
  if (rest.length) pairs.unshift(rest);
  return `${pairs.join(',')},${last3}`;
}

/**
 * Format minor units for display (lists, MoneyText) per settings.
 */
export function formatMinorAmount(
  minor: number,
  format: AmountDisplayFormat,
): string {
  assertIntegerMinor(minor);
  const negative = minor < 0;
  const abs = Math.abs(minor);

  if (format === 'integer') {
    const major = Math.round(abs / 100);
    const grouped = groupIntegerDigits(String(major), 'indian');
    return negative ? `-${grouped}` : grouped;
  }

  const plain = minorToDisplay(abs);
  const [whole, frac = '00'] = plain.split('.');
  const style = format === 'indian' ? 'indian' : 'western';
  const grouped = groupIntegerDigits(whole, style);
  const body = `${grouped}.${frac}`;
  return negative ? `-${body}` : body;
}

/**
 * Sanitize live typing: block >2 decimals; strip illegal chars.
 * Returns plain digits (optional leading -, one ., max 2 fraction digits).
 * Commas are removed; caller may re-apply grouping for display.
 */
export function sanitizeAmountTyping(
  raw: string,
  format: AmountDisplayFormat,
): string {
  let t = stripAmountGrouping(raw);
  if (!t) return '';

  const neg = t.startsWith('-');
  t = t.replace(/-/g, '');
  if (neg) t = t.replace(/^\s*/, '');

  t = t.replace(/[^\d.]/g, '');

  if (format === 'integer') {
    // Drop fractional part entirely (do not glue digits across the dot).
    t = t.split('.')[0] ?? '';
    t = t.replace(/\D/g, '');
    t = t.replace(/^0+(?=\d)/, '');
    return neg && t ? `-${t}` : t;
  }

  const firstDot = t.indexOf('.');
  if (firstDot === -1) {
    t = t.replace(/^0+(?=\d)/, '');
    return neg ? `-${t}` : t;
  }

  let whole = t.slice(0, firstDot).replace(/\./g, '');
  let frac = t.slice(firstDot + 1).replace(/\./g, '');
  whole = whole.replace(/^0+(?=\d)/, '');
  if (frac.length > 2) frac = frac.slice(0, 2);
  const body = frac.length > 0 || t.endsWith('.') ? `${whole || '0'}.${frac}` : whole;
  // preserve trailing dot while typing "12."
  const withDot =
    t.endsWith('.') && frac.length === 0 ? `${whole || '0'}.` : body;
  return neg ? `-${withDot}` : withDot;
}

/**
 * Apply grouping commas to a sanitized plain amount for the TextInput.
 */
export function formatAmountTypingDisplay(
  plain: string,
  format: AmountDisplayFormat,
): string {
  if (!plain || plain === '-' || plain === '.' || plain === '-.') return plain;

  const neg = plain.startsWith('-');
  const body = neg ? plain.slice(1) : plain;
  const style = format === 'western' ? 'western' : 'indian';

  if (format === 'integer') {
    const grouped = groupIntegerDigits(body || '0', style);
    return neg ? `-${grouped}` : grouped;
  }

  const [wholeRaw, frac] = body.split('.');
  const whole = wholeRaw === '' ? '0' : wholeRaw;
  const grouped = groupIntegerDigits(whole, style);
  if (body.includes('.')) {
    const out = `${grouped}.${frac ?? ''}`;
    return neg ? `-${out}` : out;
  }
  return neg ? `-${grouped}` : grouped;
}

/** Combined: sanitize raw keystrokes then group for the field. */
export function processAmountInput(
  raw: string,
  format: AmountDisplayFormat,
): string {
  const plain = sanitizeAmountTyping(raw, format);
  return formatAmountTypingDisplay(plain, format);
}

/** minor → grouped string for form initial values. */
export function minorToAmountInput(
  minor: number,
  format: AmountDisplayFormat,
): string {
  if (format === 'integer') {
    return formatAmountTypingDisplay(
      String(Math.round(Math.abs(minor) / 100) * (minor < 0 ? -1 : 1)),
      format,
    );
  }
  return formatAmountTypingDisplay(minorToDisplay(minor), format);
}
