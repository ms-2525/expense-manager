/**
 * Load SQLite masters for Excel import contexts (transactions + masters).
 */

import {
  categoryIdentityKey,
  nameIdentityKey,
  subcategoryIdentityKey,
} from '@/domain/masters';
import { phraseUniqueKey } from '@/features/smsPayeeAliases/domain';
import { loadPhrasePool } from '@/features/smsPayeeAliases/storage/store';
import type { AppDatabase } from '@/storage/local';
import {
  getMasterScopeMap,
  listAccountsIncludingArchived,
  listAllSubcategories,
  listAllTransactions,
  listCashbackRates,
  listCategories,
  listPaymentModes,
  listPayees,
  listTags,
} from '@/storage/local';

import { getImportCreateAllowance } from './freemium';
import type { ImportMasterContext } from './types';
import type { MastersImportContext } from './validateMastersImport';

export async function loadImportMasterContext(
  db: AppDatabase,
  userId: string,
): Promise<ImportMasterContext> {
  const [
    accounts,
    categories,
    subcategories,
    paymentModes,
    tags,
    payees,
    scopes,
    transactions,
    freemium,
  ] = await Promise.all([
    listAccountsIncludingArchived(db, userId),
    listCategories(db, userId, { allAccounts: true }),
    listAllSubcategories(db, userId, { allAccounts: true }),
    listPaymentModes(db, userId, { allAccounts: true }),
    listTags(db, userId, { allAccounts: true }),
    listPayees(db, userId, { allAccounts: true }),
    getMasterScopeMap(db, userId),
    listAllTransactions(db, userId),
    getImportCreateAllowance(db, userId),
  ]);

  const displayIdToUuid = new Map<string, string>();
  for (const tx of transactions) {
    displayIdToUuid.set(tx.displayId, tx.id);
  }

  return {
    accounts: accounts.map((a) => ({
      id: a.id,
      name: a.name,
      icon: a.icon,
      type: a.type,
      isArchived: a.isArchived,
    })),
    categories: categories.map((c) => ({
      id: c.id,
      name: c.name,
      kind: c.kind,
      accountId: c.accountId,
      icon: c.icon,
    })),
    subcategories: subcategories.map((s) => ({
      id: s.id,
      name: s.name,
      categoryId: s.categoryId,
      accountId: s.accountId,
      icon: s.icon,
    })),
    paymentModes: paymentModes.map((m) => ({
      id: m.id,
      name: m.name,
      accountId: m.accountId,
    })),
    tags: tags.map((t) => ({
      id: t.id,
      name: t.name,
      accountId: t.accountId,
    })),
    payees: payees.map((p) => ({
      id: p.id,
      name: p.name,
      accountId: p.accountId,
    })),
    scopes,
    displayIdToUuid,
    freemiumRemaining: freemium.remaining,
  };
}

/**
 * Existing global master identities + scopes for create-missing import.
 */
export async function loadMastersImportContext(
  db: AppDatabase,
  userId: string,
  fileName: string,
): Promise<MastersImportContext> {
  const [
    categories,
    subcategories,
    paymentModes,
    tags,
    payees,
    cashbackRates,
    scopes,
    payeePhrasePool,
  ] = await Promise.all([
    listCategories(db, userId, { allAccounts: true }),
    listAllSubcategories(db, userId, { allAccounts: true }),
    listPaymentModes(db, userId, { allAccounts: true }),
    listTags(db, userId, { allAccounts: true }),
    listPayees(db, userId, { allAccounts: true }),
    listCashbackRates(db, userId, { allAccounts: true }),
    getMasterScopeMap(db, userId),
    loadPhrasePool(db, userId, null),
  ]);

  const globalCats = categories.filter((c) => c.accountId == null);
  const catNameById = new Map(globalCats.map((c) => [c.id, c] as const));

  const categoryKeys = new Set(
    globalCats.map((c) => categoryIdentityKey(c.kind, c.name)),
  );

  const subcategoryKeys = new Set<string>();
  for (const s of subcategories) {
    if (s.accountId != null) continue;
    const parent = catNameById.get(s.categoryId);
    if (!parent) continue;
    subcategoryKeys.add(
      subcategoryIdentityKey(
        categoryIdentityKey(parent.kind, parent.name),
        s.name,
      ),
    );
  }

  return {
    scopes,
    categoryKeys,
    subcategoryKeys,
    paymentModeKeys: new Set(
      paymentModes
        .filter((m) => m.accountId == null)
        .map((m) => nameIdentityKey(m.name)),
    ),
    tagKeys: new Set(
      tags.filter((t) => t.accountId == null).map((t) => nameIdentityKey(t.name)),
    ),
    payeeKeys: new Set(
      payees
        .filter((p) => p.accountId == null)
        .map((p) => nameIdentityKey(p.name)),
    ),
    payeePhraseKeys: new Set(
      payeePhrasePool.map((e) => phraseUniqueKey(e.text)),
    ),
    cashbackKeys: new Set(
      cashbackRates
        .filter((r) => r.accountId == null)
        .map((r) => r.percentBp),
    ),
    fileName,
  };
}
