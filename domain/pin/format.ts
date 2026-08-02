/**
 * App PIN format rules (ticket 12A).
 * Hashing stays in storage (expo-crypto) — this module is pure.
 */

export const APP_PIN_LENGTH = 4;

/** True when value is exactly four decimal digits (0–9). */
export function isFourDigitPin(value: string): boolean {
  return /^\d{4}$/.test(value);
}
