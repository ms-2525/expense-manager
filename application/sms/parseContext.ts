import type {
  DuplicateLedgerRow,
  SmsAccountChip,
  SmsKeywordGroups,
} from '@/domain/sms';
import { transactionPrimaryAmountMinor } from '@/domain/transactions';
import type { AppDatabase } from '@/storage/local/db';
import {
  getSmsHelperSettings,
  listAccounts,
  listSmsAccountKeywords,
  listSmsFingerprints,
  listAllTransactions,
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

/** Map a ledger transaction into one duplicate-compare row (PRD §6.7). */
export function toLedgerDuplicateRow(txn: Transaction): DuplicateLedgerRow {
  const amountMinor = Math.abs(
    Number(transactionPrimaryAmountMinor(txn)) || 0,
  );
  const accountIds = [
    txn.outflowAccountId,
    txn.inflowAccountId,
  ].filter((id): id is string => !!id);
  return {
    transactionDate: txn.transactionDate,
    amountMinor,
    accountId: accountIds[0] ?? null,
    accountIds,
  };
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
  const [settings, accounts, accountKeywords, fingerprints, ledger] =
    await Promise.all([
      getSmsHelperSettings(db, userId),
      listAccounts(db, userId),
      listSmsAccountKeywords(db, userId),
      listSmsFingerprints(db, userId),
      listAllTransactions(db, userId),
    ]);

  const { chips, counts } = buildAccountChips(accounts, accountKeywords);
  const fingerprintStates: Record<string, 'cancelled' | 'added'> = {};
  for (const fp of fingerprints) {
    fingerprintStates[fp.fingerprint] = fp.state;
  }

  const ledgerDuplicates = ledger.map(toLedgerDuplicateRow);

  return {
    keywords: toDomainKeywords(settings),
    accounts: chips,
    fingerprintStates,
    accountKeywordCounts: counts,
    ledgerDuplicates,
  };
}
