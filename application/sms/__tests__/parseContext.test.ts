import {
  smsDuplicateLookbackStartIso,
  toLedgerDuplicateRow,
} from '../parseContext';
import { FULL_RESCAN_DAYS } from '@/domain/sms';
import type { Transaction } from '@/storage/local';

function baseTxn(overrides: Partial<Transaction> = {}): Transaction {
  return {
    id: 'txn-1',
    userId: 'user-1',
    displayId: 'T-1',
    transactionDate: '2026-07-31',
    transactionTime: null,
    sortKey: 1,
    type: 'expense',
    incomeAmountMinor: 0,
    expenseAmountMinor: 129900,
    transferAmountMinor: 0,
    outflowAccountId: 'acct-hdfc',
    inflowAccountId: null,
    categoryId: null,
    subcategoryId: null,
    paymentModeId: null,
    payeeId: null,
    remarks: null,
    cashbackPercentBp: 0,
    rewardPointValuePaise: 100,
    linkedTransactionId: null,
    isReconciled: false,
    status: 'manual',
    smsBody: null,
    recurringTemplateId: null,
    createdAt: '2026-08-01T00:00:00.000Z',
    updatedAt: '2026-08-01T00:00:00.000Z',
    tagIds: [],
    ...overrides,
  };
}

describe('toLedgerDuplicateRow', () => {
  it('uses expense primary amount and outflow account', () => {
    expect(toLedgerDuplicateRow(baseTxn())).toEqual({
      transactionDate: '2026-07-31',
      amountMinor: 129900,
      type: 'expense',
      accountId: 'acct-hdfc',
      accountIds: ['acct-hdfc'],
    });
  });

  it('uses income primary amount and inflow account (not outflow-first only)', () => {
    expect(
      toLedgerDuplicateRow(
        baseTxn({
          type: 'income',
          incomeAmountMinor: 500000,
          expenseAmountMinor: 0,
          outflowAccountId: null,
          inflowAccountId: 'acct-hdfc',
        }),
      ),
    ).toEqual({
      transactionDate: '2026-07-31',
      amountMinor: 500000,
      type: 'income',
      accountId: 'acct-hdfc',
      accountIds: ['acct-hdfc'],
    });
  });

  it('keeps both transfer legs so either side can match SMS', () => {
    expect(
      toLedgerDuplicateRow(
        baseTxn({
          type: 'transfer',
          expenseAmountMinor: 0,
          transferAmountMinor: 10000,
          outflowAccountId: 'acct-hdfc',
          inflowAccountId: 'acct-cash',
        }),
      ),
    ).toEqual({
      transactionDate: '2026-07-31',
      amountMinor: 10000,
      type: 'transfer',
      accountId: 'acct-hdfc',
      accountIds: ['acct-hdfc', 'acct-cash'],
    });
  });

  it('uses type primary amount even if another amount column is non-zero', () => {
    // Guards against the old `income || expense || transfer` short-circuit.
    expect(
      toLedgerDuplicateRow(
        baseTxn({
          type: 'expense',
          incomeAmountMinor: 50,
          expenseAmountMinor: 129900,
          transferAmountMinor: 0,
        }),
      ).amountMinor,
    ).toBe(129900);
  });
});

describe('smsDuplicateLookbackStartIso', () => {
  it('matches FULL_RESCAN_DAYS (90) for SMS dupe window', () => {
    expect(FULL_RESCAN_DAYS).toBe(90);
    // Fixed clock: 2026-08-03 → 90 days earlier is 2026-05-05
    expect(smsDuplicateLookbackStartIso(new Date('2026-08-03T12:00:00'))).toBe(
      '2026-05-05',
    );
  });
});
