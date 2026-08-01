/**
 * Resolve master names for Excel import (no create-on-import).
 * Account-wise masters require the row’s owner account (§12.8).
 */

import {
  filterMastersForScope,
  nameIdentityKey,
  resolveMasterOwnerAccountId,
  type MasterScope,
  type MasterType,
} from '@/domain/masters';
import type { TransactionType } from '@/domain/transactions';

import type {
  NamedAccount,
  NamedCategory,
  NamedMaster,
  NamedSubcategory,
} from './types';

export function findAccountByName(
  accounts: readonly NamedAccount[],
  name: string,
): NamedAccount | null {
  const key = nameIdentityKey(name);
  return accounts.find((a) => nameIdentityKey(a.name) === key) ?? null;
}

function scopedMasters<T extends { accountId: string | null }>(
  rows: readonly T[],
  scope: MasterScope,
  ownerAccountId: string | null,
): T[] {
  return filterMastersForScope([...rows], scope, ownerAccountId);
}

export function findCategoryByName(
  categories: readonly NamedCategory[],
  scope: MasterScope,
  ownerAccountId: string | null,
  name: string,
  kind: 'income' | 'expense',
): NamedCategory | null {
  const key = nameIdentityKey(name);
  const pool = scopedMasters(categories, scope, ownerAccountId);
  return (
    pool.find(
      (c) => c.kind === kind && nameIdentityKey(c.name) === key,
    ) ?? null
  );
}

export function findSubcategoryByName(
  subcategories: readonly NamedSubcategory[],
  scope: MasterScope,
  ownerAccountId: string | null,
  name: string,
  categoryId: string,
): NamedSubcategory | null {
  const key = nameIdentityKey(name);
  const pool = scopedMasters(subcategories, scope, ownerAccountId);
  return (
    pool.find(
      (s) =>
        s.categoryId === categoryId && nameIdentityKey(s.name) === key,
    ) ?? null
  );
}

export function findMasterByName(
  masters: readonly NamedMaster[],
  scope: MasterScope,
  ownerAccountId: string | null,
  name: string,
): NamedMaster | null {
  const key = nameIdentityKey(name);
  const pool = scopedMasters(masters, scope, ownerAccountId);
  return pool.find((m) => nameIdentityKey(m.name) === key) ?? null;
}

export function ownerAccountForRow(
  type: TransactionType,
  outflowAccountId: string | null,
  inflowAccountId: string | null,
): string | null {
  return resolveMasterOwnerAccountId(type, outflowAccountId, inflowAccountId);
}

export function scopeFor(
  scopes: Record<MasterType, MasterScope>,
  masterType: MasterType,
): MasterScope {
  return scopes[masterType] ?? 'global';
}
