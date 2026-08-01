/**
 * Master scope (Global vs Account-wise) — pure helpers (PRD §12.8 / ticket 06).
 * Storage owns SQLite conversion I/O.
 */

import type { TransactionType } from '@/domain/transactions';

export const MASTER_TYPES = [
  'category',
  'subcategory',
  'payment_mode',
  'tag',
  'payee',
  'cashback_rate',
] as const;

export type MasterType = (typeof MASTER_TYPES)[number];

/**
 * Scope switches shown in Settings → Master scope.
 * Category and subcategory share one switch (always converted together).
 * `category` is the switch key; subcategory follows it.
 */
export const MASTER_SCOPE_SWITCH_TYPES = [
  'category',
  'payment_mode',
  'tag',
  'payee',
  'cashback_rate',
] as const;

export type MasterScopeSwitchType = (typeof MASTER_SCOPE_SWITCH_TYPES)[number];

/** Stored scope: `account_wise` supersedes legacy DB value `individual`. */
export type MasterScope = 'global' | 'account_wise';

/** Category + subcategory always share the same scope. */
export function isCategoryFamilyMasterType(masterType: MasterType): boolean {
  return masterType === 'category' || masterType === 'subcategory';
}

/**
 * Master types whose scope rows must flip together.
 * Category family → both rows; others → single type.
 */
export function pairedScopeMasterTypes(
  masterType: MasterType,
): readonly MasterType[] {
  if (isCategoryFamilyMasterType(masterType)) {
    return ['category', 'subcategory'];
  }
  return [masterType];
}

/** @deprecated Use `TransactionType` from `@/domain/transactions`. */
export type TxnTypeForMasters = TransactionType;

/**
 * Account that owns masters for a transaction when that master type is Account-wise.
 * Expense / transfer → outflow; income → inflow.
 */
export function resolveMasterOwnerAccountId(
  txnType: TxnTypeForMasters,
  outflowAccountId: string | null | undefined,
  inflowAccountId: string | null | undefined,
): string | null {
  if (txnType === 'income') {
    return inflowAccountId ?? null;
  }
  return outflowAccountId ?? null;
}

/**
 * Filter master rows for pickers / manage lists.
 * Global: only `account_id` null. Account-wise: only that account’s rows.
 */
export function filterMastersForScope<T extends { accountId: string | null }>(
  rows: T[],
  scope: MasterScope,
  accountId: string | null | undefined,
): T[] {
  if (scope === 'global') {
    return rows.filter((r) => r.accountId == null);
  }
  if (accountId == null || accountId === '') {
    return [];
  }
  return rows.filter((r) => r.accountId === accountId);
}

/** Name-based identity (case-insensitive). */
export function nameIdentityKey(name: string): string {
  return name.trim().toLowerCase();
}

/** Category merge identity: kind + name. */
export function categoryIdentityKey(kind: string, name: string): string {
  return `${kind}|${nameIdentityKey(name)}`;
}

/**
 * Subcategory merge identity under a parent *identity key* (not raw parent id).
 * Parent key is typically `categoryIdentityKey(kind, name)`.
 */
export function subcategoryIdentityKey(
  parentCategoryIdentity: string,
  name: string,
): string {
  return `${parentCategoryIdentity}|${nameIdentityKey(name)}`;
}

/** Cashback rate identity is the basis-point value, not a name. */
export function cashbackRateIdentityKey(percentBp: number): string {
  return String(percentBp);
}

/**
 * When merging Account-wise → Global, pick one survivor id per identity key.
 * Prefer the earliest id in input order (stable: first account’s row wins).
 */
export function pickMergeSurvivors(
  items: readonly { id: string; identityKey: string }[],
): Map<string, string> {
  /** identityKey → survivor id */
  const survivors = new Map<string, string>();
  /** old id → survivor id */
  const remaps = new Map<string, string>();

  for (const item of items) {
    const existing = survivors.get(item.identityKey);
    if (existing == null) {
      survivors.set(item.identityKey, item.id);
      remaps.set(item.id, item.id);
    } else {
      remaps.set(item.id, existing);
    }
  }
  return remaps;
}
