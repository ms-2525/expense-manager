/**
 * SMS inbox parse-filter chip copy. Cycle + match live in domain.
 * Returns a paint model — the row maps it onto FilterChipStrip.
 */

import {
  SMS_INBOX_PARSE_FILTERS_OFF,
  type SmsInboxAccountParseFilter,
  type SmsInboxAmountParseFilter,
  type SmsInboxDateParseFilter,
  type SmsInboxParseFilterKind,
  type SmsInboxParseFilters,
  type SmsInboxTimeParseFilter,
} from '@/domain/sms';

const ACCOUNT_LABEL: Record<SmsInboxAccountParseFilter, string> = {
  off: 'Account',
  unique: 'Single',
  multiple: 'Multi',
  none: 'No account',
};

const DATE_LABEL: Record<SmsInboxDateParseFilter, string> = {
  off: 'Date',
  message: 'In message',
  received: 'Arrived',
};

const TIME_LABEL: Record<SmsInboxTimeParseFilter, string> = {
  off: 'Time',
  message: 'In message',
  received: 'Arrived',
  none: 'No',
};

const AMOUNT_LABEL: Record<SmsInboxAmountParseFilter, string> = {
  off: 'Amount',
  present: 'In message',
  missing: 'No',
};

export type SmsInboxParseFilterChipModel = {
  key: SmsInboxParseFilterKind;
  label: string;
  selected: boolean;
  accessibilityLabel: string;
};

export const SMS_INBOX_PARSE_FILTER_CHIP_KEYS: readonly SmsInboxParseFilterKind[] =
  ['account', 'date', 'time', 'amount'];

export function smsInboxParseFilterChipLabel(
  kind: SmsInboxParseFilterKind,
  filters: SmsInboxParseFilters,
): string {
  switch (kind) {
    case 'account':
      return ACCOUNT_LABEL[filters.account];
    case 'date':
      return DATE_LABEL[filters.date];
    case 'time':
      return TIME_LABEL[filters.time];
    case 'amount':
      return AMOUNT_LABEL[filters.amount];
  }
}

export function smsInboxParseFilterChipSelected(
  kind: SmsInboxParseFilterKind,
  filters: SmsInboxParseFilters,
): boolean {
  return filters[kind] !== 'off';
}

export function smsInboxParseFilterChipAccessibilityLabel(
  kind: SmsInboxParseFilterKind,
  filters: SmsInboxParseFilters,
): string {
  const noun = smsInboxParseFilterChipLabel(kind, SMS_INBOX_PARSE_FILTERS_OFF);
  if (filters[kind] === 'off') return `${noun} filter, off`;
  return `${noun} filter, ${smsInboxParseFilterChipLabel(kind, filters)}`;
}

export function buildSmsInboxParseFilterChips(
  filters: SmsInboxParseFilters,
): SmsInboxParseFilterChipModel[] {
  return SMS_INBOX_PARSE_FILTER_CHIP_KEYS.map((key) => ({
    key,
    label: smsInboxParseFilterChipLabel(key, filters),
    selected: smsInboxParseFilterChipSelected(key, filters),
    accessibilityLabel: smsInboxParseFilterChipAccessibilityLabel(key, filters),
  }));
}

/** Talkback for the display-only count chip (number only, no Matches word). */
export function smsInboxMatchCountAccessibilityLabel(
  countLabel: string,
): string {
  return `${countLabel} matching`;
}
