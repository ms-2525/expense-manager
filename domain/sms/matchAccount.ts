import { bodyContainsKeyword } from './keywordGate';
import type { AccountMatchResult, SmsAccountChip } from './types';

/** Match accounts via per-account chips — any chip hit counts (PRD §6.5). */
export function matchAccounts(
  body: string,
  accounts: readonly SmsAccountChip[],
): AccountMatchResult {
  const matchedAccountIds: string[] = [];

  for (const account of accounts) {
    const hit = account.keywords.some((kw) => bodyContainsKeyword(body, kw));
    if (hit) {
      matchedAccountIds.push(account.accountId);
    }
  }

  if (matchedAccountIds.length === 1) {
    return { kind: 'unique', matchedAccountIds };
  }
  if (matchedAccountIds.length > 1) {
    return { kind: 'multiple', matchedAccountIds };
  }
  return { kind: 'none', matchedAccountIds: [] };
}

export function accountLabelForHome(
  match: AccountMatchResult,
  accounts: readonly SmsAccountChip[],
): string {
  if (match.kind === 'unique') {
    const account = accounts.find((a) => a.accountId === match.matchedAccountIds[0]);
    return account?.accountName ?? 'Unknown';
  }
  if (match.kind === 'multiple') return 'Multiple matches';
  return 'No account match';
}
