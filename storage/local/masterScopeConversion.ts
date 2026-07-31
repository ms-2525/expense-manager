/**
 * Master scope conversions Global ↔ Individual (PRD §12.8 / ticket 06).
 * Runs in one transaction; failures roll back (no silent partial conversion).
 *
 * Cashback rates: clone/merge rows only — txs store percent_bp, not a rate FK.
 */

import {
  cashbackRateIdentityKey,
  categoryIdentityKey,
  nameIdentityKey,
  pickMergeSurvivors,
  subcategoryIdentityKey,
  type MasterScope,
  type MasterType,
} from '@/domain/masters';

import { listAccounts } from './accounts';
import type { AppDatabase } from './dbWrite';
import { runDbWrite, withDbTransaction } from './dbWrite';
import { newId, nowIso } from './ids';
import { getMasterScope, setMasterScopeRow } from './masterScope';

type IdMap = Map<string, string>; // oldId → newId (per account when cloning)

function ownerAccountSql(alias = 't'): string {
  // Expense/transfer → outflow; income → inflow (PRD §12.8).
  return `CASE WHEN ${alias}.type = 'income' THEN ${alias}.inflow_account_id ELSE ${alias}.outflow_account_id END`;
}

async function countGlobalSimple(
  db: AppDatabase,
  userId: string,
  table: string,
): Promise<number> {
  const row = await db.getFirstAsync<{ c: number }>(
    `SELECT COUNT(*) AS c FROM ${table}
     WHERE user_id = ? AND account_id IS NULL`,
    userId,
  );
  return row?.c ?? 0;
}

async function countIndividualSimple(
  db: AppDatabase,
  userId: string,
  table: string,
): Promise<number> {
  const row = await db.getFirstAsync<{ c: number }>(
    `SELECT COUNT(*) AS c FROM ${table}
     WHERE user_id = ? AND account_id IS NOT NULL`,
    userId,
  );
  return row?.c ?? 0;
}

/** Preview counts for warning dialogs (before convert). */
export async function getScopeConversionPreview(
  db: AppDatabase,
  userId: string,
  masterType: MasterType,
): Promise<{ accountCount: number; masterCount: number }> {
  const accounts = await listAccounts(db, userId);
  const accountCount = accounts.length;
  let masterCount = 0;
  switch (masterType) {
    case 'category':
      masterCount = await countGlobalSimple(db, userId, 'categories');
      break;
    case 'subcategory':
      masterCount = await countGlobalSimple(db, userId, 'subcategories');
      break;
    case 'payment_mode':
      masterCount = await countGlobalSimple(db, userId, 'payment_modes');
      break;
    case 'tag':
      masterCount = await countGlobalSimple(db, userId, 'tags');
      break;
    case 'payee':
      masterCount = await countGlobalSimple(db, userId, 'payees');
      break;
    case 'cashback_rate':
      masterCount = await countGlobalSimple(db, userId, 'cashback_rates');
      break;
  }
  // For Individual→Global preview, count individual rows when already individual.
  const current = await getMasterScope(db, userId, masterType);
  if (current === 'individual') {
    switch (masterType) {
      case 'category':
        masterCount = await countIndividualSimple(db, userId, 'categories');
        break;
      case 'subcategory':
        masterCount = await countIndividualSimple(db, userId, 'subcategories');
        break;
      case 'payment_mode':
        masterCount = await countIndividualSimple(db, userId, 'payment_modes');
        break;
      case 'tag':
        masterCount = await countIndividualSimple(db, userId, 'tags');
        break;
      case 'payee':
        masterCount = await countIndividualSimple(db, userId, 'payees');
        break;
      case 'cashback_rate':
        masterCount = await countIndividualSimple(db, userId, 'cashback_rates');
        break;
    }
  }
  return { accountCount, masterCount };
}

/**
 * Convert one master type to the target scope.
 * No-op if already at target. Throws on failure (caller shows error).
 */
export async function convertMasterScope(
  db: AppDatabase,
  userId: string,
  masterType: MasterType,
  targetScope: MasterScope,
): Promise<void> {
  const current = await getMasterScope(db, userId, masterType);
  if (current === targetScope) return;

  await runDbWrite(async () => {
    await withDbTransaction(db, async () => {
      if (targetScope === 'individual') {
        await convertGlobalToIndividual(db, userId, masterType);
      } else {
        await convertIndividualToGlobal(db, userId, masterType);
      }
      await setMasterScopeRow(db, userId, masterType, targetScope);
    });
  });
}

