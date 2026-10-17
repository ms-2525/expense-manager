import type { AccountTypeRow } from '@/storage/local/accountTypes';

import {
  buildAccountInput,
  cardOpeningStorageSign,
} from '../buildAccountInput';

const TYPES: AccountTypeRow[] = [
  {
    userId: 'u',
    name: 'Bank',
    isSystem: true,
    isCreditCard: false,
    sortOrder: 0,
  },
  {
    userId: 'u',
    name: 'Cash',
    isSystem: true,
    isCreditCard: false,
    sortOrder: 1,
  },
  {
    userId: 'u',
    name: 'Credit card',
    isSystem: true,
    isCreditCard: true,
    sortOrder: 3,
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
          minimumBalance: '',
        icon: null,
        isArchived: false,
      },
      TYPES,
      'DD-MM-YYYY',
      'western',
    );
    expect(input.openingBalanceMinor).toBe(1050);
    expect(input.openingAsOfDate).toBe('2026-07-01');
    expect(input.type).toBe('Bank');
    expect(input.isArchived).toBe(false);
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
          minimumBalance: '',
        icon: null,
        isArchived: false,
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
          minimumBalance: '',
        icon: null,
        isArchived: false,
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
          minimumBalance: '',
          icon: null,
        isArchived: false,
        },
        TYPES,
      ),
    ).toThrow(/YYYY-MM-DD/);
  });

  it('stores card outstanding as cash-flow debt (negative)', () => {
    const input = buildAccountInput(
      {
        name: 'Card',
        type: 'Credit card',
        openingBalance: '12,000', // form: positive debt
        openingAsOfDate: '2026-07-01',
        creditLimit: '50,000.00',
        billingCycleDay: '15',
        paymentDueDay: '20', // grace days after statement
          minimumBalance: '',
        icon: '💳',
        isArchived: false,
      },
      TYPES,
      'YYYY-MM-DD',
      'western',
    );
    // Same path as bank deltas: debt is negative balance.
    expect(input.openingBalanceMinor).toBe(-1_200_000);
    expect(cardOpeningStorageSign(true, input.openingBalanceMinor)).toBe(
      1_200_000,
    );
    expect(cardOpeningStorageSign(false, 1050)).toBe(1050);
    expect(input.creditLimitMinor).toBe(5000000);
    expect(input.billingCycleDay).toBe(15);
    expect(input.paymentDueDay).toBe(20);
    expect(input.openingAsOfDate).toBe('2026-07-01');
    expect(input.icon).toBe('💳');
  });

  it('parses minimum balance on non-card accounts', () => {
    const input = buildAccountInput(
      {
        name: 'SBI',
        type: 'Bank',
        openingBalance: '5,000',
        openingAsOfDate: '2026-07-01',
        creditLimit: '',
        billingCycleDay: '',
        paymentDueDay: '',
        minimumBalance: '2,500',
        icon: null,
        isArchived: false,
      },
      TYPES,
      'DD-MM-YYYY',
      'western',
    );
    expect(input.minimumBalanceMinor).toBe(250000);
    expect(input.creditLimitMinor).toBeNull();
  });

  it('rejects negative minimum balance', () => {
    expect(() =>
      buildAccountInput(
        {
          name: 'SBI',
          type: 'Bank',
          openingBalance: '5,000',
          openingAsOfDate: '2026-07-01',
          creditLimit: '',
          billingCycleDay: '',
          paymentDueDay: '',
          minimumBalance: '-100',
          icon: null,
          isArchived: false,
        },
        TYPES,
        'DD-MM-YYYY',
        'western',
      ),
    ).toThrow(/minimum balance/i);
  });

  it('drops minimum balance on credit cards (storage rejects it)', () => {
    const input = buildAccountInput(
      {
        name: 'Card',
        type: 'Credit card',
        openingBalance: '12,000',
        openingAsOfDate: '2026-07-01',
        creditLimit: '50,000.00',
        billingCycleDay: '15',
        paymentDueDay: '20',
        minimumBalance: '2,500',
        icon: '💳',
        isArchived: false,
      },
      TYPES,
      'YYYY-MM-DD',
      'western',
    );
    // Same convention as credit limit on non-cards: the form parses only
    // for the owning type; storage normalizeInput throws on cross-type.
    expect(input.minimumBalanceMinor).toBeNull();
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
          minimumBalance: '',
          icon: null,
          isArchived: false,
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
          minimumBalance: '',
          icon: null,
        isArchived: false,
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
          minimumBalance: '',
          icon: null,
        isArchived: false,
        },
        TYPES,
      ),
    ).toThrow(/as-of/i);
  });
});
