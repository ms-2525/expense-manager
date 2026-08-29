/**
 * Amount display / input helpers (UI only).
 * Storage remains integer minor units always.
 *
 * Presets (Settings):
 * - indian  → Indian grouping + 2 decimals   e.g. 12,34,567.89
 * - western → US/UK grouping + 2 decimals    e.g. 1,234,567.89
 * - integer → **no comma separators** + 2 decimals e.g. 1234567.89
 *   (storage key remains `integer` for schema / profile compatibility)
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

export function isAmountDisplayFormat(
  value: string,
): value is AmountDisplayFormat {
  return (AMOUNT_DISPLAY_FORMATS as readonly string[]).includes(value);
}

/** True when the format shows two decimal places (all current presets). */
export function allowsDecimals(_format: AmountDisplayFormat): boolean {
  return true;
}

/** True when the format inserts thousand / lakh commas. */
export function usesAmountGrouping(format: AmountDisplayFormat): boolean {
  return format === 'indian' || format === 'western';
}

/** Strip grouping commas/spaces before domain parse. */
export function stripAmountGrouping(display: string): string {
  return display.replace(/,/g, '').replace(/\s/g, '').trim();
}

/**
 * Parse user amount text (with or without commas) → minor units.
 * All formats allow up to 2 decimals; grouping is optional.
 */
export function parseAmountToMinor(
  display: string,
  _format: AmountDisplayFormat,
): number {
  const plain = stripAmountGrouping(display);
  if (!plain || plain === '-' || plain === '.') {
    throw new MoneyFormatError('Amount is required.');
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
 * Integer counts (backup wells, search N, SMS match count).
 * Same grouping as Settings amount format — never decimals.
 */
export function formatGroupedCount(
  n: number,
  format: AmountDisplayFormat,
): string {
  if (!Number.isFinite(n)) return '0';
  const whole = Math.trunc(n);
  const sign = whole < 0 ? '-' : '';
  const digits = String(Math.abs(whole));
  if (!usesAmountGrouping(format)) {
    const normalized = digits.replace(/^0+(?=\d)/, '') || '0';
    return `${sign}${normalized}`;
  }
  const style = format === 'indian' ? 'indian' : 'western';
  return `${sign}${groupIntegerDigits(digits, style)}`;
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
  const plain = minorToDisplay(abs);

  if (!usesAmountGrouping(format)) {
    // No commas — always two decimals (e.g. 1234567.89).
    return negative ? `-${plain}` : plain;
  }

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
  _format: AmountDisplayFormat,
): string {
  let t = stripAmountGrouping(raw);
  if (!t) return '';

  const neg = t.startsWith('-');
  t = t.replace(/-/g, '');
  if (neg) t = t.replace(/^\s*/, '');

  t = t.replace(/[^\d.]/g, '');

  const firstDot = t.indexOf('.');
  if (firstDot === -1) {
    t = t.replace(/^0+(?=\d)/, '');
    return neg ? `-${t}` : t;
  }

  let whole = t.slice(0, firstDot).replace(/\./g, '');
  let frac = t.slice(firstDot + 1).replace(/\./g, '');
  whole = whole.replace(/^0+(?=\d)/, '');
  if (frac.length > 2) frac = frac.slice(0, 2);
  const body =
    frac.length > 0 || t.endsWith('.') ? `${whole || '0'}.${frac}` : whole;
  // preserve trailing dot while typing "12."
  const withDot =
    t.endsWith('.') && frac.length === 0 ? `${whole || '0'}.` : body;
  return neg ? `-${withDot}` : withDot;
}

/**
 * Apply grouping commas to a sanitized plain amount for the TextInput.
 * `integer` (no-separator) mode returns the plain value unchanged.
 */
export function formatAmountTypingDisplay(
  plain: string,
  format: AmountDisplayFormat,
): string {
  if (!plain || plain === '-' || plain === '.' || plain === '-.') return plain;

  if (!usesAmountGrouping(format)) {
    return plain;
  }

  const neg = plain.startsWith('-');
  const body = neg ? plain.slice(1) : plain;
  const style = format === 'western' ? 'western' : 'indian';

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

/** minor → string for form initial values. */
export function minorToAmountInput(
  minor: number,
  format: AmountDisplayFormat,
): string {
  return formatAmountTypingDisplay(minorToDisplay(minor), format);
}

/**
 * Closed AmountField display text from a form value string.
 * Always applies Settings grouping (Indian / Western / none) + 2 decimals
 * when the value parses; empty → `emptyDisplay`.
 */
export function formatAmountFieldDisplay(
  value: string,
  format: AmountDisplayFormat,
  emptyDisplay = '0.00',
): { text: string; empty: boolean } {
  const trimmed = value.trim();
  if (!trimmed) return { text: emptyDisplay, empty: true };
  try {
    return {
      text: formatMinorAmount(parseAmountToMinor(trimmed, format), format),
      empty: false,
    };
  } catch {
    // Incomplete / unexpected — still group whatever plain digits we can.
    return {
      text: formatAmountTypingDisplay(stripAmountGrouping(trimmed), format),
      empty: false,
    };
  }
}
