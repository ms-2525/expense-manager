import * as fs from 'node:fs';
import * as path from 'node:path';

import {
  buildTransactionInput,
  payeeLabelForType,
  type TransactionFormValues,
} from '../buildTransactionInput';

describe('parseCashbackPercentToBp', () => {
  it('is removed — cashback parse lives on parsePercentToBp in domain/money', () => {
    const src = fs.readFileSync(
      path.join(__dirname, '../buildTransactionInput.ts'),
      'utf8',
    );
    expect(src).not.toContain('parseCashbackPercentToBp');
  });
});

describe('payeeLabelForType', () => {
  it('labels payee fields by transaction type', () => {
    expect(payeeLabelForType('expense')).toMatch(/Payee/i);
    expect(payeeLabelForType('income')).toMatch(/Payer/i);
    expect(payeeLabelForType('transfer')).toMatch(/Payee/i);
  });
});

describe('buildTransactionInput', () => {
  const subs = [{ id: 'sub-1', categoryId: 'cat-exp' }];

  const baseValues = {
    linkedTransactionId: null as string | null,
    linkedTransactionLabel: null as string | null,
    isReconciled: false,
  };

  function expense(
    over: Partial<TransactionFormValues> = {},
  ): TransactionFormValues {
    return {
      type: 'expense',
      accountId: 'a1',
      transferToAccountId: null,
      categoryId: 'cat-exp',
      subcategoryId: null,
      amount: '10',
      transactionDate: '2026-01-10',
      transactionTime: null,
      paymentModeId: null,
      payeeId: null,
      tagIds: [],
      remarks: '',
      cashbackPercent: '',
      ...baseValues,
      ...over,
    };
  }

  it('builds expense with one amount role', () => {
    const input = buildTransactionInput(
      expense({
        subcategoryId: 'sub-1',
        amount: '12.50',
        transactionTime: '09:30',
        tagIds: ['t1'],
        remarks: 'lunch',
      }),
      subs,
      'DD-MM-YYYY',
      'western',
    );
    expect(input.type).toBe('expense');
    expect(input.expenseAmountMinor).toBe(1250);
    expect(input.incomeAmountMinor).toBe(0);
    expect(input.transferAmountMinor).toBe(0);
    expect(input.outflowAccountId).toBe('a1');
    expect(input.subcategoryId).toBe('sub-1');
    expect(input.transactionTime).toBe('09:30');
  });

  it('builds income with inflow account', () => {
    const input = buildTransactionInput(
      expense({
        type: 'income',
        categoryId: 'cat-inc',
        amount: '1000',
      }),
    );
    expect(input.type).toBe('income');
    expect(input.incomeAmountMinor).toBe(100000);
    expect(input.inflowAccountId).toBe('a1');
    expect(input.outflowAccountId).toBeNull();
  });

  it('builds transfer and nulls category/sub', () => {
    const input = buildTransactionInput(
      expense({
        type: 'transfer',
        transferToAccountId: 'a2',
        categoryId: 'cat-exp',
        subcategoryId: 'sub-1',
        amount: '25',
      }),
      subs,
    );
    expect(input.transferAmountMinor).toBe(2500);
    expect(input.outflowAccountId).toBe('a1');
    expect(input.inflowAccountId).toBe('a2');
    expect(input.categoryId).toBeNull();
    expect(input.subcategoryId).toBeNull();
  });

  it('clears mismatched subcategory', () => {
    const input = buildTransactionInput(
      expense({ categoryId: 'cat-other', subcategoryId: 'sub-1', amount: '10' }),
      subs,
    );
    expect(input.subcategoryId).toBeNull();
    expect(input.transactionTime).toBeNull();
  });

  it('rejects transfer same account', () => {
    expect(() =>
      buildTransactionInput(
        expense({
          type: 'transfer',
          transferToAccountId: 'a1',
          categoryId: null,
          amount: '100',
        }),
      ),
    ).toThrow(/different/i);
  });

  it('rejects transfer missing To and non-positive amount', () => {
    expect(() =>
      buildTransactionInput(
        expense({
          type: 'transfer',
          transferToAccountId: null,
          categoryId: null,
          amount: '10',
        }),
      ),
    ).toThrow(/both From and To/i);
    expect(() =>
      buildTransactionInput(
        expense({
          type: 'transfer',
          transferToAccountId: 'a2',
          categoryId: null,
          amount: '0',
        }),
      ),
    ).toThrow(/greater than zero/i);
  });

  it('rejects missing account/category for expense and income', () => {
    expect(() => buildTransactionInput(expense({ accountId: null }))).toThrow(
      /Account is required/i,
    );
    expect(() => buildTransactionInput(expense({ categoryId: null }))).toThrow(
      /Category is required/i,
    );
    expect(() =>
      buildTransactionInput(
        expense({ type: 'income', accountId: null, categoryId: 'c' }),
      ),
    ).toThrow(/Account is required/i);
  });

  it('rejects empty amount and invalid date', () => {
    expect(() => buildTransactionInput(expense({ amount: '' }))).toThrow(
      /Amount is required/i,
    );
    expect(() =>
      buildTransactionInput(expense({ transactionDate: 'not-a-date' })),
    ).toThrow();
  });

  it('rejects typed +0 and -0 on expense and income', () => {
    expect(() => buildTransactionInput(expense({ amount: '0' }))).toThrow(
      /Expense amount is required/i,
    );
    expect(() => buildTransactionInput(expense({ amount: '0.00' }))).toThrow(
      /Expense amount is required/i,
    );
    expect(() => buildTransactionInput(expense({ amount: '-0' }))).toThrow(
      /Expense amount is required/i,
    );
    expect(() => buildTransactionInput(expense({ amount: '-0.00' }))).toThrow(
      /Expense amount is required/i,
    );
    expect(() =>
      buildTransactionInput(
        expense({ type: 'income', categoryId: 'c', amount: '0' }),
      ),
    ).toThrow(/Income amount is required/i);
    expect(() =>
      buildTransactionInput(
        expense({ type: 'income', categoryId: 'c', amount: '-0.00' }),
      ),
    ).toThrow(/Income amount is required/i);
  });

  it('allows negative expense refund amount', () => {
    const input = buildTransactionInput(
      expense({ amount: '-50', transactionTime: '14:00' }),
    );
    expect(input.expenseAmountMinor).toBe(-5000);
    expect(input.transactionTime).toBe('14:00');
  });

  it('normalizes loose time entry', () => {
    const input = buildTransactionInput(expense({ amount: '1', transactionTime: '9:5' }));
    expect(input.transactionTime).toBe('09:05');
  });

  it('maps cashback percent, tags, payee, mode, link, reconcile, remarks', () => {
    const input = buildTransactionInput(
      expense({
        cashbackPercent: '5.5',
        tagIds: ['t1', 't2'],
        payeeId: 'p1',
        paymentModeId: 'm1',
        linkedTransactionId: ' orig ',
        isReconciled: true,
        remarks: '  note  ',
      }),
    );
    expect(input.cashbackPercentBp).toBe(550);
    expect(buildTransactionInput(expense()).cashbackPercentBp).toBeNull();
    expect(buildTransactionInput(expense({ cashbackPercent: '0' })).cashbackPercentBp).toBe(0);
    expect(input.tagIds).toEqual(['t1', 't2']);
    expect(input.payeeId).toBe('p1');
    expect(input.paymentModeId).toBe('m1');
    expect(input.linkedTransactionId).toBe('orig');
    expect(input.isReconciled).toBe(true);
    expect(input.remarks).toBe('note');
  });

  it('trims empty remarks to null', () => {
    expect(buildTransactionInput(expense({ remarks: '   ' })).remarks).toBeNull();
  });
});
