import type { AccountMatchResult } from './types';

/**
 * Account-scoped inbox filter (PRD §6.6).
 * - Account with chips → SMS matching that account's chips.
 * - Account with zero chips → unmapped only (no account chips hit).
 */
export function matchesAccountInboxScope(
  accountMatch: AccountMatchResult,
  targetAccountId: string,
  targetAccountKeywordCount: number,
): boolean {
  if (targetAccountKeywordCount > 0) {
    return accountMatch.matchedAccountIds.includes(targetAccountId);
  }
  return accountMatch.kind === 'none';
}

/** Home inbox shows all candidates that passed the global pipeline. */
export function matchesHomeInboxScope(): boolean {
  return true;
}
