/**
 * Pure money display helpers (PRD §28.2).
 * No React / theme imports — color role is data for the UI layer.
 */

import {
  DEFAULT_AMOUNT_DISPLAY_FORMAT,
  formatMinorAmount,
  type AmountDisplayFormat,
} from './amountFormat';
import { assertIntegerMinor } from './minorUnits';

export type MoneyColorRole = 'positive' | 'negative' | 'zero';

export type FormattedMoney = {
  /** e.g. "₹12,34,567.89" or "-₹50.00" (symbol from profile) */
  text: string;
  colorRole: MoneyColorRole;
  minor: number;
};

/**
 * Format integer minor units with currency symbol per amount display settings.
 * Sign coloring: + green, − soft red, 0 neutral (UI maps roles to tokens).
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
  const colorRole: MoneyColorRole =
    minor > 0 ? 'positive' : minor < 0 ? 'negative' : 'zero';

  if (minor < 0) {
    return {
      text: `-${symbol}${absoluteDisplay}`,
      colorRole,
      minor,
    };
  }

  return {
    text: `${symbol}${absoluteDisplay}`,
    colorRole,
    minor,
  };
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
  const colorRole: MoneyColorRole = minor > 0 ? 'positive' : 'negative';
  const sign = minor > 0 ? '+' : '-';
  return {
    text: `${sign}${symbol}${absoluteDisplay}`,
    colorRole,
    minor,
  };
}
