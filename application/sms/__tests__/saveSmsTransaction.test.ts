import type { TransactionInput } from '@/storage/local';
import { saveSmsTransaction } from '../transactions';

jest.mock('@/storage/local', () => {
  const actual = jest.requireActual('@/storage/local') as typeof import('@/storage/local');
  return {
    ...actual,
    createTransaction: jest.fn(),
    upsertSmsFingerprintAdded: jest.fn(),
  };
});

const { createTransaction, upsertSmsFingerprintAdded } = jest.requireMock(
  '@/storage/local',
) as {
  createTransaction: jest.Mock;
  upsertSmsFingerprintAdded: jest.Mock;
};

const USER_ID = 'user-sms-save';
const db = { id: 'db' } as never;

const input: TransactionInput = {
  type: 'expense',
  transactionDate: '2026-08-01',
  incomeAmountMinor: 0,
  expenseAmountMinor: 12_900,
  transferAmountMinor: 0,
  outflowAccountId: 'acct-1',
  inflowAccountId: null,
  categoryId: 'cat-exp',
};

describe('saveSmsTransaction', () => {
  beforeEach(() => {
    createTransaction.mockReset();
    upsertSmsFingerprintAdded.mockReset();
    createTransaction.mockResolvedValue({ id: 'txn-sms-1' });
  });

  it('creates the expense and marks the SMS used in one createTransaction call', async () => {
    const created = await saveSmsTransaction(
      db,
      USER_ID,
      input,
      'fp-1',
      'INR 129.00 debited',
    );

    expect(created).toEqual({ id: 'txn-sms-1' });
    expect(createTransaction).toHaveBeenCalledTimes(1);
    expect(createTransaction).toHaveBeenCalledWith(
      db,
      USER_ID,
      input,
      expect.objectContaining({
        status: 'sms',
        smsBody: 'INR 129.00 debited',
        smsFingerprint: 'fp-1',
      }),
    );
    expect(upsertSmsFingerprintAdded).not.toHaveBeenCalled();
  });

  it('does not leave a posted expense with the SMS still pending when the mark fails', async () => {
    createTransaction.mockRejectedValue(new Error('Fingerprint upsert failed.'));

    await expect(
      saveSmsTransaction(db, USER_ID, input, 'fp-1', 'body'),
    ).rejects.toThrow(/Fingerprint upsert failed/);

    expect(upsertSmsFingerprintAdded).not.toHaveBeenCalled();
  });
});
