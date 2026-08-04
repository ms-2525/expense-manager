import { asTransactionCopySeed } from '../transactionCopy';

function sampleTx(
  overrides: Partial<{
    id: string;
    displayId: string;
    type: string;
    expenseAmountMinor: number;
    outflowAccountId: string | null;
    categoryId: string | null;
    subcategoryId: string | null;
    paymentModeId: string | null;
    payeeId: string | null;
    remarks: string | null;
    cashbackPercentBp: number;
    transactionDate: string;
    transactionTime: string | null;
    tagIds: string[];
    linkedTransactionId: string | null;
    isReconciled: boolean;
    smsBody: string | null;
  }> = {},
) {
  return {
    id: 'src-tx-1',
    displayId: 'T-0042',
    type: 'expense',
    expenseAmountMinor: 12_500,
    outflowAccountId: 'acc-out',
    categoryId: 'cat-1',
    subcategoryId: 'sub-1',
    paymentModeId: 'pm-1',
    payeeId: 'payee-1',
    remarks: 'Coffee',
    cashbackPercentBp: 500,
    transactionDate: '2026-07-15',
    transactionTime: '14:30',
    tagIds: ['tag-a', 'tag-b'],
    linkedTransactionId: 'parent-id' as string | null,
    isReconciled: true,
    smsBody: 'Full SMS text here' as string | null,
    ...overrides,
  };
}

describe('asTransactionCopySeed', () => {
  it('clears identity, link, reconcile, and SMS body', () => {
    const seed = asTransactionCopySeed(sampleTx());
    expect(seed.id).toBe('');
    expect(seed.displayId).toBe('');
    expect(seed.linkedTransactionId).toBeNull();
    expect(seed.isReconciled).toBe(false);
    expect(seed.smsBody).toBeNull();
  });

  it('keeps money, masters, date/time, and remarks', () => {
    const source = sampleTx();
    const seed = asTransactionCopySeed(source);
    expect(seed.type).toBe('expense');
    expect(seed.expenseAmountMinor).toBe(12_500);
    expect(seed.outflowAccountId).toBe('acc-out');
    expect(seed.categoryId).toBe('cat-1');
    expect(seed.subcategoryId).toBe('sub-1');
    expect(seed.paymentModeId).toBe('pm-1');
    expect(seed.payeeId).toBe('payee-1');
    expect(seed.remarks).toBe('Coffee');
    expect(seed.cashbackPercentBp).toBe(500);
    expect(seed.transactionDate).toBe('2026-07-15');
    expect(seed.transactionTime).toBe('14:30');
    expect(seed.tagIds).toEqual(['tag-a', 'tag-b']);
  });

  it('does not mutate the source transaction', () => {
    const source = sampleTx();
    asTransactionCopySeed(source);
    expect(source.id).toBe('src-tx-1');
    expect(source.displayId).toBe('T-0042');
    expect(source.linkedTransactionId).toBe('parent-id');
    expect(source.isReconciled).toBe(true);
    expect(source.smsBody).toBe('Full SMS text here');
  });
});
