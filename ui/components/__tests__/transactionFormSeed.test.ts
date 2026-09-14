import type { Transaction } from '@/storage/local';

import {
  amountFromTx,
  emptyValues,
  fromTransaction,
  primaryAccountId,
  seedFormValues,
} from '../transactionFormSeed';

function baseTx(over: Partial<Transaction> = {}): Transaction {
  return {
    id: 'tx-1',
    userId: 'u1',
    displayId: 'T-000001',
    transactionDate: '2026-03-15',
    transactionTime: '10:30',
    sortKey: 1,
    type: 'expense',
    incomeAmountMinor: 0,
    expenseAmountMinor: 1250,
    transferAmountMinor: 0,
    outflowAccountId: 'acct-out',
    inflowAccountId: null,
    categoryId: 'cat-1',
    subcategoryId: 'sub-1',
    paymentModeId: 'pm-1',
    payeeId: 'pay-1',
    remarks: 'coffee',
    cashbackPercentBp: 500,
    rewardPointValuePaise: 100,
    linkedTransactionId: null,
    isReconciled: true,
    status: 'manual',
    smsBody: null,
    recurringTemplateId: null,
    createdAt: 't',
    updatedAt: 't',
    tagIds: ['tag-a', 'tag-b'],
    ...over,
  };
}

describe('primaryAccountId / amountFromTx', () => {
  it('uses inflow for income and outflow for expense/transfer', () => {
    expect(
      primaryAccountId(
        baseTx({
          type: 'income',
          incomeAmountMinor: 100,
          expenseAmountMinor: 0,
          inflowAccountId: 'in',
          outflowAccountId: null,
        }),
      ),
    ).toBe('in');
    expect(primaryAccountId(baseTx({ type: 'expense' }))).toBe('acct-out');
    expect(
      primaryAccountId(
        baseTx({
          type: 'transfer',
          transferAmountMinor: 50,
          expenseAmountMinor: 0,
          inflowAccountId: 'in',
        }),
      ),
    ).toBe('acct-out');
  });

  it('formats amount from the active amount role', () => {
    expect(amountFromTx(baseTx(), 'western')).toBe('12.50');
    expect(
      amountFromTx(
        baseTx({
          type: 'income',
          incomeAmountMinor: 999,
          expenseAmountMinor: 0,
          inflowAccountId: 'in',
          outflowAccountId: null,
        }),
        'western',
      ),
    ).toBe('9.99');
    expect(
      amountFromTx(
        baseTx({
          type: 'transfer',
          transferAmountMinor: 10000,
          expenseAmountMinor: 0,
          inflowAccountId: 'in',
        }),
        'western',
      ),
    ).toBe('100.00');
  });
});

describe('fromTransaction', () => {
  it('maps edit expense fields including cashback and tags copy', () => {
    const values = fromTransaction(baseTx(), 'western');
    expect(values.type).toBe('expense');
    expect(values.accountId).toBe('acct-out');
    expect(values.transferToAccountId).toBeNull();
    expect(values.amount).toBe('12.50');
    expect(values.cashbackPercent).toBe('5');
    expect(values.tagIds).toEqual(['tag-a', 'tag-b']);
    expect(values.tagIds).not.toBe(baseTx().tagIds);
    expect(values.isReconciled).toBe(true);
    expect(values.remarks).toBe('coffee');
  });

  it('maps transfer legs and blank cashback when bp is 0', () => {
    const values = fromTransaction(
      baseTx({
        type: 'transfer',
        expenseAmountMinor: 0,
        transferAmountMinor: 5000,
        inflowAccountId: 'acct-in',
        categoryId: null,
        subcategoryId: null,
        cashbackPercentBp: null,
      }),
      'western',
    );
    expect(values.transferToAccountId).toBe('acct-in');
    expect(values.cashbackPercent).toBe('');
  });

  it('maps explicit 0% as 0, not blank', () => {
    const values = fromTransaction(
      baseTx({ cashbackPercentBp: 0 }),
      'western',
    );
    expect(values.cashbackPercent).toBe('0');
  });

  it('builds link label when linked original is provided', () => {
    const original = baseTx({
      id: 'orig',
      displayId: 'T-000009',
      expenseAmountMinor: 2000,
      remarks: 'orig note',
    });
    const child = baseTx({
      linkedTransactionId: 'orig',
      expenseAmountMinor: -500,
    });
    const values = fromTransaction(
      child,
      'western',
      original,
      'DD-MM-YYYY',
      '₹',
    );
    expect(values.linkedTransactionId).toBe('orig');
    expect(values.linkedTransactionLabel).toEqual(expect.any(String));
    expect(values.linkedTransactionLabel).toMatch(/T-000009/);
    expect(values.linkedTransactionLabel).toMatch(/-₹20\.00/);
  });
});

describe('emptyValues / seedFormValues', () => {
  it('emptyValues defaults to expense with optional default account', () => {
    const v = emptyValues('acct-default');
    expect(v.type).toBe('expense');
    expect(v.accountId).toBe('acct-default');
    expect(v.amount).toBe('');
    expect(v.transactionDate).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(v.transactionTime).toMatch(/^\d{2}:\d{2}$/);
    expect(v.isReconciled).toBe(false);
  });

  it('seed edit uses fromTransaction', () => {
    const v = seedFormValues(
      baseTx(),
      null,
      null,
      'western',
      'DD-MM-YYYY',
      '₹',
    );
    expect(v.amount).toBe('12.50');
    expect(v.categoryId).toBe('cat-1');
  });

  it('SMS missing amount blanks the amount field', () => {
    const v = seedFormValues(
      baseTx(),
      null,
      null,
      'western',
      'DD-MM-YYYY',
      '₹',
      true,
    );
    expect(v.amount).toBe('');
    expect(v.accountId).toBe('acct-out');
  });

  it('refund-link seed forces expense and links original', () => {
    const original = baseTx({
      id: 'orig',
      displayId: 'T-000040',
      outflowAccountId: 'acct-card',
    });
    const v = seedFormValues(
      null,
      'acct-fallback',
      original,
      'western',
      'DD-MM-YYYY',
      '₹',
    );
    expect(v.type).toBe('expense');
    expect(v.linkedTransactionId).toBe('orig');
    expect(v.accountId).toBe('acct-card');
    expect(v.linkedTransactionLabel).toMatch(/T-000040/);
  });

  it('refund-link seed falls back to defaultAccountId when original has no outflow', () => {
    const original = baseTx({
      id: 'orig',
      type: 'income',
      incomeAmountMinor: 100,
      expenseAmountMinor: 0,
      outflowAccountId: null,
      inflowAccountId: 'acct-in',
    });
    const v = seedFormValues(
      null,
      'acct-fallback',
      original,
      'western',
      'DD-MM-YYYY',
      '₹',
    );
    expect(v.accountId).toBe('acct-fallback');
  });
});
