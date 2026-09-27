import { describe, expect, it } from '@jest/globals';

import { resolveAccountRemainingDisplay } from '../accountRemainingDisplay';

describe('resolveAccountRemainingDisplay', () => {
  it('credit card with limit formats unsigned available', () => {
    expect(
      resolveAccountRemainingDisplay({
        isCreditCard: true,
        creditLimitMinor: 5_000_000,
        headerBalanceMinor: -1_200_000,
        currencySymbol: '₹',
        amountDisplayFormat: 'western',
      }),
    ).toEqual({ text: '₹38,000.00', minor: 3_800_000, shortfallText: null });
  });

  it('non-card never shows the card line', () => {
    expect(
      resolveAccountRemainingDisplay({
        isCreditCard: false,
        creditLimitMinor: 5_000_000,
        headerBalanceMinor: -1_200_000,
        currencySymbol: '₹',
        amountDisplayFormat: 'western',
      }),
    ).toBeNull();
  });

  it('card without a limit shows nothing extra', () => {
    expect(
      resolveAccountRemainingDisplay({
        isCreditCard: true,
        creditLimitMinor: null,
        headerBalanceMinor: -1_200_000,
        currencySymbol: '₹',
        amountDisplayFormat: 'western',
      }),
    ).toBeNull();
  });

  it('bank above floor: 5,000 − 2,500 → ₹2,500, no shortfall', () => {
    expect(
      resolveAccountRemainingDisplay({
        isCreditCard: false,
        minimumBalanceMinor: 250_000,
        headerBalanceMinor: 500_000,
        currencySymbol: '₹',
        amountDisplayFormat: 'western',
      }),
    ).toEqual({ text: '₹2,500.00', minor: 250_000, shortfallText: null });
  });

  it('bank below floor: 1,000 vs 2,500 → ₹0 + ₹1,500 short', () => {
    expect(
      resolveAccountRemainingDisplay({
        isCreditCard: false,
        minimumBalanceMinor: 250_000,
        headerBalanceMinor: 100_000,
        currencySymbol: '₹',
        amountDisplayFormat: 'western',
      }),
    ).toEqual({
      text: '₹0.00',
      minor: 0,
      shortfallText: '₹1,500.00',
    });
  });

  it('bank without a floor shows nothing extra', () => {
    expect(
      resolveAccountRemainingDisplay({
        isCreditCard: false,
        minimumBalanceMinor: null,
        headerBalanceMinor: 500_000,
        currencySymbol: '₹',
        amountDisplayFormat: 'western',
      }),
    ).toBeNull();
  });

  it('missing header balance shows nothing extra', () => {
    expect(
      resolveAccountRemainingDisplay({
        isCreditCard: false,
        minimumBalanceMinor: 250_000,
        headerBalanceMinor: null,
        currencySymbol: '₹',
        amountDisplayFormat: 'western',
      }),
    ).toBeNull();
  });
});
