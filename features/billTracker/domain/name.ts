/**
 * Display-name uniqueness across accounts (any type) and bill trackers.
 * Compare trimmed, case-insensitive — SQLite unique indexes use lower(name).
 */

import { BILL_TRACKER_NAME_MAX } from './types';

export function normalizeLedgerDisplayName(raw: string): string {
  return raw.trim();
}

export function ledgerDisplayNamesEqual(a: string, b: string): boolean {
  return (
    normalizeLedgerDisplayName(a).toLowerCase() ===
    normalizeLedgerDisplayName(b).toLowerCase()
  );
}

export type LedgerNameClashKind = 'account' | 'tracker';

export function ledgerNameClashMessage(kind: LedgerNameClashKind): string {
  if (kind === 'account') {
    return 'An account with this name already exists.';
  }
  return 'A bill tracker with this name already exists.';
}

export function assertBillTrackerName(raw: string): string {
  const name = normalizeLedgerDisplayName(raw);
  if (!name) {
    throw new Error('Name is required');
  }
  if (name.length > BILL_TRACKER_NAME_MAX) {
    throw new Error('Name is too long');
  }
  return name;
}