async function convertGlobalToIndividual(
  db: AppDatabase,
  userId: string,
  masterType: MasterType,
): Promise<void> {
  const accounts = await listAccounts(db, userId);
  if (accounts.length === 0) {
    // No accounts: just flip flag; lists stay empty until accounts exist.
    return;
  }

  switch (masterType) {
    case 'tag':
      await cloneSimpleNameMaster(db, userId, accounts.map((a) => a.id), {
        table: 'tags',
        hasIcon: false,
        fkColumn: null,
        isTag: true,
      });
      break;
    case 'payee':
      await cloneSimpleNameMaster(db, userId, accounts.map((a) => a.id), {
        table: 'payees',
        hasIcon: true,
        fkColumn: 'payee_id',
        isTag: false,
      });
      break;
    case 'payment_mode':
      await cloneSimpleNameMaster(db, userId, accounts.map((a) => a.id), {
        table: 'payment_modes',
        hasIcon: true,
        fkColumn: 'payment_mode_id',
        isTag: false,
      });
      break;
    case 'cashback_rate':
      await cloneCashbackRates(db, userId, accounts.map((a) => a.id));
      break;
    case 'category':
      await cloneCategoriesAndSubs(db, userId, accounts.map((a) => a.id));
      break;
    case 'subcategory':
      await cloneSubcategoriesOnly(db, userId, accounts.map((a) => a.id));
      break;
    default: {
      const _exhaustive: never = masterType;
      throw new Error(`Unknown master type: ${_exhaustive}`);
    }
  }
}

type SimpleCloneConfig = {
  table: 'tags' | 'payees' | 'payment_modes';
  hasIcon: boolean;
  fkColumn: 'payee_id' | 'payment_mode_id' | null;
  isTag: boolean;
};

