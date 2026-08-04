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
 * Compact absolute amount for dense UI (calendar day cells).
 * Uses major units from integer minor; Indian-style L/Cr abbreviations.
 */
export function formatCompactMoneyMinor(
  minor: number,
  currencySymbol: string,
): string {
  assertIntegerMinor(minor);
  const symbol = currencySymbol || '₹';
  const major = Math.abs(minor) / 100;
  if (major >= 1_00_00_000) {
    return `${symbol}${(major / 1_00_00_000).toFixed(1).replace(/\.0$/, '')}Cr`;
  }
  if (major >= 1_00_000) {
    return `${symbol}${(major / 1_00_000).toFixed(1).replace(/\.0$/, '')}L`;
  }
  if (major >= 10_000) {
    return `${symbol}${(major / 1000).toFixed(0)}k`;
  }
  if (major >= 1000) {
    return `${symbol}${(major / 1000).toFixed(1).replace(/\.0$/, '')}k`;
  }
  if (major >= 100) {
    return `${symbol}${Math.round(major)}`;
  }
  if (major === 0) {
    return `${symbol}0`;
  }
  // Sub-₹100: keep two decimals without grouping noise
  return formatMoneyMinor(Math.abs(minor), symbol, 'integer').text;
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
