import { buildTransactionInput, parseCashbackPercentToBp } from '../buildTransactionInput';

describe('parseCashbackPercentToBp', () => {
  it('converts percent to basis points', () => {
    expect(parseCashbackPercentToBp('5')).toBe(500);
    expect(parseCashbackPercentToBp('5.5')).toBe(550);
    expect(parseCashbackPercentToBp('')).toBe(0);
  });
});

describe('buildTransactionInput', () => {
  const subs = [{ id: 'sub-1', categoryId: 'cat-exp' }];

  const baseValues = {
    linkedTransactionId: null as string | null,
    linkedTransactionLabel: null as string | null,
    isReconciled: false,
  };

  it('builds expense with one amount role', () => {
    const input = buildTransactionInput(
      {
        type: 'expense',
        accountId: 'a1',
        transferToAccountId: null,
        categoryId: 'cat-exp',
        subcategoryId: 'sub-1',
        amount: '12.50',
        transactionDate: '2026-01-10',
        transactionTime: '09:30',
        paymentModeId: null,
        payeeId: null,
        tagIds: ['t1'],
        remarks: 'lunch',
        cashbackPercent: '',
        ...baseValues,
      },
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

  it('clears mismatched subcategory', () => {
    const input = buildTransactionInput(
      {
        type: 'expense',
        accountId: 'a1',
        transferToAccountId: null,
        categoryId: 'cat-other',
        subcategoryId: 'sub-1',
        amount: '10',
        transactionDate: '2026-01-10',
        transactionTime: null,
        paymentModeId: null,
        payeeId: null,
        tagIds: [],
        remarks: '',
        cashbackPercent: '',
        ...baseValues,
      },
      subs,
    );
    expect(input.subcategoryId).toBeNull();
    expect(input.transactionTime).toBeNull();
  });

  it('rejects transfer same account', () => {
    expect(() =>
      buildTransactionInput({
        type: 'transfer',
        accountId: 'a1',
        transferToAccountId: 'a1',
        categoryId: null,
        subcategoryId: null,
        amount: '100',
        transactionDate: '2026-01-10',
        transactionTime: null,
        paymentModeId: null,
        payeeId: null,
        tagIds: [],
        remarks: '',
        cashbackPercent: '',
        ...baseValues,
      }),
    ).toThrow(/different/i);
  });

  it('allows negative expense refund amount', () => {
    const input = buildTransactionInput({
      type: 'expense',
      accountId: 'a1',
      transferToAccountId: null,
      categoryId: 'cat-exp',
      subcategoryId: null,
      amount: '-50',
      transactionDate: '2026-01-10',
      transactionTime: '14:00',
      paymentModeId: null,
      payeeId: null,
      tagIds: [],
      remarks: '',
      cashbackPercent: '',
      ...baseValues,
    });
    expect(input.expenseAmountMinor).toBe(-5000);
    expect(input.transactionTime).toBe('14:00');
  });

  it('normalizes loose time entry', () => {
    const input = buildTransactionInput({
      type: 'expense',
      accountId: 'a1',
      transferToAccountId: null,
      categoryId: 'cat-exp',
      subcategoryId: null,
      amount: '1',
      transactionDate: '2026-01-10',
      transactionTime: '9:5',
      paymentModeId: null,
      payeeId: null,
      tagIds: [],
      remarks: '',
      cashbackPercent: '',
      ...baseValues,
    });
    expect(input.transactionTime).toBe('09:05');
  });
});
