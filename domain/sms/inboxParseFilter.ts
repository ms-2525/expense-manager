/**
 * SMS inbox parse-quality chips (Date / Time / Amount / Account).
 * Doorway scope (`?accountId=`) stays separate — these chips only narrow
 * the already-scoped list. Off = that chip does not hide anything.
 */

import type { AccountMatchResult, SmsCandidate } from './types';

export type SmsInboxParseFilterKind = 'account' | 'date' | 'time' | 'amount';

export type SmsInboxAccountParseFilter = 'off' | 'unique' | 'multiple' | 'none';
export type SmsInboxDateParseFilter = 'off' | 'message' | 'received';
export type SmsInboxTimeParseFilter = 'off' | 'message' | 'received' | 'none';
export type SmsInboxAmountParseFilter = 'off' | 'present' | 'missing';

export type SmsInboxParseFilters = {
  account: SmsInboxAccountParseFilter;
  date: SmsInboxDateParseFilter;
  time: SmsInboxTimeParseFilter;
  amount: SmsInboxAmountParseFilter;
};

export const SMS_INBOX_PARSE_FILTERS_OFF: SmsInboxParseFilters = {
  account: 'off',
  date: 'off',
  time: 'off',
  amount: 'off',
};

const ACCOUNT_CYCLE: readonly SmsInboxAccountParseFilter[] = [
  'off',
  'unique',
  'multiple',
  'none',
];
const DATE_CYCLE: readonly SmsInboxDateParseFilter[] = [
  'off',
  'message',
  'received',
];
const TIME_CYCLE: readonly SmsInboxTimeParseFilter[] = [
  'off',
  'message',
  'received',
  'none',
];
const AMOUNT_CYCLE: readonly SmsInboxAmountParseFilter[] = [
  'off',
  'present',
  'missing',
];

function nextInCycle<T extends string>(
  order: readonly T[],
  current: T,
): T {
  const index = order.indexOf(current);
  if (index < 0) return order[0]!;
  return order[(index + 1) % order.length]!;
}

export function isSmsInboxParseFilterKind(
  value: string,
): value is SmsInboxParseFilterKind {
  return (
    value === 'account' ||
    value === 'date' ||
    value === 'time' ||
    value === 'amount'
  );
}

export function smsInboxParseFiltersAreOff(
  filters: SmsInboxParseFilters,
): boolean {
  return (
    filters.account === 'off' &&
    filters.date === 'off' &&
    filters.time === 'off' &&
    filters.amount === 'off'
  );
}

export function cycleSmsInboxParseFilter(
  filters: SmsInboxParseFilters,
  kind: SmsInboxParseFilterKind,
): SmsInboxParseFilters {
  switch (kind) {
    case 'account':
      return { ...filters, account: nextInCycle(ACCOUNT_CYCLE, filters.account) };
    case 'date':
      return { ...filters, date: nextInCycle(DATE_CYCLE, filters.date) };
    case 'time':
      return { ...filters, time: nextInCycle(TIME_CYCLE, filters.time) };
    case 'amount':
      return { ...filters, amount: nextInCycle(AMOUNT_CYCLE, filters.amount) };
  }
}

export function smsInboxAccountParseBucket(
  match: AccountMatchResult,
): Exclude<SmsInboxAccountParseFilter, 'off'> {
  return match.kind;
}

export function smsInboxDateParseBucket(
  dateSource: SmsCandidate['dateSource'],
): Exclude<SmsInboxDateParseFilter, 'off'> {
  return dateSource;
}

export function smsInboxTimeParseBucket(
  candidate: Pick<SmsCandidate, 'dateSource' | 'transactionTime'>,
): Exclude<SmsInboxTimeParseFilter, 'off'> {
  if (candidate.transactionTime == null || candidate.transactionTime === '') {
    return 'none';
  }
  return candidate.dateSource === 'received' ? 'received' : 'message';
}

export function smsInboxAmountParseBucket(
  amountMinor: number | null,
): Exclude<SmsInboxAmountParseFilter, 'off'> {
  return amountMinor == null ? 'missing' : 'present';
}

export function matchesSmsInboxParseFilters(
  candidate: Pick<
    SmsCandidate,
    'accountMatch' | 'dateSource' | 'transactionTime' | 'amountMinor'
  >,
  filters: SmsInboxParseFilters,
): boolean {
  if (
    filters.account !== 'off' &&
    smsInboxAccountParseBucket(candidate.accountMatch) !== filters.account
  ) {
    return false;
  }
  if (
    filters.date !== 'off' &&
    smsInboxDateParseBucket(candidate.dateSource) !== filters.date
  ) {
    return false;
  }
  if (
    filters.time !== 'off' &&
    smsInboxTimeParseBucket(candidate) !== filters.time
  ) {
    return false;
  }
  if (
    filters.amount !== 'off' &&
    smsInboxAmountParseBucket(candidate.amountMinor) !== filters.amount
  ) {
    return false;
  }
  return true;
}

export function filterSmsInboxCandidatesByParse<T extends Pick<
  SmsCandidate,
  'accountMatch' | 'dateSource' | 'transactionTime' | 'amountMinor'
>>(rows: readonly T[], filters: SmsInboxParseFilters): T[] {
  if (smsInboxParseFiltersAreOff(filters)) return [...rows];
  return rows.filter((row) => matchesSmsInboxParseFilters(row, filters));
}
