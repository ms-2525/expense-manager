import { describe, expect, it } from '@jest/globals';

import {
  ACCOUNT_BALANCE_DETAIL_NOT_SET,
  accountBalanceDetailRows,
  type AccountBalanceDetailRowKey,
} from '../accountBalanceDetail';

const cardBase = {
  isCreditCard: true,
  creditLimitMinor: 5_000_000,
  headerBalanceMinor: -1_200_000,
  billingCycleDay: 15,
  paymentDueDay: 20,
  currencySymbol: '₹',
  amountDisplayFormat: 'western' as const,
  dateDisplayFormat: 'DD-MM-YYYY' as const,
  referenceIso: '2026-03-10',
};

function keys(rows: { key: AccountBalanceDetailRowKey }[] | null): string[] {
  return rows?.map((row) => row.key) ?? [];
}

describe('accountBalanceDetailRows', () => {
  it('credit card shows balance, remaining, limit, statement day, and grace', () => {
    const rows = accountBalanceDetailRows(cardBase);
    expect(keys(rows)).toEqual([
      'currentBalance',
      'remaining',
      'creditLimit',
      'billingCycleDay',
      'paymentGrace',
    ]);
    expect(rows?.map((row) => row.label)).toEqual([
      'Current balance',
      'Remaining limit',
      'Credit limit',
      'Billing cycle day',
      'Payment grace period',
    ]);
    expect(rows?.[0]).toMatchObject({
      value: '-₹12,000.00',
      colorMinor: -1_200_000,
      muted: false,
    });
    expect(rows?.[1]).toMatchObject({
      value: '₹38,000.00',
      colorMinor: 3_800_000,
      shortfallText: null,
    });
    expect(rows?.[2]).toMatchObject({
      value: '₹50,000.00',
      colorMinor: null,
    });
    expect(rows?.[3]).toMatchObject({
      value: '15',
      muted: false,
      hint: 'Statement period: 16 of previous month to 15 of current month (e.g. 16-02-2026 to 15-03-2026)',
    });
    expect(rows?.[4]?.value).toBe('20');
    expect(rows?.[4]?.hint).toContain('Due 20 days after statement');
    expect(rows?.[4]?.hint).toContain('15-03-2026');
    expect(rows?.[4]?.hint).toContain('04-04-2026');
  });

  it('card over the limit keeps a negative remaining amount', () => {
    const rows = accountBalanceDetailRows({
      ...cardBase,
      creditLimitMinor: 500_000,
      headerBalanceMinor: -1_200_000,
    });
    expect(rows?.[1]).toMatchObject({
      value: '-₹7,000.00',
      colorMinor: -700_000,
    });
  });

  it('follows the Indian amount format from Settings', () => {
    const rows = accountBalanceDetailRows({
      ...cardBase,
      amountDisplayFormat: 'indian',
      creditLimitMinor: 10_000_000,
      headerBalanceMinor: 0,
    });
    expect(rows?.[2]?.value).toBe('₹1,00,000.00');
  });

  it('card with a zero limit still shows that limit', () => {
    const rows = accountBalanceDetailRows({
      ...cardBase,
      creditLimitMinor: 0,
      headerBalanceMinor: 0,
      billingCycleDay: null,
      paymentDueDay: null,
    });
    expect(rows?.[0]?.value).toBe('₹0.00');
    expect(rows?.[1]?.value).toBe('₹0.00');
    expect(rows?.[2]?.value).toBe('₹0.00');
  });

  it('blank statement day and grace say Not set and drop the sentences', () => {
    const rows = accountBalanceDetailRows({
      ...cardBase,
      billingCycleDay: null,
      paymentDueDay: null,
    });
    expect(rows?.[3]).toMatchObject({
      value: ACCOUNT_BALANCE_DETAIL_NOT_SET,
      muted: true,
      hint: null,
    });
    expect(rows?.[4]).toMatchObject({
      value: ACCOUNT_BALANCE_DETAIL_NOT_SET,
      muted: true,
      hint: null,
    });
  });

  it.each([
    [0],
    [32],
    [15.5],
  ])('invalid billing cycle day %s is Not set', (billingCycleDay) => {
    const rows = accountBalanceDetailRows({
      ...cardBase,
      billingCycleDay,
    });
    expect(rows?.[3]).toMatchObject({
      value: ACCOUNT_BALANCE_DETAIL_NOT_SET,
      hint: null,
    });
    expect(rows?.[4]?.hint).toBeNull();
  });

  it.each([0, 46, 20.5])(
    'invalid grace %s is Not set',
    (paymentDueDay) => {
      const rows = accountBalanceDetailRows({
        ...cardBase,
        paymentDueDay,
      });
      expect(rows?.[4]).toMatchObject({
        value: ACCOUNT_BALANCE_DETAIL_NOT_SET,
        hint: null,
      });
      expect(rows?.[3]?.value).toBe('15');
    },
  );

  it('grace without a statement day shows the days and no due sentence', () => {
    const rows = accountBalanceDetailRows({
      ...cardBase,
      billingCycleDay: null,
      paymentDueDay: 18,
    });
    expect(rows?.[4]).toMatchObject({ value: '18', muted: false, hint: null });
  });

  it.each([1, 45])('grace boundary %s is shown', (paymentDueDay) => {
    const rows = accountBalanceDetailRows({
      ...cardBase,
      paymentDueDay,
    });
    expect(rows?.[4]?.value).toBe(String(paymentDueDay));
    expect(rows?.[4]?.hint).toContain(`Due ${paymentDueDay} days after statement`);
  });

  it('cycle day 31 uses the clamped April example', () => {
    const rows = accountBalanceDetailRows({
      ...cardBase,
      billingCycleDay: 31,
      referenceIso: '2026-04-01',
    });
    expect(rows?.[3]?.hint).toContain('1 of current month to 31 of current month');
    expect(rows?.[3]?.hint).toContain('(e.g. 01-04-2026 to 30-04-2026)');
  });

  it('a card does not show minimum balance', () => {
    const rows = accountBalanceDetailRows({
      ...cardBase,
      minimumBalanceMinor: 250_000,
    });
    expect(keys(rows)).not.toContain('minimumBalance');
  });

  it('a card without a limit has no popup rows', () => {
    expect(
      accountBalanceDetailRows({
        ...cardBase,
        creditLimitMinor: null,
      }),
    ).toBeNull();
  });

  it('a bank account shows balance, remaining, and minimum only', () => {
    const rows = accountBalanceDetailRows({
      isCreditCard: false,
      minimumBalanceMinor: 250_000,
      headerBalanceMinor: 500_000,
      creditLimitMinor: 5_000_000,
      billingCycleDay: 15,
      paymentDueDay: 20,
      currencySymbol: '₹',
      amountDisplayFormat: 'western',
    });
    expect(keys(rows)).toEqual([
      'currentBalance',
      'remaining',
      'minimumBalance',
    ]);
    expect(rows?.[0]?.value).toBe('+₹5,000.00');
    expect(rows?.[1]).toMatchObject({
      value: '₹2,500.00',
      shortfallText: null,
    });
    expect(rows?.[2]).toMatchObject({
      label: 'Minimum balance',
      value: '₹2,500.00',
    });
  });

  it('a bank below the floor shows the shortfall on remaining', () => {
    const rows = accountBalanceDetailRows({
      isCreditCard: false,
      minimumBalanceMinor: 250_000,
      headerBalanceMinor: 100_000,
      currencySymbol: '₹',
      amountDisplayFormat: 'western',
    });
    expect(rows?.[1]).toMatchObject({
      value: '₹0.00',
      colorMinor: 0,
      shortfallText: '₹1,500.00',
    });
  });

  it('a bank exactly on the floor has no shortfall', () => {
    const rows = accountBalanceDetailRows({
      isCreditCard: false,
      minimumBalanceMinor: 250_000,
      headerBalanceMinor: 250_000,
      currencySymbol: '₹',
      amountDisplayFormat: 'western',
    });
    expect(rows?.[1]).toMatchObject({
      value: '₹0.00',
      shortfallText: null,
    });
  });

  it('a zero minimum still shows', () => {
    const rows = accountBalanceDetailRows({
      isCreditCard: false,
      minimumBalanceMinor: 0,
      headerBalanceMinor: 0,
      currencySymbol: '₹',
      amountDisplayFormat: 'western',
    });
    expect(rows?.[2]?.value).toBe('₹0.00');
  });

  it('a bank without a minimum has no popup rows', () => {
    expect(
      accountBalanceDetailRows({
        isCreditCard: false,
        minimumBalanceMinor: null,
        headerBalanceMinor: 500_000,
        currencySymbol: '₹',
        amountDisplayFormat: 'western',
      }),
    ).toBeNull();
  });

  it('missing balance has no popup rows', () => {
    expect(
      accountBalanceDetailRows({
        ...cardBase,
        headerBalanceMinor: null,
      }),
    ).toBeNull();
    expect(
      accountBalanceDetailRows({
        isCreditCard: false,
        minimumBalanceMinor: 250_000,
        headerBalanceMinor: null,
      }),
    ).toBeNull();
  });
});
