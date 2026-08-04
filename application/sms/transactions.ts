import {
  collectSmsParseCautions,
  type SmsParseCaution,
} from '@/domain/sms';
import type { SmsCandidate } from '@/domain/sms';
import type { Transaction, TransactionInput } from '@/storage/local';
import type { AppDatabase } from '@/storage/local/db';
import {
  createTransaction,
  upsertSmsFingerprintAdded,
  clearSmsFingerprintAdded,
} from '@/storage/local';

export async function saveSmsTransaction(
  db: AppDatabase,
  userId: string,
  input: TransactionInput,
  fingerprint: string,
  smsBody: string,
): Promise<Transaction> {
  const txn = await createTransaction(db, userId, input, {
    status: 'sms',
    smsBody,
  });
  await upsertSmsFingerprintAdded(db, userId, fingerprint, txn.id);
  return txn;
}

export async function detachSmsFromTransaction(
  db: AppDatabase,
  userId: string,
  transactionId: string,
  fingerprint: string,
): Promise<void> {
  await db.runAsync(
    `UPDATE transactions
     SET status = 'manual', sms_body = NULL, updated_at = ?
     WHERE id = ? AND user_id = ?`,
    new Date().toISOString(),
    transactionId,
    userId,
  );
  await clearSmsFingerprintAdded(db, userId, fingerprint);
}

export async function fingerprintForSmsTransaction(
  db: AppDatabase,
  userId: string,
  transactionId: string,
): Promise<string | null> {
  const rows = await db.getAllAsync<{ fingerprint: string }>(
    `SELECT fingerprint FROM sms_fingerprint_state
     WHERE user_id = ? AND transaction_id = ? AND state = 'added'`,
    userId,
    transactionId,
  );
  return rows[0]?.fingerprint ?? null;
}

export type SmsFormSeed = {
  candidate: SmsCandidate;
  inboxAccountId?: string;
  transferMode?: boolean;
};

export type SmsAddHandoff = {
  transactionSeed: ReturnType<typeof buildSmsTransactionSeed>;
  parseCautions: SmsParseCaution[];
};

/** Transaction draft + parse cautions for the SMS Add path. */
export function buildSmsAddHandoff(seed: SmsFormSeed): SmsAddHandoff {
  return {
    transactionSeed: buildSmsTransactionSeed(seed),
    parseCautions: collectSmsParseCautions(seed.candidate),
  };
}

export function buildSmsTransactionSeed(
  seed: SmsFormSeed,
): Pick<
  Transaction,
  | 'type'
  | 'transactionDate'
  | 'transactionTime'
  | 'incomeAmountMinor'
  | 'expenseAmountMinor'
  | 'transferAmountMinor'
  | 'outflowAccountId'
  | 'inflowAccountId'
  | 'smsBody'
  | 'status'
> {
  const { candidate, inboxAccountId, transferMode } = seed;
  const amount = candidate.amountMinor ?? 0;
  // When amountMinor is null, minors stay 0 for the draft shape; UI blanks the field.
  const uniqueAccountId =
    candidate.accountMatch.kind === 'unique'
      ? candidate.accountMatch.matchedAccountIds[0]!
      : null;
  const accountId = inboxAccountId ?? uniqueAccountId;

  if (transferMode) {
    if (candidate.typeGuess === 'expense') {
      return {
        type: 'transfer',
        transactionDate: candidate.transactionDate,
        transactionTime: candidate.transactionTime,
        incomeAmountMinor: 0,
        expenseAmountMinor: 0,
        transferAmountMinor: amount,
        outflowAccountId: accountId,
        inflowAccountId: null,
        smsBody: candidate.body,
        status: 'sms',
      };
    }
    return {
      type: 'transfer',
      transactionDate: candidate.transactionDate,
      transactionTime: candidate.transactionTime,
      incomeAmountMinor: 0,
      expenseAmountMinor: 0,
      transferAmountMinor: amount,
      outflowAccountId: null,
      inflowAccountId: accountId,
      smsBody: candidate.body,
      status: 'sms',
    };
  }

  if (candidate.typeGuess === 'income') {
    return {
      type: 'income',
      transactionDate: candidate.transactionDate,
      transactionTime: candidate.transactionTime,
      incomeAmountMinor: amount,
      expenseAmountMinor: 0,
      transferAmountMinor: 0,
      outflowAccountId: null,
      inflowAccountId: accountId,
      smsBody: candidate.body,
      status: 'sms',
    };
  }

  return {
    type: 'expense',
    transactionDate: candidate.transactionDate,
    transactionTime: candidate.transactionTime,
    incomeAmountMinor: 0,
    expenseAmountMinor: amount,
    transferAmountMinor: 0,
    outflowAccountId: accountId,
    inflowAccountId: null,
    smsBody: candidate.body,
    status: 'sms',
  };
}
