/**
 * Pure money display helpers (PRD §28.2).
 * No React / theme imports — colour roles are computed in ui/presentation.
 */

import {
  DEFAULT_AMOUNT_DISPLAY_FORMAT,
  formatMinorAmount,
  type AmountDisplayFormat,
} from './amountFormat';
import { assertIntegerMinor } from './minorUnits';

export type FormattedMoney = {
  /** e.g. "₹12,34,567.89" or "-₹50.00" (symbol from profile) */
  text: string;
  minor: number;
};

/**
 * Format integer minor units with currency symbol per amount display settings.
 * Never appends “owed” or other product labels.
 */
export function formatMoneyMinor(
  minor: number,
  currencySymbol: string,
  amountFormat: AmountDisplayFormat = DEFAULT_AMOUNT_DISPLAY_FORMAT,
): FormattedMoney {
  assertIntegerMinor(minor);
  const symbol = currencySymbol || '₹';
  const absoluteDisplay = formatMinorAmount(Math.abs(minor), amountFormat);

  if (minor < 0) {
    return {
      text: `-${symbol}${absoluteDisplay}`,
      minor,
    };
  }

  return {
    text: `${symbol}${absoluteDisplay}`,
    minor,
  };
}

/**
 * Running-balance caption for list cards + transaction detail account fields.
 * Parentheses match account ledger UI: "(₹1,234.00)".
 */
export function formatRunningBalanceCaption(
  balanceAfterMinor: number,
  currencySymbol: string,
  amountFormat: AmountDisplayFormat = DEFAULT_AMOUNT_DISPLAY_FORMAT,
): string {
  return `(${formatMoneyMinor(balanceAfterMinor, currencySymbol, amountFormat).text})`;
}

/**
 * Full amount for dense cells (calendar days, tight columns): same grouping as
 * settings, but drops trailing `.00` so "1,000" stays readable.
 * Non-zero paise keep two decimals ("1,000.50").
 * **No k / L / Cr** — calendar and ledger must never round magnitudes.
 */
export function formatMinorAmountDense(
  minor: number,
  amountFormat: AmountDisplayFormat = DEFAULT_AMOUNT_DISPLAY_FORMAT,
): string {
  assertIntegerMinor(minor);
  const full = formatMinorAmount(Math.abs(minor), amountFormat);
  return full.endsWith('.00') ? full.slice(0, -3) : full;
}

/**
 * Exact digits, no grouping commas, drop trailing `.00`.
 * Portrait cash-flow calendar cells only — landscape uses
 * {@link formatMinorAmountDense} with the user's settings format.
 */
export function formatMinorAmountPlainDense(minor: number): string {
  return formatMinorAmountDense(minor, 'integer');
}

/**
 * Compact absolute amount **without** currency symbol (k / L / Cr).
 * Charts / sparklines only — never calendar or ledger totals.
 */
function formatCompactMinorAmountBody(minor: number): string {
  assertIntegerMinor(minor);
  const major = Math.abs(minor) / 100;
  if (major >= 1_00_00_000) {
    return `${(major / 1_00_00_000).toFixed(1).replace(/\.0$/, '')}Cr`;
  }
  if (major >= 1_00_000) {
    return `${(major / 1_00_000).toFixed(1).replace(/\.0$/, '')}L`;
  }
  if (major >= 10_000) {
    return `${(major / 1000).toFixed(0)}k`;
  }
  if (major >= 1000) {
    return `${(major / 1000).toFixed(1).replace(/\.0$/, '')}k`;
  }
  if (major >= 100) {
    return `${Math.round(major)}`;
  }
  if (major === 0) {
    return '0';
  }
  // Sub-₹100: two decimals without grouping (e.g. "42.50")
  const full = formatMinorAmount(Math.abs(minor), 'integer');
  return full.endsWith('.00') ? full.slice(0, -3) : full;
}

/**
 * Compact absolute amount for dense charts / sparklines only.
 * Calendar and ledger always use full `formatMoneyMinor` / `formatMinorAmountDense`.
 * Indian-style L/Cr abbreviations; includes currency symbol.
 */
export function formatCompactMoneyMinor(
  minor: number,
  currencySymbol: string,
): string {
  const symbol = currencySymbol || '₹';
  return `${symbol}${formatCompactMinorAmountBody(minor)}`;
}

/**
 * Ledger line amounts — always explicit + or − (transfer in/out, income, expense).
 * Zero uses neutral formatting without a sign.
 */
export function formatSignedMoneyMinor(
  minor: number,
  currencySymbol: string,
  amountFormat: AmountDisplayFormat = DEFAULT_AMOUNT_DISPLAY_FORMAT,
): FormattedMoney {
  assertIntegerMinor(minor);
  if (minor === 0) {
    return formatMoneyMinor(0, currencySymbol, amountFormat);
  }
  const symbol = currencySymbol || '₹';
  const absoluteDisplay = formatMinorAmount(Math.abs(minor), amountFormat);
  const sign = minor > 0 ? '+' : '-';
  return {
    text: `${sign}${symbol}${absoluteDisplay}`,
    minor,
  };
}
