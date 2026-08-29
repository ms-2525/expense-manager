/**
 * Load live summary + serialize `.embackup` JSON payload (ticket 15).
 */

import type { AppDatabase } from '@/storage/local';
import { SCHEMA_VERSION } from '@/storage/local';

import { computeCountsFromTables } from './summary';
import { BACKUP_TABLE_KEYS, type BackupTableRows, type FullBackupCounts, type FullBackupFileV1 } from './types';

async function loadTable(
  db: AppDatabase,
  table: string,
  userId: string,
): Promise<Record<string, unknown>[]> {
  if (table === 'user_profile') {
    const rows = await db.getAllAsync<Record<string, unknown>>(
      `SELECT * FROM user_profile WHERE id = ?`,
      userId,
    );
    return rows;
  }
  return db.getAllAsync<Record<string, unknown>>(
    `SELECT * FROM ${table} WHERE user_id = ?`,
    userId,
  );
}

export async function loadBackupTables(
  db: AppDatabase,
  userId: string,
): Promise<BackupTableRows> {
  const tables: BackupTableRows = {};
  for (const key of BACKUP_TABLE_KEYS) {
    tables[key] = await loadTable(db, key, userId);
  }
  return tables;
}

export async function buildBackupSummary(
  db: AppDatabase,
  userId: string,
): Promise<FullBackupCounts> {
  const tables = await loadBackupTables(db, userId);
  return computeCountsFromTables(tables);
}

export async function serializeBackup(
  db: AppDatabase,
  userId: string,
  exportedAt: Date = new Date(),
): Promise<FullBackupFileV1> {
  const tables = await loadBackupTables(db, userId);
  const profile = tables.user_profile?.[0];
  if (profile) {
    // Never write the PIN hash into the shareable file. Restore also nulls it.
    tables.user_profile = [{ ...profile, pin_hash: null }];
  }
  const counts = computeCountsFromTables(tables);
  return {
    formatVersion: 1,
    schemaVersion: SCHEMA_VERSION,
    exportedAt: exportedAt.toISOString(),
    counts,
    tables,
  };
}

export function stringifyBackup(file: FullBackupFileV1): string {
  return JSON.stringify(file);
}
