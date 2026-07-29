import * as SQLite from 'expo-sqlite';

import type { DataMode } from '@/storage/mode/dataMode';

import { DATABASE_NAME, getCreateStatements, SCHEMA_VERSION } from './schema';
import { buildSeedPlan } from './seed';

export type AppDatabase = SQLite.SQLiteDatabase;

let dbPromise: Promise<AppDatabase> | null = null;

export function openAppDatabase(): Promise<AppDatabase> {
  if (!dbPromise) {
    dbPromise = SQLite.openDatabaseAsync(DATABASE_NAME);
  }
  return dbPromise;
}

/** Test helper — force a fresh connection handle next open. */
export function resetDatabaseHandle(): void {
  dbPromise = null;
}

/**
 * Create all §27 tables/indexes if missing and record schema version.
 * Safe to call on every launch (CREATE IF NOT EXISTS).
 */
export async function applySchema(db: AppDatabase): Promise<void> {
  await db.execAsync('PRAGMA foreign_keys = ON;');

  for (const sql of getCreateStatements()) {
    await db.execAsync(sql);
  }

  const row = await db.getFirstAsync<{ version: number }>(
    'SELECT version FROM schema_migrations ORDER BY version DESC LIMIT 1',
  );

  if (!row || row.version < SCHEMA_VERSION) {
    await db.runAsync(
      'INSERT OR REPLACE INTO schema_migrations (version, applied_at) VALUES (?, ?)',
      SCHEMA_VERSION,
      new Date().toISOString(),
    );
  }
}

export async function ensureSeeded(
  db: AppDatabase,
  dataMode: DataMode,
): Promise<{ userId: string; seeded: boolean }> {
  const existing = await db.getFirstAsync<{ id: string; data_mode: string }>(
    'SELECT id, data_mode FROM user_profile LIMIT 1',
  );

  if (existing) {
    if (existing.data_mode !== dataMode) {
      await db.runAsync(
        'UPDATE user_profile SET data_mode = ?, updated_at = ? WHERE id = ?',
        dataMode,
        new Date().toISOString(),
        existing.id,
      );
    }
    return { userId: existing.id, seeded: false };
  }

  const plan = buildSeedPlan(dataMode);
  await db.withTransactionAsync(async () => {
    for (const step of plan.statements) {
      await db.runAsync(step.sql, ...step.params);
    }
  });

  return { userId: plan.userId, seeded: true };
}

/**
 * Open DB, create §27 tables if needed, seed profile/scopes/Others when empty.
 * Call after onboarding mode is known.
 */
export async function initializeLocalDatabase(dataMode: DataMode): Promise<{
  db: AppDatabase;
  userId: string;
  seeded: boolean;
}> {
  const db = await openAppDatabase();
  await applySchema(db);
  const { userId, seeded } = await ensureSeeded(db, dataMode);
  return { db, userId, seeded };
}

export async function listTables(db: AppDatabase): Promise<string[]> {
  const rows = await db.getAllAsync<{ name: string }>(
    `SELECT name FROM sqlite_master
     WHERE type = 'table' AND name NOT LIKE 'sqlite_%'
     ORDER BY name`,
  );
  return rows.map((r) => r.name);
}

export async function tableColumns(
  db: AppDatabase,
  table: string,
): Promise<string[]> {
  const rows = await db.getAllAsync<{ name: string }>(
    `PRAGMA table_info(${table})`,
  );
  return rows.map((r) => r.name);
}
