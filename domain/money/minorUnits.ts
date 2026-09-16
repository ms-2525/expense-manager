/**
 * Money in integer minor units (paise). PRD §6.2 / §9.2 / §27.0
 * UI and Excel convert at the edge; storage and domain never use IEEE float as ledger type.
 */

const MINOR_PER_MAJOR = 100;
const DISPLAY_PATTERN = /^-?\d+(\.\d{1,2})?$/;

export class MoneyFormatError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'MoneyFormatError';
  }
}

/** Reject non-integer ledger values (no float storage path). */
export function assertIntegerMinor(value: number): asserts value is number {
  if (!Number.isInteger(value)) {
    throw new MoneyFormatError(
      `Ledger amounts must be integer minor units; got ${value}`,
    );
  }
  if (!Number.isSafeInteger(value)) {
    throw new MoneyFormatError(`Amount out of safe integer range: ${value}`);
  }
}

/**
 * Half away from zero (symmetric). JS `Math.round` is half toward +∞
 * (`-0.5` → `-0`). Cashback, the calculator, and display-to-minor all use
 * this so a spend and a refund of the same magnitude round the same way.
 * `+0` / `-0` collapse to `+0`.
 */
export function roundHalfAwayFromZero(value: number): number {
  if (!Number.isFinite(value)) return value;
  if (value === 0) return 0;
  const sign = value < 0 ? -1 : 1;
  const rounded = sign * Math.round(Math.abs(value) + Number.EPSILON);
  return rounded === 0 ? 0 : rounded;
}

/**
 * Parse a display decimal string into minor units.
 * Accepts "10.50", "10", "-3.25". Rejects floats, empty, and >2 decimal places.
 */
export function displayToMinor(display: string): number {
  const trimmed = display.trim();
  if (!DISPLAY_PATTERN.test(trimmed)) {
    throw new MoneyFormatError(
      `Invalid money display "${display}". Use up to 2 decimal places (e.g. 10.50).`,
    );
  }

  const negative = trimmed.startsWith('-');
  const absolute = negative ? trimmed.slice(1) : trimmed;
  const [wholePart, fractionPart = ''] = absolute.split('.');
  const whole = Number.parseInt(wholePart, 10);
  const fraction = Number.parseInt(fractionPart.padEnd(2, '0'), 10);
  const minor = whole * MINOR_PER_MAJOR + fraction;
  if (minor === 0) return 0;
  return negative ? -minor : minor;
}

/**
 * Format integer minor units as a fixed 2-decimal display string (no currency symbol).
 * 1050 → "10.50"; -325 → "-3.25"
 */
export function minorToDisplay(minor: number): string {
  assertIntegerMinor(minor);
  const negative = minor < 0;
  const absolute = Math.abs(minor);
  const whole = Math.floor(absolute / MINOR_PER_MAJOR);
  const fraction = absolute % MINOR_PER_MAJOR;
  const body = `${whole}.${fraction.toString().padStart(2, '0')}`;
  return negative ? `-${body}` : body;
}

/** Round-trip helper used by tests and form edges. */
export function roundTripDisplay(display: string): string {
  return minorToDisplay(displayToMinor(display));
}
