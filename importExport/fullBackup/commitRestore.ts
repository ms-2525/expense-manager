/**
 * Atomic full-replace restore from validated `.embackup` (ticket 15).
 */

import type { AppDatabase } from '@/storage/local';
import { runDbWrite, withDbTransaction } from '@/storage/local';

import {
  applyProfileExclusions,
  remapTablesToUserId,
  resolveBackupUserId,
} from './remap';
import {
  DELETE_ORDER,
  INSERT_ORDER,
  TABLE_COLUMNS,
} from './tableColumns';
import type { FullBackupFileV1 } from './types';

function toBindValue(v: unknown): string | number | null {
  if (v === undefined || v === null) return null;
  if (typeof v === 'number' && Number.isFinite(v)) return v;
  if (typeof v === 'boolean') return v ? 1 : 0;
  if (typeof v === 'bigint') return Number(v);
  if (typeof v === 'string') return v;
  return JSON.stringify(v);
}

export async function commitRestore(
  db: AppDatabase,
  deviceUserId: string,
  file: FullBackupFileV1,
): Promise<void> {
  const backupUserId = resolveBackupUserId(file.tables);
  if (!backupUserId) {
    throw new Error('Backup is missing user_profile.');
  }

  let tables = remapTablesToUserId(file.tables, deviceUserId, backupUserId);
  const txnCount = tables.transactions?.length ?? 0;
  const profileRow = tables.user_profile?.[0];
  if (!profileRow) {
    throw new Error('Backup is missing user_profile.');
  }
  tables = {
    ...tables,
    user_profile: [applyProfileExclusions(profileRow, txnCount)],
  };

  await runDbWrite(async () => {
    await withDbTransaction(db, async () => {
      await db.execAsync('PRAGMA foreign_keys = OFF');
      try {
        for (const table of DELETE_ORDER) {
          if (table === 'user_profile') continue;
          await db.runAsync(`DELETE FROM ${table} WHERE user_id = ?`, deviceUserId);
        }

        await updateProfile(db, deviceUserId, tables.user_profile![0]!);

        for (const table of INSERT_ORDER) {
          const rows = tables[table] ?? [];
          const cols = TABLE_COLUMNS[table];
          if (rows.length === 0) continue;
          const placeholders = cols.map(() => '?').join(', ');
          const sql = `INSERT INTO ${table} (${cols.join(', ')}) VALUES (${placeholders})`;
          for (const row of rows) {
            const values = cols.map((c) => toBindValue(row[c]));
            await db.runAsync(sql, ...values);
          }
        }
      } finally {
        await db.execAsync('PRAGMA foreign_keys = ON');
      }
    });
  });
}

async function updateProfile(
  db: AppDatabase,
  deviceUserId: string,
  profile: Record<string, unknown>,
): Promise<void> {
  const cols = TABLE_COLUMNS.user_profile.filter((c) => c !== 'id');
  const assignments = cols.map((c) => `${c} = ?`).join(', ');
  const values = cols.map((c) => toBindValue(profile[c]));
  await db.runAsync(
    `UPDATE user_profile SET ${assignments} WHERE id = ?`,
    ...values,
    deviceUserId,
  );
}
