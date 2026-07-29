import type { AccountTypeRow } from '@/storage/local/accountTypes';

import { buildAccountInput } from '../AccountForm';

const TYPES: AccountTypeRow[] = [
  {
    userId: 'u',
    name: 'Bank',
    isSystem: true,
    isCreditCard: false,
    sortOrder: 0,
    createdAt: 't',
    updatedAt: 't',
  },
  {
    userId: 'u',
    name: 'Cash',
    isSystem: true,
    isCreditCard: false,
    sortOrder: 1,
    createdAt: 't',
    updatedAt: 't',
  },
  {
    userId: 'u',
    name: 'Credit card',
    isSystem: true,
    isCreditCard: true,
    sortOrder: 3,
    createdAt: 't',
    updatedAt: 't',
  },
];

describe('buildAccountInput', () => {
  it('converts grouped opening balance to minor units and keeps ISO date', () => {
    const input = buildAccountInput(
      {
        name: 'SBI',
        type: 'Bank',
        openingBalance: '10.50',
        openingAsOfDate: '2026-07-01',
        creditLimit: '',
        billingCycleDay: '',
        paymentDueDay: '',
        icon: null,
      },
      TYPES,
      'DD-MM-YYYY',
      'western',
    );
    expect(input.openingBalanceMinor).toBe(1050);
    expect(input.openingAsOfDate).toBe('2026-07-01');
    expect(input.type).toBe('Bank');
  });

  it('parses Indian grouped amounts', () => {
    const input = buildAccountInput(
      {
        name: 'Cash',
        type: 'Cash',
        openingBalance: '1,23,456.78',
        openingAsOfDate: '2026-01-05',
        creditLimit: '',
        billingCycleDay: '',
        paymentDueDay: '',
        icon: null,
      },
      TYPES,
      'DD-MM-YYYY',
      'indian',
    );
    expect(input.openingBalanceMinor).toBe(12345678);
    expect(input.openingAsOfDate).toBe('2026-01-05');
  });

  it('keeps 5 Jan 2026 as 2026-01-05 (never May 1)', () => {
    const input = buildAccountInput(
      {
        name: 'Cash',
        type: 'Cash',
        openingBalance: '100',
        openingAsOfDate: '2026-01-05',
        creditLimit: '',
        billingCycleDay: '',
        paymentDueDay: '',
        icon: null,
      },
      TYPES,
    );
    expect(input.openingAsOfDate).toBe('2026-01-05');
    expect(input.openingAsOfDate).not.toBe('2026-05-01');
  });

  it('rejects non-ISO dates from the form state', () => {
    expect(() =>
      buildAccountInput(
        {
          name: 'Cash',
          type: 'Cash',
          openingBalance: '1.00',
          openingAsOfDate: '05-01-2026',
          creditLimit: '',
          billingCycleDay: '',
          paymentDueDay: '',
          icon: null,
        },
        TYPES,
      ),
    ).toThrow(/YYYY-MM-DD/);
  });

  it('keeps card outstanding positive when type is card-kind', () => {
    const input = buildAccountInput(
      {
        name: 'Card',
        type: 'Credit card',
        openingBalance: '12,000',
        openingAsOfDate: '2026-07-01',
        creditLimit: '50,000.00',
        billingCycleDay: '15',
        paymentDueDay: '20', // grace days after statement
        icon: '💳',
      },
      TYPES,
      'YYYY-MM-DD',
      'western',
    );
    expect(input.openingBalanceMinor).toBe(1200000);
    expect(input.creditLimitMinor).toBe(5000000);
    expect(input.billingCycleDay).toBe(15);
    expect(input.paymentDueDay).toBe(20);
    expect(input.openingAsOfDate).toBe('2026-07-01');
    expect(input.icon).toBe('💳');
  });

  it('requires name, opening balance, and as-of date', () => {
    expect(() =>
      buildAccountInput(
        {
          name: '  ',
          type: 'Cash',
          openingBalance: '1.00',
          openingAsOfDate: '2026-07-01',
          creditLimit: '',
          billingCycleDay: '',
          paymentDueDay: '',
          icon: null,
        },
        TYPES,
      ),
    ).toThrow(/name/i);

    expect(() =>
      buildAccountInput(
        {
          name: 'Cash',
          type: 'Cash',
          openingBalance: '',
          openingAsOfDate: '2026-07-01',
          creditLimit: '',
          billingCycleDay: '',
          paymentDueDay: '',
          icon: null,
        },
        TYPES,
      ),
    ).toThrow(/opening balance/i);

    expect(() =>
      buildAccountInput(
        {
          name: 'Cash',
          type: 'Cash',
          openingBalance: '1.00',
          openingAsOfDate: '',
          creditLimit: '',
          billingCycleDay: '',
          paymentDueDay: '',
          icon: null,
        },
        TYPES,
      ),
    ).toThrow(/as-of/i);
  });
});
