/**
 * Load live summary + serialize `.embackup` JSON payload (ticket 15).
 */

import type { AppDatabase } from '@/storage/local';
import { SCHEMA_VERSION } from '@/storage/local';
import { runDbReadSnapshot } from '@/storage/local/dbWrite';

import { computeCountsFromTables } from './summary';
import { selectSqlForBackupTable } from './tableColumns';
import {
  BACKUP_TABLE_KEYS,
  FULL_BACKUP_FORMAT_VERSION,
  type BackupTableRows,
  type FullBackupCounts,
  type FullBackupFileV1,
} from './types';

async function loadTable(
  db: AppDatabase,
  table: string,
  userId: string,
): Promise<Record<string, unknown>[]> {
  const sql = selectSqlForBackupTable(table as (typeof BACKUP_TABLE_KEYS)[number]);
  return db.getAllAsync<Record<string, unknown>>(sql, userId);
}

export async function loadBackupTables(
  db: AppDatabase,
  userId: string,
): Promise<BackupTableRows> {
  return runDbReadSnapshot(db, async () => {
    const tables: BackupTableRows = {};
    for (const key of BACKUP_TABLE_KEYS) {
      tables[key] = await loadTable(db, key, userId);
    }
    return tables;
  });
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
    formatVersion: FULL_BACKUP_FORMAT_VERSION,
    schemaVersion: SCHEMA_VERSION,
    exportedAt: exportedAt.toISOString(),
    counts,
    tables,
  };
}

export function stringifyBackup(file: FullBackupFileV1): string {
  return JSON.stringify(file);
}
