/**
 * Cashback percent (basis points) and amount helpers.
 * Store percent on the transaction; never treat cashback ₹ as authority.
 *
 * Sign (display):
 * - Expense: same sign as amount (+ spend → + cashback; − refund → − reversal)
 * - Income: opposite sign (+ income → − cashback; keeps the simple +/− line)
 */

import type { TransactionType } from '@/domain/transactions';

import {
  DEFAULT_AMOUNT_DISPLAY_FORMAT,
  formatMinorAmount,
  type AmountDisplayFormat,
} from './amountFormat';
import { assertIntegerMinor } from './minorUnits';

/** 1% = 100 bp; max matches transaction write path (1000%). */
export const CASHBACK_PERCENT_BP_MAX = 100_000;

/** @deprecated Use `TransactionType` from `@/domain/transactions`. */
export type CashbackTxnType = TransactionType;

/**
 * Parse display percent ("5", "1.75", "5%") → basis points.
 * Empty → 0. Prefer {@link parseOptionalPercentToBp} at form boundaries
 * (blank = no rate, `"0"` = 0% applied).
 */
export function parsePercentToBp(raw: string): number {
  const t = raw.trim().replace(/%/g, '');
  if (!t) return 0;
  if (!/^\d+(\.\d{1,2})?$/.test(t)) {
    throw new Error('Cashback % must be a number (e.g. 5 or 5.5).');
  }
  const n = Number(t);
  if (!Number.isFinite(n) || n < 0 || n > CASHBACK_PERCENT_BP_MAX / 100) {
    throw new Error('Cashback % out of range.');
  }
  return Math.round(n * 100);
}

/**
 * Form / import parse: blank → `null` (no rate). `"0"` / `"0%"` → `0` (0% applied).
 */
export function parseOptionalPercentToBp(raw: string): number | null {
  if (!raw.trim()) return null;
  return parsePercentToBp(raw);
}

/**
 * SQLite pair: `cashback_percent_bp` + `cashback_rate_set`.
 * `null` percent = no rate (rate_set 0). `0` = explicit 0%.
 */
export function storedCashbackColumns(percentBp: number | null | undefined): {
  cashbackPercentBp: number;
  cashbackRateSet: 0 | 1;
} {
  if (percentBp == null) {
    return { cashbackPercentBp: 0, cashbackRateSet: 0 };
  }
  if (!Number.isInteger(percentBp) || percentBp < 0) {
    throw new Error('Cashback basis points must be a non-negative integer.');
  }
  if (percentBp > CASHBACK_PERCENT_BP_MAX) {
    throw new Error('Cashback % out of range.');
  }
  return { cashbackPercentBp: percentBp, cashbackRateSet: 1 };
}

/**
 * Read stored pair → domain `number | null`.
 * Missing `rateSet` (old mocks / pre-migration rows): `percent > 0` is a rate.
 */
export function readStoredCashbackPercentBp(
  percentBp: number | null | undefined,
  rateSet: number | null | undefined,
): number | null {
  if (rateSet === 1) {
    const bp = percentBp ?? 0;
    if (!Number.isInteger(bp) || bp < 0) {
      throw new Error('Cashback basis points must be a non-negative integer.');
    }
    return bp;
  }
  if (rateSet == null && percentBp != null && percentBp > 0) {
    return percentBp;
  }
  return null;
}

/** Basis points → display percent without trailing junk ("1.5", "5"). */
export function formatBpAsPercent(bp: number): string {
  if (!Number.isInteger(bp) || bp < 0) {
    throw new Error('Cashback basis points must be a non-negative integer.');
  }
  if (bp === 0) return '0';
  if (bp % 100 === 0) return String(bp / 100);
  return String(Number((bp / 100).toFixed(2)));
}

/** Chip / list label, e.g. "1.75%". */
export function formatPercentLabel(bp: number): string {
  return `${formatBpAsPercent(bp)}%`;
}

/**
 * Cashback amount in minor units: amount × (percentBp / 10_000).
 * Rounded to nearest minor unit. Display-only — not stored as authority.
 * Sign follows the transaction amount (no type flip).
 */
export function cashbackAmountMinor(
  amountMinor: number,
  percentBp: number,
): number {
  assertIntegerMinor(amountMinor);
  if (!Number.isInteger(percentBp) || percentBp < 0) {
    throw new Error('Cashback basis points must be a non-negative integer.');
  }
  if (percentBp > CASHBACK_PERCENT_BP_MAX) {
    throw new Error('Cashback % out of range.');
  }
  if (amountMinor === 0 || percentBp === 0) return 0;
  return Math.round((amountMinor * percentBp) / 10_000);
}

/**
 * Signed cashback for display / reports.
 * Expense: amount × %; income: flips so positive income shows negative cashback.
 * Transfer: 0.
 *
 * `amountMinor` is the **form** amount (expense spend is +). Ledger cards pass
 * cash-flow signed amounts — use {@link ledgerSignedCashbackMinor}.
 */
export function signedCashbackAmountMinor(
  amountMinor: number,
  percentBp: number,
  type: CashbackTxnType,
): number {
  if (type === 'transfer') return 0;
  const base = cashbackAmountMinor(amountMinor, percentBp);
  return type === 'income' ? -base : base;
}

/**
 * Caption for form / detail (`amountMinor` is the form column).
 * `null` percent or transfer = no caption (do not show No CB). `0` % still
 * returns 0 so the line is +₹0.00, matching ledger cards.
 */
export function formSignedCashbackMinor(
  formAmountMinor: number,
  percentBp: number | null | undefined,
  type: CashbackTxnType,
): number | null {
  if (percentBp == null || type === 'transfer') return null;
  return signedCashbackAmountMinor(formAmountMinor, percentBp, type);
}

/**
 * Signed cashback for ledger cards (`amountMinor` is cash-flow signed:
 * expense spend is −). Same hide rules as {@link formSignedCashbackMinor}.
 */
export function ledgerSignedCashbackMinor(
  cashFlowAmountMinor: number,
  percentBp: number | null | undefined,
  type: CashbackTxnType,
): number | null {
  const formAmountMinor =
    type === 'expense' ? -cashFlowAmountMinor : cashFlowAmountMinor;
  return formSignedCashbackMinor(formAmountMinor, percentBp, type);
}

/**
 * Always includes an explicit + or − (e.g. "+₹50.00", "-₹50.00").
 */
export function formatSignedCashback(
  minor: number,
  currencySymbol: string,
  amountFormat: AmountDisplayFormat = DEFAULT_AMOUNT_DISPLAY_FORMAT,
): { text: string; minor: number; positive: boolean } {
  assertIntegerMinor(minor);
  const symbol = currencySymbol || '₹';
  const abs = formatMinorAmount(Math.abs(minor), amountFormat);
  const positive = minor >= 0;
  const sign = positive ? '+' : '-';
  return {
    text: `${sign}${symbol}${abs}`,
    minor,
    positive,
  };
}
