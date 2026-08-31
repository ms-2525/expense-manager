/** UI colour roles for signed money amounts. */

import type { TransactionType } from '@/domain/transactions';
import { colors } from '@/ui/theme/tokens';

export type MoneyColorRole = 'positive' | 'negative' | 'zero';

/**
 * Account ledger = one account’s +/− polarity.
 * Global = multi-account lists (home txn list, search, analysis, …).
 */
export type LedgerListScope = 'account' | 'global';

export function moneyColorRoleForMinor(minor: number): MoneyColorRole {
  if (minor > 0) return 'positive';
  if (minor < 0) return 'negative';
  return 'zero';
}

/** Ledger signed deltas — zero is neutral; non-zero is signed. */
export function moneyColorRoleForSigned(minor: number): MoneyColorRole {
  if (minor === 0) return 'zero';
  return minor > 0 ? 'positive' : 'negative';
}

/** Map role → token colour (green / red / primary). */
export function moneyColor(role: MoneyColorRole): string {
  if (role === 'positive') return colors.moneyPositive;
  if (role === 'negative') return colors.moneyNegative;
  return colors.textPrimary;
}

/** Ledger / form cashback ₹ — ₹0 is muted, not primary. */
export function cashbackCaptionColor(minor: number): string {
  if (minor === 0) return colors.textMuted;
  return moneyColor(moneyColorRoleForSigned(minor));
}

export function cashbackValueAccent(
  caption: { text: string; minor: number } | null,
): { text: string; color: string } | undefined {
  if (caption == null) return undefined;
  return { text: caption.text, color: cashbackCaptionColor(caption.minor) };
}

/**
 * True when transfer amount should be absolute + muted (no +/−).
 * On a multi-account list a transfer is + for one account and − for another.
 */
export function isGlobalTransferAmountNeutral(
  type: TransactionType,
  scope: LedgerListScope,
): boolean {
  return scope === 'global' && type === 'transfer';
}

/**
 * Primary amount colour on transaction form / detail (not account delta).
 *
 * - Expense: positive spend → red; negative refund → green
 * - Income: positive → green; negative → red
 * - Transfer: neutral (caller keeps type accent)
 */
export function transactionPrimaryAmountColorRole(
  type: TransactionType,
  primaryAmountMinor: number,
): MoneyColorRole {
  if (primaryAmountMinor === 0 || type === 'transfer') return 'zero';
  if (type === 'expense') {
    // Positive stored spend is outflow (red); negative is refund (green).
    return primaryAmountMinor < 0 ? 'positive' : 'negative';
  }
  return moneyColorRoleForSigned(primaryAmountMinor);
}
