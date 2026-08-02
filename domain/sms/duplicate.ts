import type {
  AccountMatchResult,
  DuplicateCandidateRow,
  DuplicateLedgerRow,
  SmsCandidate,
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

function ledgerAccountIds(row: DuplicateLedgerRow): readonly (string | null)[] {
  if (row.accountIds && row.accountIds.length > 0) {
    return row.accountIds;
  }
  return [row.accountId];
}

function amountsMatch(
  candidateMinor: number,
  otherMinor: number | null | undefined,
): boolean {
  if (otherMinor == null) return false;
  const a = Math.abs(Number(candidateMinor));
  const b = Math.abs(Number(otherMinor));
  if (!Number.isFinite(a) || !Number.isFinite(b)) return false;
  return a === b;
}

function accountMatches(
  compareAccountId: string | null,
  rowAccountIds: readonly (string | null)[],
): boolean {
  // No single account on the candidate → amount + date only (PRD §6.7).
  if (!compareAccountId) return true;
  // Incomplete ledger row with no accounts → cannot require account match.
  const known = rowAccountIds.filter((id): id is string => !!id);
  if (known.length === 0) return true;
  return known.includes(compareAccountId);
}

function matchesDuplicateKey(
  candidate: DuplicateCheckInput,
  date: string,
  amountMinor: number | null | undefined,
  rowAccountIds: readonly (string | null)[],
): boolean {
  if (candidate.amountMinor === null) return false;
  if (date !== candidate.transactionDate) return false;
  if (!amountsMatch(candidate.amountMinor, amountMinor)) return false;
  return accountMatches(resolveCompareAccountId(candidate), rowAccountIds);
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
        ledgerAccountIds(row),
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
        other.amountMinor,
        [resolveCompareAccountId(other)],
      )
    ) {
      return true;
    }
  }

  return false;
}

/**
 * Recompute `possibleDuplicate` for an open inbox list (e.g. after ledger
 * changes, or when the account doorway supplies `inboxAccountId`).
 */
export function withPossibleDuplicateFlags(
  candidates: readonly SmsCandidate[],
  ledgerRows: readonly DuplicateLedgerRow[],
  inboxAccountId?: string,
): SmsCandidate[] {
  const openRows: DuplicateCandidateRow[] = [];
  return candidates.map((candidate) => {
    const input: DuplicateCheckInput = {
      transactionDate: candidate.transactionDate,
      amountMinor: candidate.amountMinor,
      accountMatch: candidate.accountMatch,
      inboxAccountId,
    };
    const possibleDuplicate = isPossibleDuplicate(
      input,
      ledgerRows,
      openRows,
    );
    openRows.push({
      transactionDate: candidate.transactionDate,
      amountMinor: candidate.amountMinor,
      accountMatch: candidate.accountMatch,
      inboxAccountId,
    });
    if (candidate.possibleDuplicate === possibleDuplicate) {
      return candidate;
    }
    return { ...candidate, possibleDuplicate };
  });
}
