/**
 * Optional transaction clock time — stored separately from transaction_date.
 *
 * Storage: `HH:mm` (24h, zero-padded). Nullable when date-only.
 * Schema column: transactions.transaction_time (TEXT, optional).
 * Display: 12-hour (h:mm AM/PM) or 24-hour (HH:mm) — UI preference only.
 */

import { DateFormatError, pad2 } from './calendarDate';

/** Storage pattern — hour 00–23, minute 00–59. */
export const TRANSACTION_TIME_PATTERN = /^([01]\d|2[0-3]):([0-5]\d)$/;

/** UI preference for how times appear / how the field is labeled. */
export const TIME_DISPLAY_FORMATS = ['12h', '24h'] as const;

export type TimeDisplayFormat = (typeof TIME_DISPLAY_FORMATS)[number];

/** Match current field default (HH:mm storage shown as-is). */
export const DEFAULT_TIME_DISPLAY_FORMAT: TimeDisplayFormat = '24h';

export function isTimeDisplayFormat(value: string): value is TimeDisplayFormat {
  return (TIME_DISPLAY_FORMATS as readonly string[]).includes(value);
}

/**
 * Local wall-clock now as storage HH:mm.
 */
export function nowLocalTimeHm(): string {
  const d = new Date();
  return `${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
}

/**
 * Normalize loose user entry → storage HH:mm.
 * Accepts 24h: "9:30", "09:30", "9.30", "930", "09:30:00".
 * Accepts 12h: "2:30 PM", "2:30pm", "14:30", "2 pm", "12:00 AM".
 * Empty / whitespace → null (date-only).
 */
export function parseTimeToHm(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;

  // 12-hour with minutes: "2:30 PM", "02:30:45pm", "2.30 am"
  const ampmColon = trimmed.match(
    /^(\d{1,2})[:.](\d{1,2})(?::\d{1,2})?\s*(a\.?m\.?|p\.?m\.?)$/i,
  );
  if (ampmColon) {
    const hour12 = Number(ampmColon[1]);
    const minute = Number(ampmColon[2]);
    const period = normalizePeriod(ampmColon[3]);
    return assertHmParts(hour12To24(hour12, period), minute);
  }

  // 12-hour compact: "0700PM", "070000 PM", "930am"
  const ampmCompact = trimmed.match(
    /^(\d{6}|\d{3,4})\s*(a\.?m\.?|p\.?m\.?)$/i,
  );
  if (ampmCompact) {
    const { hour, minute } = compactHmParts(ampmCompact[1]);
    const period = normalizePeriod(ampmCompact[2]);
    return assertHmParts(hour12To24(hour, period), minute);
  }

  // 12-hour hour only: "2 PM", "2pm"
  const ampmHour = trimmed.match(/^(\d{1,2})\s*(a\.?m\.?|p\.?m\.?)$/i);
  if (ampmHour) {
    const hour12 = Number(ampmHour[1]);
    const period = normalizePeriod(ampmHour[2]);
    return assertHmParts(hour12To24(hour12, period), 0);
  }

  // Already HH:mm or HH:mm:ss (24-hour)
  const colon = trimmed.match(/^(\d{1,2})[:.](\d{1,2})(?::\d{1,2})?$/);
  if (colon) {
    const h = Number(colon[1]);
    const m = Number(colon[2]);
    return assertHmParts(h, m);
  }

  // Compact HHmm / Hmm / HHmmss (24-hour)
  if (/^(?:\d{6}|\d{3,4})$/.test(trimmed)) {
    const { hour, minute } = compactHmParts(trimmed);
    return assertHmParts(hour, minute);
  }

  throw new DateFormatError(
    'Use time as HH:mm (24-hour) or h:mm AM/PM (12-hour).',
  );
}

/**
 * Validate storage form; returns same string or throws.
 */
export function assertTransactionTime(value: string): string {
  if (!TRANSACTION_TIME_PATTERN.test(value)) {
    throw new DateFormatError('Time must be stored as HH:mm (24-hour).');
  }
  return value;
}

/**
 * Format storage HH:mm for the text field / previews.
 * 24h → "15:45"; 12h → "3:45 PM".
 */
export function formatHmForDisplay(
  hm: string | null | undefined,
  format: TimeDisplayFormat = DEFAULT_TIME_DISPLAY_FORMAT,
): string {
  if (hm == null || hm === '') return '';
  try {
    const ok = assertTransactionTime(hm.length >= 5 ? hm.slice(0, 5) : hm);
    const { hour, minute } = hmToParts(ok);
    if (format === '24h') {
      return `${pad2(hour)}:${pad2(minute)}`;
    }
    const { hour12, period } = hour24To12(hour);
    return `${hour12}:${pad2(minute)} ${period}`;
  } catch {
    // Best-effort if legacy value is messy
    return hm.slice(0, 5);
  }
}

/** Placeholder text for TimeField by format. */
export function timeInputPlaceholder(format: TimeDisplayFormat): string {
  return format === '12h' ? 'h:mm AM' : 'HH:mm';
}

export function hour24To12(hour24: number): {
  hour12: number;
  period: 'AM' | 'PM';
} {
  if (
    !Number.isInteger(hour24) ||
    hour24 < 0 ||
    hour24 > 23
  ) {
    throw new DateFormatError('Invalid hour.');
  }
  const period: 'AM' | 'PM' = hour24 < 12 ? 'AM' : 'PM';
  const hour12 = hour24 % 12 === 0 ? 12 : hour24 % 12;
  return { hour12, period };
}

export function hour12To24(hour12: number, period: 'AM' | 'PM'): number {
  if (
    !Number.isInteger(hour12) ||
    hour12 < 1 ||
    hour12 > 12
  ) {
    throw new DateFormatError('Hour must be 1–12 for 12-hour time.');
  }
  if (period === 'AM') {
    return hour12 === 12 ? 0 : hour12;
  }
  return hour12 === 12 ? 12 : hour12 + 12;
}

/** Compact digits: Hmm / HHmm / HHmmss → hour + minute (seconds dropped). */
function compactHmParts(digits: string): { hour: number; minute: number } {
  const normalized = digits.length === 6 ? digits : digits.padStart(4, '0');
  return {
    hour: Number(normalized.slice(0, 2)),
    minute: Number(normalized.slice(2, 4)),
  };
}

function assertHmParts(hour: number, minute: number): string {
  if (
    !Number.isInteger(hour) ||
    !Number.isInteger(minute) ||
    hour < 0 ||
    hour > 23 ||
    minute < 0 ||
    minute > 59
  ) {
    throw new DateFormatError('Invalid time. Hour 0–23, minute 0–59.');
  }
  return `${pad2(hour)}:${pad2(minute)}`;
}

function normalizePeriod(raw: string): 'AM' | 'PM' {
  const c = raw.replace(/\./g, '').toUpperCase();
  if (c.startsWith('A')) return 'AM';
  if (c.startsWith('P')) return 'PM';
  throw new DateFormatError('Use AM or PM.');
}

export function hmToParts(hm: string): { hour: number; minute: number } {
  const ok = assertTransactionTime(hm);
  return {
    hour: Number(ok.slice(0, 2)),
    minute: Number(ok.slice(3, 5)),
  };
}

export function partsToHm(hour: number, minute: number): string {
  return assertHmParts(hour, minute);
}
