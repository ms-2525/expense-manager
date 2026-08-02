import type {
  AccountMatchResult,
  DuplicateCandidateRow,
  DuplicateLedgerRow,
} from './types';

export type DuplicateCheckInput = {
  transactionDate: string;
  amountMinor: number | null;
  accountMatch: AccountMatchResult;
  inboxAccountId?: string;
};

function resolveCompareAccountId(input: DuplicateCheckInput): string | null {
  if (input.inboxAccountId) return input.inboxAccountId;
  if (input.accountMatch.kind === 'unique') {
    return input.accountMatch.matchedAccountIds[0] ?? null;
  }
  return null;
}

function matchesDuplicateKey(
  candidate: DuplicateCheckInput,
  date: string,
  amountMinor: number,
  accountId: string | null,
): boolean {
  if (candidate.amountMinor === null) return false;
  if (date !== candidate.transactionDate) return false;
  if (Math.abs(amountMinor) !== Math.abs(candidate.amountMinor)) return false;

  const compareAccountId = resolveCompareAccountId(candidate);
  if (compareAccountId) {
    return accountId === compareAccountId;
  }
  return true;
}

/** Possible duplicate flag — date + abs(amount) + account when known (PRD §6.7). */
export function isPossibleDuplicate(
  candidate: DuplicateCheckInput,
  ledgerRows: readonly DuplicateLedgerRow[],
  openCandidates: readonly DuplicateCandidateRow[],
): boolean {
  if (candidate.amountMinor === null) return false;

  for (const row of ledgerRows) {
    if (
      matchesDuplicateKey(
        candidate,
        row.transactionDate,
        row.amountMinor,
        row.accountId,
      )
    ) {
      return true;
    }
  }

  for (const other of openCandidates) {
    if (
      matchesDuplicateKey(
        candidate,
        other.transactionDate,
        other.amountMinor ?? 0,
        resolveCompareAccountId(other),
      )
    ) {
      return true;
    }
  }

  return false;
}