async function cloneSimpleNameMaster(
  db: AppDatabase,
  userId: string,
  accountIds: string[],
  config: SimpleCloneConfig,
): Promise<void> {
  const now = nowIso();
  const selectCols = config.hasIcon
    ? 'id, name, icon, sort_order'
    : 'id, name, sort_order';
  type Row = {
    id: string;
    name: string;
    icon?: string | null;
    sort_order: number;
  };
  const globals = await db.getAllAsync<Row>(
    `SELECT ${selectCols} FROM ${config.table}
     WHERE user_id = ? AND account_id IS NULL
     ORDER BY sort_order ASC, lower(name) ASC`,
    userId,
  );

  /** globalId → accountId → cloneId */
  const clones = new Map<string, Map<string, string>>();

  for (const accountId of accountIds) {
    for (const g of globals) {
      const newIdVal = newId();
      if (!clones.has(g.id)) clones.set(g.id, new Map());
      clones.get(g.id)!.set(accountId, newIdVal);

      if (config.hasIcon) {
        await db.runAsync(
          `INSERT INTO ${config.table} (
            id, user_id, name, account_id, icon, sort_order, created_at, updated_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
          newIdVal,
          userId,
          g.name,
          accountId,
          g.icon ?? null,
          g.sort_order,
          now,
          now,
        );
      } else {
        await db.runAsync(
          `INSERT INTO ${config.table} (
            id, user_id, name, account_id, sort_order, created_at, updated_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?)`,
          newIdVal,
          userId,
          g.name,
          accountId,
          g.sort_order,
          now,
          now,
        );
      }
    }
  }

  // Re-point FKs per owning account
  if (config.isTag) {
    const links = await db.getAllAsync<{
      transaction_id: string;
      tag_id: string;
      owner: string | null;
    }>(
      `SELECT tt.transaction_id, tt.tag_id, ${ownerAccountSql('t')} AS owner
       FROM transaction_tags tt
       INNER JOIN transactions t ON t.id = tt.transaction_id AND t.user_id = tt.user_id
       WHERE tt.user_id = ?`,
      userId,
    );
    for (const link of links) {
      if (!link.owner) continue;
      const cloneId = clones.get(link.tag_id)?.get(link.owner);
      if (!cloneId || cloneId === link.tag_id) continue;
      await db.runAsync(
        `UPDATE transaction_tags SET tag_id = ?
         WHERE user_id = ? AND transaction_id = ? AND tag_id = ?`,
        cloneId,
        userId,
        link.transaction_id,
        link.tag_id,
      );
    }
  } else if (config.fkColumn) {
    const txs = await db.getAllAsync<{
      id: string;
      fk: string | null;
      owner: string | null;
    }>(
      `SELECT id, ${config.fkColumn} AS fk, ${ownerAccountSql()} AS owner
       FROM transactions
       WHERE user_id = ? AND ${config.fkColumn} IS NOT NULL`,
      userId,
    );
    for (const tx of txs) {
      if (!tx.fk || !tx.owner) continue;
      const cloneId = clones.get(tx.fk)?.get(tx.owner);
      if (!cloneId) continue;
      await db.runAsync(
        `UPDATE transactions SET ${config.fkColumn} = ?, updated_at = ?
         WHERE user_id = ? AND id = ?`,
        cloneId,
        now,
        userId,
        tx.id,
      );
    }
    // recurring
    const recs = await db.getAllAsync<{
      id: string;
      fk: string | null;
      owner: string | null;
    }>(
      `SELECT id, ${config.fkColumn} AS fk,
         CASE WHEN type = 'income' THEN inflow_account_id ELSE outflow_account_id END AS owner
       FROM recurring_templates
       WHERE user_id = ? AND ${config.fkColumn} IS NOT NULL`,
      userId,
    );
    for (const r of recs) {
      if (!r.fk || !r.owner) continue;
      const cloneId = clones.get(r.fk)?.get(r.owner);
      if (!cloneId) continue;
      await db.runAsync(
        `UPDATE recurring_templates SET ${config.fkColumn} = ?, updated_at = ?
         WHERE user_id = ? AND id = ?`,
        cloneId,
        now,
        userId,
        r.id,
      );
    }
  }

  // Delete globals
  await db.runAsync(
    `DELETE FROM ${config.table} WHERE user_id = ? AND account_id IS NULL`,
    userId,
  );
}

async function cloneCashbackRates(
  db: AppDatabase,
  userId: string,
  accountIds: string[],
): Promise<void> {
  const now = nowIso();
  const globals = await db.getAllAsync<{
    id: string;
    percent_bp: number;
    sort_order: number;
  }>(
    `SELECT id, percent_bp, sort_order FROM cashback_rates
     WHERE user_id = ? AND account_id IS NULL
     ORDER BY sort_order ASC, percent_bp ASC`,
    userId,
  );

  for (const accountId of accountIds) {
    for (const g of globals) {
      await db.runAsync(
        `INSERT INTO cashback_rates (
          id, user_id, percent_bp, account_id, sort_order, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?)`,
        newId(),
        userId,
        g.percent_bp,
        accountId,
        g.sort_order,
        now,
        now,
      );
    }
  }

  // No tx FK rewrite for cashback.
  await db.runAsync(
    `DELETE FROM cashback_rates WHERE user_id = ? AND account_id IS NULL`,
    userId,
  );
}

async function cloneCategoriesAndSubs(
  db: AppDatabase,
  userId: string,
  accountIds: string[],
): Promise<void> {
  const now = nowIso();
  type CatRow = {
    id: string;
    name: string;
    kind: string;
    is_system: number;
    icon: string | null;
    sort_order: number;
  };
  type SubRow = {
    id: string;
    category_id: string;
    name: string;
    icon: string | null;
    sort_order: number;
  };

  const globals = await db.getAllAsync<CatRow>(
    `SELECT id, name, kind, is_system, icon, sort_order FROM categories
     WHERE user_id = ? AND account_id IS NULL
     ORDER BY sort_order ASC, lower(name) ASC`,
    userId,
  );
  const globalSubs = await db.getAllAsync<SubRow>(
    `SELECT id, category_id, name, icon, sort_order FROM subcategories
     WHERE user_id = ? AND account_id IS NULL`,
    userId,
  );

  /** globalCatId → accountId → cloneCatId */
  const catClones = new Map<string, Map<string, string>>();
  /** globalSubId → accountId → cloneSubId */
  const subClones = new Map<string, Map<string, string>>();

  for (const accountId of accountIds) {
    for (const g of globals) {
      const newCatId = newId();
      if (!catClones.has(g.id)) catClones.set(g.id, new Map());
      catClones.get(g.id)!.set(accountId, newCatId);
      await db.runAsync(
        `INSERT INTO categories (
          id, user_id, name, kind, account_id, is_system, icon, sort_order,
          created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        newCatId,
        userId,
        g.name,
        g.kind,
        accountId,
        g.is_system,
        g.icon,
        g.sort_order,
        now,
        now,
      );
    }
    for (const s of globalSubs) {
      const parentClone = catClones.get(s.category_id)?.get(accountId);
      if (!parentClone) continue;
      const newSubId = newId();
      if (!subClones.has(s.id)) subClones.set(s.id, new Map());
      subClones.get(s.id)!.set(accountId, newSubId);
      await db.runAsync(
        `INSERT INTO subcategories (
          id, user_id, category_id, name, account_id, icon, sort_order,
          created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        newSubId,
        userId,
        parentClone,
        s.name,
        accountId,
        s.icon,
        s.sort_order,
        now,
        now,
      );
    }
  }

  // Re-point transactions category_id / subcategory_id
  const txs = await db.getAllAsync<{
    id: string;
    category_id: string | null;
    subcategory_id: string | null;
    owner: string | null;
  }>(
    `SELECT id, category_id, subcategory_id, ${ownerAccountSql()} AS owner
     FROM transactions
     WHERE user_id = ? AND (category_id IS NOT NULL OR subcategory_id IS NOT NULL)`,
    userId,
  );
  for (const tx of txs) {
    if (!tx.owner) continue;
    let nextCat = tx.category_id;
    let nextSub = tx.subcategory_id;
    if (tx.category_id) {
      nextCat = catClones.get(tx.category_id)?.get(tx.owner) ?? tx.category_id;
    }
    if (tx.subcategory_id) {
      nextSub =
        subClones.get(tx.subcategory_id)?.get(tx.owner) ?? tx.subcategory_id;
    }
    if (nextCat === tx.category_id && nextSub === tx.subcategory_id) continue;
    await db.runAsync(
      `UPDATE transactions
       SET category_id = ?, subcategory_id = ?, updated_at = ?
       WHERE user_id = ? AND id = ?`,
      nextCat,
      nextSub,
      now,
      userId,
      tx.id,
    );
  }

  const recs = await db.getAllAsync<{
    id: string;
    category_id: string | null;
    subcategory_id: string | null;
    owner: string | null;
  }>(
    `SELECT id, category_id, subcategory_id,
       CASE WHEN type = 'income' THEN inflow_account_id ELSE outflow_account_id END AS owner
     FROM recurring_templates
     WHERE user_id = ? AND (category_id IS NOT NULL OR subcategory_id IS NOT NULL)`,
    userId,
  );
  for (const r of recs) {
    if (!r.owner) continue;
    let nextCat = r.category_id;
    let nextSub = r.subcategory_id;
    if (r.category_id) {
      nextCat = catClones.get(r.category_id)?.get(r.owner) ?? r.category_id;
    }
    if (r.subcategory_id) {
      nextSub =
        subClones.get(r.subcategory_id)?.get(r.owner) ?? r.subcategory_id;
    }
    if (nextCat === r.category_id && nextSub === r.subcategory_id) continue;
    await db.runAsync(
      `UPDATE recurring_templates
       SET category_id = ?, subcategory_id = ?, updated_at = ?
       WHERE user_id = ? AND id = ?`,
      nextCat,
      nextSub,
      now,
      userId,
      r.id,
    );
  }

  // Delete global subs first, then categories
  await db.runAsync(
    `DELETE FROM subcategories WHERE user_id = ? AND account_id IS NULL`,
    userId,
  );
  await db.runAsync(
    `DELETE FROM categories WHERE user_id = ? AND account_id IS NULL`,
    userId,
  );

  // If subcategory scope is still Global in settings, data is now per-account.
  // Leave the subcategory scope flag alone — manage UI uses parent account path
  // when categories are Individual (Option A).
}

/** Subcategory-only G→I: parents stay global; clone subs per account under same parent. */
async function cloneSubcategoriesOnly(
  db: AppDatabase,
  userId: string,
  accountIds: string[],
): Promise<void> {
  const now = nowIso();
  type SubRow = {
    id: string;
    category_id: string;
    name: string;
    icon: string | null;
    sort_order: number;
  };
  const globals = await db.getAllAsync<SubRow>(
    `SELECT id, category_id, name, icon, sort_order FROM subcategories
     WHERE user_id = ? AND account_id IS NULL`,
    userId,
  );

  const subClones = new Map<string, Map<string, string>>();

  for (const accountId of accountIds) {
    for (const s of globals) {
      const newSubId = newId();
      if (!subClones.has(s.id)) subClones.set(s.id, new Map());
      subClones.get(s.id)!.set(accountId, newSubId);
      await db.runAsync(
        `INSERT INTO subcategories (
          id, user_id, category_id, name, account_id, icon, sort_order,
          created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        newSubId,
        userId,
        s.category_id,
        s.name,
        accountId,
        s.icon,
        s.sort_order,
        now,
        now,
      );
    }
  }

  const txs = await db.getAllAsync<{
    id: string;
    subcategory_id: string | null;
    owner: string | null;
  }>(
    `SELECT id, subcategory_id, ${ownerAccountSql()} AS owner
     FROM transactions
     WHERE user_id = ? AND subcategory_id IS NOT NULL`,
    userId,
  );
  for (const tx of txs) {
    if (!tx.subcategory_id || !tx.owner) continue;
    const cloneId = subClones.get(tx.subcategory_id)?.get(tx.owner);
    if (!cloneId) continue;
    await db.runAsync(
      `UPDATE transactions SET subcategory_id = ?, updated_at = ?
       WHERE user_id = ? AND id = ?`,
      cloneId,
      now,
      userId,
      tx.id,
    );
  }

  const recs = await db.getAllAsync<{
    id: string;
    subcategory_id: string | null;
    owner: string | null;
  }>(
    `SELECT id, subcategory_id,
       CASE WHEN type = 'income' THEN inflow_account_id ELSE outflow_account_id END AS owner
     FROM recurring_templates
     WHERE user_id = ? AND subcategory_id IS NOT NULL`,
    userId,
  );
  for (const r of recs) {
    if (!r.subcategory_id || !r.owner) continue;
    const cloneId = subClones.get(r.subcategory_id)?.get(r.owner);
    if (!cloneId) continue;
    await db.runAsync(
      `UPDATE recurring_templates SET subcategory_id = ?, updated_at = ?
       WHERE user_id = ? AND id = ?`,
      cloneId,
      now,
      userId,
      r.id,
    );
  }

  await db.runAsync(
    `DELETE FROM subcategories WHERE user_id = ? AND account_id IS NULL`,
    userId,
  );
}

// ─── Individual → Global ───────────────────────────────────────────────────

async function convertIndividualToGlobal(
  db: AppDatabase,
  userId: string,
  masterType: MasterType,
): Promise<void> {
  switch (masterType) {
    case 'tag':
      await mergeSimpleNameMaster(db, userId, {
        table: 'tags',
        hasIcon: false,
        fkColumn: null,
        isTag: true,
      });
      break;
    case 'payee':
      await mergeSimpleNameMaster(db, userId, {
        table: 'payees',
        hasIcon: true,
        fkColumn: 'payee_id',
        isTag: false,
      });
      break;
    case 'payment_mode':
      await mergeSimpleNameMaster(db, userId, {
        table: 'payment_modes',
        hasIcon: true,
        fkColumn: 'payment_mode_id',
        isTag: false,
      });
      break;
    case 'cashback_rate':
      await mergeCashbackRates(db, userId);
      break;
    case 'category':
      await mergeCategoriesAndSubs(db, userId);
      break;
    case 'subcategory':
      await mergeSubcategoriesOnly(db, userId);
      break;
    default: {
      const _exhaustive: never = masterType;
      throw new Error(`Unknown master type: ${_exhaustive}`);
    }
  }
}

async function mergeSimpleNameMaster(
  db: AppDatabase,
  userId: string,
  config: SimpleCloneConfig,
): Promise<void> {
  const now = nowIso();
  const selectCols = config.hasIcon
    ? 'id, name, icon, sort_order, account_id'
    : 'id, name, sort_order, account_id';
  type Row = {
    id: string;
    name: string;
    icon?: string | null;
    sort_order: number;
    account_id: string | null;
  };
  const individuals = await db.getAllAsync<Row>(
    `SELECT ${selectCols} FROM ${config.table}
     WHERE user_id = ? AND account_id IS NOT NULL
     ORDER BY account_id ASC, sort_order ASC, lower(name) ASC`,
    userId,
  );

  const withKeys = individuals.map((r) => ({
    id: r.id,
    identityKey: nameIdentityKey(r.name),
    row: r,
  }));
  const remaps = pickMergeSurvivors(
    withKeys.map((x) => ({ id: x.id, identityKey: x.identityKey })),
  );

  // Promote survivors to global (account_id null), dense sort by first-seen order
  const survivorIds = new Set(
    [...remaps.values()].filter((v, i, arr) => arr.indexOf(v) === i),
  );
  let sort = 0;
  const orderedSurvivors: string[] = [];
  for (const item of withKeys) {
    if (remaps.get(item.id) === item.id && !orderedSurvivors.includes(item.id)) {
      orderedSurvivors.push(item.id);
    }
  }
  for (const sid of orderedSurvivors) {
    if (config.hasIcon) {
      await db.runAsync(
        `UPDATE ${config.table}
         SET account_id = NULL, sort_order = ?, updated_at = ?
         WHERE user_id = ? AND id = ?`,
        sort++,
        now,
        userId,
        sid,
      );
    } else {
      await db.runAsync(
        `UPDATE ${config.table}
         SET account_id = NULL, sort_order = ?, updated_at = ?
         WHERE user_id = ? AND id = ?`,
        sort++,
        now,
        userId,
        sid,
      );
    }
  }

  // Re-point FKs to survivors
  if (config.isTag) {
    for (const [oldId, survivorId] of remaps) {
      if (oldId === survivorId) continue;
      // Avoid unique (transaction_id, tag_id) collisions: delete if survivor already linked
      await db.runAsync(
        `DELETE FROM transaction_tags
         WHERE user_id = ? AND tag_id = ?
           AND transaction_id IN (
             SELECT transaction_id FROM transaction_tags
             WHERE user_id = ? AND tag_id = ?
           )`,
        userId,
        oldId,
        userId,
        survivorId,
      );
      await db.runAsync(
        `UPDATE transaction_tags SET tag_id = ?
         WHERE user_id = ? AND tag_id = ?`,
        survivorId,
        userId,
        oldId,
      );
    }
  } else if (config.fkColumn) {
    for (const [oldId, survivorId] of remaps) {
      if (oldId === survivorId) continue;
      await db.runAsync(
        `UPDATE transactions SET ${config.fkColumn} = ?, updated_at = ?
         WHERE user_id = ? AND ${config.fkColumn} = ?`,
        survivorId,
        now,
        userId,
        oldId,
      );
      await db.runAsync(
        `UPDATE recurring_templates SET ${config.fkColumn} = ?, updated_at = ?
         WHERE user_id = ? AND ${config.fkColumn} = ?`,
        survivorId,
        now,
        userId,
        oldId,
      );
    }
  }

  // Delete non-survivors
  for (const [oldId, survivorId] of remaps) {
    if (oldId === survivorId) continue;
    await db.runAsync(
      `DELETE FROM ${config.table} WHERE user_id = ? AND id = ?`,
      userId,
      oldId,
    );
  }

  // Any leftover individual rows (shouldn't happen) delete
  await db.runAsync(
    `DELETE FROM ${config.table} WHERE user_id = ? AND account_id IS NOT NULL`,
    userId,
  );

  void survivorIds;
}

async function mergeCashbackRates(
  db: AppDatabase,
  userId: string,
): Promise<void> {
  const now = nowIso();
  const rows = await db.getAllAsync<{
    id: string;
    percent_bp: number;
    sort_order: number;
    account_id: string | null;
  }>(
    `SELECT id, percent_bp, sort_order, account_id FROM cashback_rates
     WHERE user_id = ? AND account_id IS NOT NULL
     ORDER BY account_id ASC, sort_order ASC, percent_bp ASC`,
    userId,
  );

  const remaps = pickMergeSurvivors(
    rows.map((r) => ({
      id: r.id,
      identityKey: cashbackRateIdentityKey(r.percent_bp),
    })),
  );

  const orderedSurvivors: string[] = [];
  for (const r of rows) {
    if (remaps.get(r.id) === r.id && !orderedSurvivors.includes(r.id)) {
      orderedSurvivors.push(r.id);
    }
  }
  let sort = 0;
  for (const sid of orderedSurvivors) {
    await db.runAsync(
      `UPDATE cashback_rates
       SET account_id = NULL, sort_order = ?, updated_at = ?
       WHERE user_id = ? AND id = ?`,
      sort++,
      now,
      userId,
      sid,
    );
  }

  for (const [oldId, survivorId] of remaps) {
    if (oldId === survivorId) continue;
    await db.runAsync(
      `DELETE FROM cashback_rates WHERE user_id = ? AND id = ?`,
      userId,
      oldId,
    );
  }
  await db.runAsync(
    `DELETE FROM cashback_rates WHERE user_id = ? AND account_id IS NOT NULL`,
    userId,
  );
}

async function mergeCategoriesAndSubs(
  db: AppDatabase,
  userId: string,
): Promise<void> {
  const now = nowIso();
  type CatRow = {
    id: string;
    name: string;
    kind: string;
    is_system: number;
    icon: string | null;
    sort_order: number;
    account_id: string | null;
  };
  type SubRow = {
    id: string;
    category_id: string;
    name: string;
    icon: string | null;
    sort_order: number;
    account_id: string | null;
  };

  const cats = await db.getAllAsync<CatRow>(
    `SELECT id, name, kind, is_system, icon, sort_order, account_id
     FROM categories
     WHERE user_id = ? AND account_id IS NOT NULL
     ORDER BY account_id ASC, sort_order ASC, lower(name) ASC`,
    userId,
  );
  const subs = await db.getAllAsync<SubRow>(
    `SELECT id, category_id, name, icon, sort_order, account_id
     FROM subcategories
     WHERE user_id = ? AND account_id IS NOT NULL
     ORDER BY account_id ASC, sort_order ASC, lower(name) ASC`,
    userId,
  );

  const catRemaps = pickMergeSurvivors(
    cats.map((c) => ({
      id: c.id,
      identityKey: categoryIdentityKey(c.kind, c.name),
    })),
  );

  // Map parent identity for subs after cat merge
  const catIdToIdentity = new Map(
    cats.map((c) => [c.id, categoryIdentityKey(c.kind, c.name)]),
  );

  const subRemaps = pickMergeSurvivors(
    subs.map((s) => {
      const parentKey =
        catIdToIdentity.get(s.category_id) ?? `unknown|${s.category_id}`;
      return {
        id: s.id,
        identityKey: subcategoryIdentityKey(parentKey, s.name),
      };
    }),
  );

  // Promote category survivors
  const orderedCatSurvivors: string[] = [];
  for (const c of cats) {
    if (catRemaps.get(c.id) === c.id && !orderedCatSurvivors.includes(c.id)) {
      orderedCatSurvivors.push(c.id);
    }
  }
  let catSort = 0;
  // Prefer system Others first within kind — keep relative order from first account
  for (const sid of orderedCatSurvivors) {
    await db.runAsync(
      `UPDATE categories
       SET account_id = NULL, sort_order = ?, updated_at = ?
       WHERE user_id = ? AND id = ?`,
      catSort++,
      now,
      userId,
      sid,
    );
  }

  // Promote sub survivors with remapped parent
  const orderedSubSurvivors: string[] = [];
  for (const s of subs) {
    if (subRemaps.get(s.id) === s.id && !orderedSubSurvivors.includes(s.id)) {
      orderedSubSurvivors.push(s.id);
    }
  }
  let subSort = 0;
  for (const sid of orderedSubSurvivors) {
    const sub = subs.find((s) => s.id === sid)!;
    const survivorParent =
      catRemaps.get(sub.category_id) ?? sub.category_id;
    await db.runAsync(
      `UPDATE subcategories
       SET account_id = NULL, category_id = ?, sort_order = ?, updated_at = ?
       WHERE user_id = ? AND id = ?`,
      survivorParent,
      subSort++,
      now,
      userId,
      sid,
    );
  }

  // Re-point txs
  for (const [oldId, survivorId] of catRemaps) {
    if (oldId === survivorId) continue;
    await db.runAsync(
      `UPDATE transactions SET category_id = ?, updated_at = ?
       WHERE user_id = ? AND category_id = ?`,
      survivorId,
      now,
      userId,
      oldId,
    );
    await db.runAsync(
      `UPDATE recurring_templates SET category_id = ?, updated_at = ?
       WHERE user_id = ? AND category_id = ?`,
      survivorId,
      now,
      userId,
      oldId,
    );
  }
  for (const [oldId, survivorId] of subRemaps) {
    if (oldId === survivorId) continue;
    await db.runAsync(
      `UPDATE transactions SET subcategory_id = ?, updated_at = ?
       WHERE user_id = ? AND subcategory_id = ?`,
      survivorId,
      now,
      userId,
      oldId,
    );
    await db.runAsync(
      `UPDATE recurring_templates SET subcategory_id = ?, updated_at = ?
       WHERE user_id = ? AND subcategory_id = ?`,
      survivorId,
      now,
      userId,
      oldId,
    );
  }

  // Delete non-survivors (subs first)
  for (const [oldId, survivorId] of subRemaps) {
    if (oldId === survivorId) continue;
    await db.runAsync(
      `DELETE FROM subcategories WHERE user_id = ? AND id = ?`,
      userId,
      oldId,
    );
  }
  for (const [oldId, survivorId] of catRemaps) {
    if (oldId === survivorId) continue;
    await db.runAsync(
      `DELETE FROM subcategories WHERE user_id = ? AND category_id = ?`,
      userId,
      oldId,
    );
    await db.runAsync(
      `DELETE FROM categories WHERE user_id = ? AND id = ?`,
      userId,
      oldId,
    );
  }

  await db.runAsync(
    `DELETE FROM subcategories WHERE user_id = ? AND account_id IS NOT NULL`,
    userId,
  );
  await db.runAsync(
    `DELETE FROM categories WHERE user_id = ? AND account_id IS NOT NULL`,
    userId,
  );
}

async function mergeSubcategoriesOnly(
  db: AppDatabase,
  userId: string,
): Promise<void> {
  const now = nowIso();
  type SubRow = {
    id: string;
    category_id: string;
    name: string;
    icon: string | null;
    sort_order: number;
  };
  const individuals = await db.getAllAsync<SubRow>(
    `SELECT id, category_id, name, icon, sort_order FROM subcategories
     WHERE user_id = ? AND account_id IS NOT NULL
     ORDER BY account_id ASC, sort_order ASC, lower(name) ASC`,
    userId,
  );

  const remaps = pickMergeSurvivors(
    individuals.map((s) => ({
      id: s.id,
      // Parent is still global category id
      identityKey: subcategoryIdentityKey(s.category_id, s.name),
    })),
  );

  const ordered: string[] = [];
  for (const s of individuals) {
    if (remaps.get(s.id) === s.id && !ordered.includes(s.id)) {
      ordered.push(s.id);
    }
  }
  let sort = 0;
  for (const sid of ordered) {
    await db.runAsync(
      `UPDATE subcategories
       SET account_id = NULL, sort_order = ?, updated_at = ?
       WHERE user_id = ? AND id = ?`,
      sort++,
      now,
      userId,
      sid,
    );
  }

  for (const [oldId, survivorId] of remaps) {
    if (oldId === survivorId) continue;
    await db.runAsync(
      `UPDATE transactions SET subcategory_id = ?, updated_at = ?
       WHERE user_id = ? AND subcategory_id = ?`,
      survivorId,
      now,
      userId,
      oldId,
    );
    await db.runAsync(
      `UPDATE recurring_templates SET subcategory_id = ?, updated_at = ?
       WHERE user_id = ? AND subcategory_id = ?`,
      survivorId,
      now,
      userId,
      oldId,
    );
    await db.runAsync(
      `DELETE FROM subcategories WHERE user_id = ? AND id = ?`,
      userId,
      oldId,
    );
  }
  await db.runAsync(
    `DELETE FROM subcategories WHERE user_id = ? AND account_id IS NOT NULL`,
    userId,
  );
}
