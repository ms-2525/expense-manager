import { format, subDays } from 'date-fns';

import type {
  DuplicateLedgerRow,
  SmsAccountChip,
  SmsKeywordGroups,
} from '@/domain/sms';
import { FULL_RESCAN_DAYS } from '@/domain/sms';
import { transactionPrimaryAmountMinor } from '@/domain/transactions';
import type { AppDatabase } from '@/storage/local/db';
import {
  getSmsHelperSettings,
  listAccounts,
  listSmsAccountKeywords,
  listSmsFingerprints,
  listTransactionsForSmsDuplicateCheck,
  type Account,
  type Transaction,
} from '@/storage/local';

export type SmsParseContext = {
  keywords: SmsKeywordGroups;
  accounts: SmsAccountChip[];
  fingerprintStates: Record<string, 'cancelled' | 'added'>;
  accountKeywordCounts: Record<string, number>;
  ledgerDuplicates: DuplicateLedgerRow[];
};

type DuplicateTxnSlice = Pick<
  Transaction,
  | 'transactionDate'
  | 'type'
  | 'incomeAmountMinor'
  | 'expenseAmountMinor'
  | 'transferAmountMinor'
  | 'outflowAccountId'
  | 'inflowAccountId'
>;

/** Map a ledger transaction into one duplicate-compare row (PRD §6.7). */
export function toLedgerDuplicateRow(txn: DuplicateTxnSlice): DuplicateLedgerRow {
  const amountMinor = Number(transactionPrimaryAmountMinor(txn)) || 0;
  const accountIds = [
    txn.outflowAccountId,
    txn.inflowAccountId,
  ].filter((id): id is string => !!id);
  return {
    transactionDate: txn.transactionDate,
    amountMinor,
    type: txn.type,
    accountId: accountIds[0] ?? null,
    accountIds,
  };
}

/** Inclusive calendar start for SMS full-rescan / dupe window (90 days). */
export function smsDuplicateLookbackStartIso(now: Date = new Date()): string {
  return format(subDays(now, FULL_RESCAN_DAYS), 'yyyy-MM-dd');
}

function toDomainKeywords(
  settings: Awaited<ReturnType<typeof getSmsHelperSettings>>,
): SmsKeywordGroups {
  if (!settings) {
    throw new Error('SMS helper settings missing.');
  }
  return {
    expense: settings.expense,
    income: settings.income,
    skip: settings.skip,
    currency: settings.currency,
    excludeAccountNumbers: settings.excludeAccountNumbers,
  };
}

function buildAccountChips(
  accounts: Account[],
  keywords: Awaited<ReturnType<typeof listSmsAccountKeywords>>,
): { chips: SmsAccountChip[]; counts: Record<string, number> } {
  const byAccount = new Map<string, string[]>();
  for (const row of keywords) {
    const list = byAccount.get(row.accountId) ?? [];
    list.push(row.keyword);
    byAccount.set(row.accountId, list);
  }

  const counts: Record<string, number> = {};
  const chips: SmsAccountChip[] = accounts.map((account) => {
    const kws = byAccount.get(account.id) ?? [];
    counts[account.id] = kws.length;
    return {
      accountId: account.id,
      accountName: account.name,
      keywords: kws,
      accountIcon: account.icon,
      accountType: account.type,
    };
  });

  return { chips, counts };
}

export async function loadSmsParseContext(
  db: AppDatabase,
  userId: string,
): Promise<SmsParseContext> {
  const dupeStartIso = smsDuplicateLookbackStartIso();
  const [settings, accounts, accountKeywords, fingerprints, ledgerSlice] =
    await Promise.all([
      getSmsHelperSettings(db, userId),
      listAccounts(db, userId),
      listSmsAccountKeywords(db, userId),
      listSmsFingerprints(db, userId),
      // Match device SMS window (FULL_RESCAN_DAYS = 90) — not full ledger.
      listTransactionsForSmsDuplicateCheck(db, userId, dupeStartIso),
    ]);

  const { chips, counts } = buildAccountChips(accounts, accountKeywords);
  const fingerprintStates: Record<string, 'cancelled' | 'added'> = {};
  for (const fp of fingerprints) {
    fingerprintStates[fp.fingerprint] = fp.state;
  }

  const ledgerDuplicates = ledgerSlice.map(toLedgerDuplicateRow);

  return {
    keywords: toDomainKeywords(settings),
    accounts: chips,
    fingerprintStates,
    accountKeywordCounts: counts,
    ledgerDuplicates,
  };
}
