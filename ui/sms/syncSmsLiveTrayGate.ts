import { syncSmsLiveNativeGate } from '@/capture';
import { SMS_PAYEE_ALIASES_ENABLED } from '@/features/smsPayeeAliases/config';
import { groupAliasesByPayee, listPayeeAliasesForUser } from '@/features/smsPayeeAliases/storage/store';
import {
  getMasterScope,
  getUserProfile,
  listAccounts,
  listPayees,
  listSmsAccountKeywords,
  type AppDatabase,
} from '@/storage/local';

/**
 * Writes the native live-SMS gate, including the payee list and the
 * profile date/time format the receiver prints on the tray line.
 */
export async function syncSmsLiveTrayGate(
  db: AppDatabase,
  userId: string,
  settings: {
    parsingEnabled: boolean;
    liveNotificationsEnabled: boolean;
    skip?: readonly string[] | null;
    currency?: readonly string[] | null;
    expense?: readonly string[] | null;
    income?: readonly string[] | null;
  },
): Promise<void> {
  const [profile, scope, payeeRows, aliasRows, accounts, keywords] =
    await Promise.all([
      getUserProfile(db, userId),
      getMasterScope(db, userId, 'payee'),
      SMS_PAYEE_ALIASES_ENABLED ? listPayees(db, userId) : Promise.resolve([]),
      SMS_PAYEE_ALIASES_ENABLED
        ? listPayeeAliasesForUser(db, userId)
        : Promise.resolve([]),
      listAccounts(db, userId),
      listSmsAccountKeywords(db, userId),
    ]);
  const aliases = groupAliasesByPayee(aliasRows);
  const keywordsByAccount = new Map<string, string[]>();
  for (const row of keywords) {
    const list = keywordsByAccount.get(row.accountId) ?? [];
    list.push(row.keyword);
    keywordsByAccount.set(row.accountId, list);
  }
  await syncSmsLiveNativeGate({
    parsingEnabled: settings.parsingEnabled,
    liveNotificationsEnabled: settings.liveNotificationsEnabled,
    skip: settings.skip,
    currency: settings.currency,
    expense: settings.expense,
    income: settings.income,
    payeeScope: scope,
    dateFormat: profile?.dateDisplayFormat ?? 'DD-MM-YYYY',
    timeFormat: profile?.timeDisplayFormat ?? '24h',
    payees: payeeRows.map((payee) => ({
      name: payee.name,
      accountId: payee.accountId,
      aliases: aliases.get(payee.id) ?? [],
    })),
    accounts: accounts
      .map((account) => ({
        id: account.id,
        keywords: keywordsByAccount.get(account.id) ?? [],
      }))
      .filter((account) => account.keywords.length > 0),
  });
}
