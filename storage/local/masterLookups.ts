/**
 * Batch master name / icon maps for list + ledger enrichment.
 * Prefer these over per-id getAccount / getCategory loops (N+1).
 */

import type { AppDatabase } from './db';

export type MasterNameIcon = { name: string; icon: string | null };

export type AccountListMeta = {
  name: string;
  icon: string | null;
  type: string | null;
  isArchived: boolean;
};

function placeholders(ids: string[]): string {
  return ids.map(() => '?').join(',');
}

export async function loadAccountMetaMap(
  db: AppDatabase,
  userId: string,
  ids: string[],
): Promise<Map<string, AccountListMeta>> {
  const map = new Map<string, AccountListMeta>();
  if (ids.length === 0) return map;
  const rows = await db.getAllAsync<{
    id: string;
    name: string;
    icon: string | null;
    type: string | null;
    is_archived: number;
  }>(
    `SELECT id, name, icon, type, is_archived FROM accounts
     WHERE user_id = ? AND id IN (${placeholders(ids)})`,
    userId,
    ...ids,
  );
  for (const r of rows) {
    map.set(r.id, {
      name: r.name,
      icon: r.icon,
      type: r.type,
      isArchived: r.is_archived === 1,
    });
  }
  return map;
}

export type MasterNameIconInvestment = MasterNameIcon & {
  isInvestment: boolean;
};

export async function loadCategoryNameIconMap(
  db: AppDatabase,
  userId: string,
  ids: string[],
): Promise<Map<string, MasterNameIconInvestment>> {
  const map = new Map<string, MasterNameIconInvestment>();
  if (ids.length === 0) return map;
  const rows = await db.getAllAsync<{
    id: string;
    name: string;
    icon: string | null;
    is_investment: number;
  }>(
    `SELECT id, name, icon, is_investment FROM categories
     WHERE user_id = ? AND id IN (${placeholders(ids)})`,
    userId,
    ...ids,
  );
  for (const r of rows) {
    map.set(r.id, {
      name: r.name,
      icon: r.icon,
      isInvestment: r.is_investment === 1,
    });
  }
  return map;
}

export async function loadSubcategoryNameIconMap(
  db: AppDatabase,
  userId: string,
  ids: string[],
): Promise<Map<string, MasterNameIcon>> {
  const map = new Map<string, MasterNameIcon>();
  if (ids.length === 0) return map;
  const rows = await db.getAllAsync<{
    id: string;
    name: string;
    icon: string | null;
  }>(
    `SELECT id, name, icon FROM subcategories
     WHERE user_id = ? AND id IN (${placeholders(ids)})`,
    userId,
    ...ids,
  );
  for (const r of rows) map.set(r.id, { name: r.name, icon: r.icon });
  return map;
}

export async function loadPaymentModeNameMap(
  db: AppDatabase,
  userId: string,
  ids: string[],
): Promise<Map<string, string>> {
  const map = new Map<string, string>();
  if (ids.length === 0) return map;
  const rows = await db.getAllAsync<{ id: string; name: string }>(
    `SELECT id, name FROM payment_modes
     WHERE user_id = ? AND id IN (${placeholders(ids)})`,
    userId,
    ...ids,
  );
  for (const r of rows) map.set(r.id, r.name);
  return map;
}

export async function loadPayeeNameMap(
  db: AppDatabase,
  userId: string,
  ids: string[],
): Promise<Map<string, string>> {
  const map = new Map<string, string>();
  if (ids.length === 0) return map;
  const rows = await db.getAllAsync<{ id: string; name: string }>(
    `SELECT id, name FROM payees
     WHERE user_id = ? AND id IN (${placeholders(ids)})`,
    userId,
    ...ids,
  );
  for (const r of rows) map.set(r.id, r.name);
  return map;
}

export async function loadTagNameMap(
  db: AppDatabase,
  userId: string,
  ids: string[],
): Promise<Map<string, string>> {
  const map = new Map<string, string>();
  if (ids.length === 0) return map;
  const rows = await db.getAllAsync<{ id: string; name: string }>(
    `SELECT id, name FROM tags
     WHERE user_id = ? AND id IN (${placeholders(ids)})`,
    userId,
    ...ids,
  );
  for (const r of rows) map.set(r.id, r.name);
  return map;
}
