import { differenceInCalendarDays, parseISO } from 'date-fns';

import { cashFlowListSignedAmountMinor } from '@/domain/transactions';

import type {
  AccountMatchResult,
  DuplicateCandidateRow,
  DuplicateLedgerRow,
  SmsCandidate,
  SmsTypeGuess,
} from './types';

export type DuplicateCheckInput = {
  transactionDate: string;
  amountMinor: number | null;
  typeGuess: SmsTypeGuess;
  accountMatch: AccountMatchResult;
  inboxAccountId?: string;
};

function candidateCompareAccountIds(
  input: DuplicateCheckInput | DuplicateCandidateRow,
): readonly string[] {
  if (input.inboxAccountId) return [input.inboxAccountId];
  if (
    input.accountMatch.kind === 'unique' ||
    input.accountMatch.kind === 'multiple'
  ) {
    return input.accountMatch.matchedAccountIds;
  }
  return [];
}

function ledgerAccountIds(row: DuplicateLedgerRow): readonly (string | null)[] {
  if (row.accountIds && row.accountIds.length > 0) {
    return row.accountIds;
  }
  return [row.accountId];
}

function openCandidateAccountIds(row: DuplicateCandidateRow): readonly string[] {
  return candidateCompareAccountIds(row);
}

function accountsIntersect(
  candidateIds: readonly string[],
  otherIds: readonly (string | null)[],
): boolean {
  if (candidateIds.length === 0) return false;
  const known = otherIds.filter((id): id is string => !!id);
  if (known.length === 0) return false;
  return candidateIds.some((id) => known.includes(id));
}

function datesWithinDuplicateWindow(dateA: string, dateB: string): boolean {
  const a = parseISO(dateA);
  const b = parseISO(dateB);
  return Math.abs(differenceInCalendarDays(a, b)) <= 1;
}

function amountsMatch(
  candidateType: SmsTypeGuess,
  candidateMinor: number,
  otherType: SmsTypeGuess | DuplicateLedgerRow['type'],
  otherMinor: number,
  otherIsTransfer: boolean,
): boolean {
  const aAbs = Math.abs(candidateMinor);
  const bAbs = Math.abs(otherMinor);
  if (!Number.isFinite(aAbs) || !Number.isFinite(bAbs)) return false;
  if (aAbs !== bAbs) return false;
  if (otherIsTransfer) return true;

  const signedA = cashFlowListSignedAmountMinor(candidateType, candidateMinor);
  const signedB = cashFlowListSignedAmountMinor(
    otherType as 'expense' | 'income',
    otherMinor,
  );
  if (signedA === 0 || signedB === 0) return false;
  return Math.sign(signedA) === Math.sign(signedB);
}

function matchesLedgerRow(
  candidate: DuplicateCheckInput,
  row: DuplicateLedgerRow,
): boolean {
  if (candidate.amountMinor === null) return false;
  if (!datesWithinDuplicateWindow(candidate.transactionDate, row.transactionDate)) {
    return false;
  }
  if (
    !amountsMatch(
      candidate.typeGuess,
      candidate.amountMinor,
      row.type,
      row.amountMinor,
      row.type === 'transfer',
    )
  ) {
    return false;
  }
  return accountsIntersect(
    candidateCompareAccountIds(candidate),
    ledgerAccountIds(row),
  );
}

function matchesOpenCandidate(
  candidate: DuplicateCheckInput,
  other: DuplicateCandidateRow,
): boolean {
  if (candidate.amountMinor === null || other.amountMinor === null) return false;
  if (
    !datesWithinDuplicateWindow(
      candidate.transactionDate,
      other.transactionDate,
    )
  ) {
    return false;
  }
  if (
    !amountsMatch(
      candidate.typeGuess,
      candidate.amountMinor,
      other.typeGuess,
      other.amountMinor,
      false,
    )
  ) {
    return false;
  }
  return accountsIntersect(
    candidateCompareAccountIds(candidate),
    openCandidateAccountIds(other),
  );
}

/** Possible duplicate — date ±1 day, direction-aware amount, account required. */
export function isPossibleDuplicate(
  candidate: DuplicateCheckInput,
  ledgerRows: readonly DuplicateLedgerRow[],
  openCandidates: readonly DuplicateCandidateRow[],
): boolean {
  if (candidate.amountMinor === null) return false;

  for (const row of ledgerRows) {
    if (matchesLedgerRow(candidate, row)) return true;
  }

  for (const other of openCandidates) {
    if (matchesOpenCandidate(candidate, other)) return true;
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
  const openRows: DuplicateCandidateRow[] = candidates.map((candidate) => ({
    transactionDate: candidate.transactionDate,
    amountMinor: candidate.amountMinor,
    typeGuess: candidate.typeGuess,
    accountMatch: candidate.accountMatch,
    inboxAccountId,
  }));

  return candidates.map((candidate, index) => {
    const input: DuplicateCheckInput = {
      transactionDate: candidate.transactionDate,
      amountMinor: candidate.amountMinor,
      typeGuess: candidate.typeGuess,
      accountMatch: candidate.accountMatch,
      inboxAccountId,
    };
    const otherOpen = openRows.filter((_, i) => i !== index);
    const possibleDuplicate = isPossibleDuplicate(
      input,
      ledgerRows,
      otherOpen,
    );
    if (candidate.possibleDuplicate === possibleDuplicate) {
      return candidate;
    }
    return { ...candidate, possibleDuplicate };
  });
}
