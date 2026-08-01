/**
 * master_scope_settings — Global vs Account-wise per master type (PRD §12.8 / ticket 06).
 */

import {
  MASTER_TYPES,
  type MasterScope,
  type MasterType,
} from '@/domain/masters';

import type { AppDatabase } from './dbWrite';
import { nowIso } from './ids';

export type MasterScopeSetting = {
  id: string;
  userId: string;
  masterType: MasterType;
  scope: MasterScope;
  updatedAt: string;
};

type DbRow = {
  id: string;
  user_id: string;
  master_type: MasterType;
  scope: MasterScope;
  updated_at: string;
};

function mapRow(row: DbRow): MasterScopeSetting {
  return {
    id: row.id,
    userId: row.user_id,
    masterType: row.master_type,
    scope: row.scope,
    updatedAt: row.updated_at,
  };
}

export async function listMasterScopes(
  db: AppDatabase,
  userId: string,
): Promise<MasterScopeSetting[]> {
  const rows = await db.getAllAsync<DbRow>(
    `SELECT id, user_id, master_type, scope, updated_at
     FROM master_scope_settings
     WHERE user_id = ?
     ORDER BY master_type ASC`,
    userId,
  );
  return rows.map(mapRow);
}

/** Map master_type → scope (missing types default to global). */
export async function getMasterScopeMap(
  db: AppDatabase,
  userId: string,
): Promise<Record<MasterType, MasterScope>> {
  const map = Object.fromEntries(
    MASTER_TYPES.map((t) => [t, 'global' as MasterScope]),
  ) as Record<MasterType, MasterScope>;
  const rows = await listMasterScopes(db, userId);
  for (const row of rows) {
    map[row.masterType] = row.scope;
  }
  return map;
}

export async function getMasterScope(
  db: AppDatabase,
  userId: string,
  masterType: MasterType,
): Promise<MasterScope> {
  const row = await db.getFirstAsync<DbRow>(
    `SELECT id, user_id, master_type, scope, updated_at
     FROM master_scope_settings
     WHERE user_id = ? AND master_type = ?`,
    userId,
    masterType,
  );
  return row?.scope ?? 'global';
}

/** Update scope flag only — callers run conversion first when needed. */
export async function setMasterScopeRow(
  db: AppDatabase,
  userId: string,
  masterType: MasterType,
  scope: MasterScope,
): Promise<void> {
  const now = nowIso();
  const result = await db.runAsync(
    `UPDATE master_scope_settings
     SET scope = ?, updated_at = ?
     WHERE user_id = ? AND master_type = ?`,
    scope,
    now,
    userId,
    masterType,
  );
  if (result.changes === 0) {
    throw new Error(`Master scope setting missing for ${masterType}.`);
  }
}

export type { MasterScope, MasterType };
