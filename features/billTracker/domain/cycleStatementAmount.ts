/**
 * Statement-amount field ↔ storage. Blank means unspecified (null), not ₹0.
 */

import {
  minorToAmountInput,
  parseAmountToMinor,
  type AmountDisplayFormat,
} from '@/domain/money';

export function cycleStatementMinorFromInput(
  text: string,
  format: AmountDisplayFormat,
): number | null {
  const trimmed = text.trim();
  if (!trimmed) return null;
  return parseAmountToMinor(trimmed, format);
}

export function cycleStatementInputFromMinor(
  minor: number | null,
  format: AmountDisplayFormat,
): string {
  return minor == null ? '' : minorToAmountInput(minor, format);
}
