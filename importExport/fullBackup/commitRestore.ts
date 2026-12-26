/**
 * Atomic full-replace restore from validated `.embackup` (ticket 15).
 *
 * Ledger replace is the commit boundary. Mode-gate sync is best-effort after
 * SQL success — callers must not tell the user “data unchanged” if this
 * function returns (ledger already replaced).
 */

import { canonicalAttachmentStorageKey } from '@/domain/attachments';
import type { AppDatabase } from '@/storage/local';
import {
  clearAllPaints,
  runDbWrite,
  SCHEMA_VERSION,
  withDbTransaction,
} from '@/storage/local';
import {
  setDataMode,
  type DataMode,
} from '@/storage/mode/dataMode';
import { SHOW_DATA_MODE_ONBOARDING } from '@/storage/mode/dataModeFlags';

import {
  assertBackupFileShape,
  validateBackupForRestore,
} from './parseBackup';
import {
  applyProfileExclusions,
  remapTablesToUserId,
  resolveBackupUserId,
} from './remap';
import {
  assertBackupReferentialIntegrity,
  assertForeignKeyCheckResult,
  RESTORE_MISSING_PROFILE_MESSAGE,
} from './restoreIntegrity';
import {
  DELETE_ORDER,
  deleteSqlForRestoreTable,
  INSERT_ORDER,
  orderRowsForInsert,
  RESTORE_COLUMN_DEFAULTS,
  TABLE_COLUMNS,
} from './tableColumns';
import type { BackupTableKey, FullBackupFileV1 } from './types';

function toBindValue(v: unknown): string | number | null {
  if (v === undefined || v === null) return null;
  if (typeof v === 'number' && Number.isFinite(v)) return v;
  if (typeof v === 'boolean') return v ? 1 : 0;
  if (typeof v === 'bigint') return Number(v);
  if (typeof v === 'string') return v;
  return JSON.stringify(v);
}

const ATTACHMENT_STORAGE_KEY_TABLES: ReadonlySet<BackupTableKey> = new Set([
  'transaction_attachments',
  'account_note_attachments',
  'bill_tracker_note_attachments',
]);

/** Bind a cell for restore; fill schema defaults when older backups omit a column. */
function bindRestoreValue(
  table: BackupTableKey,
  column: string,
  raw: unknown,
  row?: Record<string, unknown>,
): string | number | null {
  if (ATTACHMENT_STORAGE_KEY_TABLES.has(table)) {
    if (column === 'id' && typeof raw === 'string') return raw.trim();
    if (column === 'storage_key') {
      const id = typeof row?.id === 'string' ? row.id.trim() : '';
      return canonicalAttachmentStorageKey(id);
    }
  }
  const bound = toBindValue(raw);
  if (bound !== null) return bound;
  if (
    (table === 'transactions' || table === 'recurring_templates') &&
    column === 'cashback_rate_set'
  ) {
    const bp = toBindValue(row?.cashback_percent_bp);
    return typeof bp === 'number' && bp > 0 ? 1 : 0;
  }
  const fallback = RESTORE_COLUMN_DEFAULTS[table]?.[column];
  return fallback === undefined ? null : fallback;
}

function resolveRestoredDataMode(profile: Record<string, unknown>): DataMode {
  // While Online is hidden, always keep the AsyncStorage gate on offline.
  if (!SHOW_DATA_MODE_ONBOARDING) return 'offline';
  return profile.data_mode === 'online' ? 'online' : 'offline';
}

export type CommitRestoreResult = {
  /** SQLite body was replaced successfully. */
  ledgerRestored: true;
  /** AsyncStorage em:data_mode was updated to match profile. */
  modeGateSynced: boolean;
  /** PRAGMA foreign_keys = ON succeeded after the commit. */
  foreignKeysRestored: boolean;
};

export async function commitRestore(
  db: AppDatabase,
  deviceUserId: string,
  file: FullBackupFileV1,
): Promise<CommitRestoreResult> {
  const shaped = assertBackupFileShape(file);
  const gated = validateBackupForRestore(shaped, SCHEMA_VERSION);
  if (!gated.ok) throw new Error(gated.message);

  const backupUserId = resolveBackupUserId(shaped.tables);
  if (!backupUserId) {
    throw new Error(RESTORE_MISSING_PROFILE_MESSAGE);
  }

  let tables = remapTablesToUserId(shaped.tables, deviceUserId, backupUserId);
  const txnCount = tables.transactions?.length ?? 0;
  const profileRow = tables.user_profile?.[0];
  if (!profileRow) {
    throw new Error(RESTORE_MISSING_PROFILE_MESSAGE);
  }
  tables = {
    ...tables,
    user_profile: [applyProfileExclusions(profileRow, txnCount)],
  };

  // Refuse before DELETE so a broken file never replaces the live ledger.
  assertBackupReferentialIntegrity(tables);

  const gateMode = resolveRestoredDataMode(tables.user_profile![0]!);
  // Keep profile.data_mode aligned with the AsyncStorage gate we will write.
  if (!SHOW_DATA_MODE_ONBOARDING) {
    tables = {
      ...tables,
      user_profile: [{ ...tables.user_profile![0]!, data_mode: 'offline' }],
    };
  }

  let foreignKeysRestored = true;
  // FK pragma must run in autocommit — changes inside an open txn are ignored.
  await runDbWrite(async () => {
    await db.execAsync('PRAGMA foreign_keys = OFF');
    let txnFailed = false;
    let txnError: unknown;
    try {
      await withDbTransaction(db, async () => {
        for (const table of DELETE_ORDER) {
          const deleteSql = deleteSqlForRestoreTable(table);
          if (!deleteSql) continue;
          await db.runAsync(deleteSql, deviceUserId);
        }

        await updateProfile(db, deviceUserId, tables.user_profile![0]!);

        for (const table of INSERT_ORDER) {
          const rows = orderRowsForInsert(table, tables[table] ?? []);
          const cols = TABLE_COLUMNS[table];
          if (rows.length === 0) continue;
          const placeholders = cols.map(() => '?').join(', ');
          const sql = `INSERT INTO ${table} (${cols.join(', ')}) VALUES (${placeholders})`;
          for (const row of rows) {
            const values = cols.map((c) =>
              bindRestoreValue(table, c, row[c], row),
            );
            await db.runAsync(sql, ...values);
          }
        }

        // Still inside the txn: PRAGMA foreign_keys stays off (autocommit only).
        await assertNoSqliteForeignKeyViolations(db);
      });
    } catch (e) {
      txnFailed = true;
      txnError = e;
    } finally {
      try {
        await db.execAsync('PRAGMA foreign_keys = ON');
      } catch {
        if (!txnFailed) foreignKeysRestored = false;
      }
    }
    if (txnFailed) throw txnError;
  });

  // Books replaced — never keep pre-restore paints as truth.
  try {
    clearAllPaints();
  } catch {
    // Paint cache clear is best-effort; the ledger is already committed.
  }

  // After this point the ledger is the backup. Gate sync must not undo that fact.
  let modeGateSynced = true;
  try {
    await setDataMode(gateMode);
  } catch {
    modeGateSynced = false;
  }

  return { ledgerRestored: true, modeGateSynced, foreignKeysRestored };
}

async function updateProfile(
  db: AppDatabase,
  deviceUserId: string,
  profile: Record<string, unknown>,
): Promise<void> {
  const cols = TABLE_COLUMNS.user_profile.filter((c) => c !== 'id');
  const assignments = cols.map((c) => `${c} = ?`).join(', ');
  const values = cols.map((c) =>
    bindRestoreValue('user_profile', c, profile[c]),
  );
  const result = await db.runAsync(
    `UPDATE user_profile SET ${assignments} WHERE id = ?`,
    ...values,
    deviceUserId,
  );
  if (!result || result.changes < 1) {
    throw new Error('Restore could not update the user profile.');
  }
}

/**
 * `PRAGMA foreign_key_check` works while FKs are off.
 * Must stay inside the write txn so a hit still ROLLBACK.
 */
async function assertNoSqliteForeignKeyViolations(
  db: AppDatabase,
): Promise<void> {
  let rows: unknown[] = [];
  try {
    rows = await db.getAllAsync('PRAGMA foreign_key_check');
  } catch {
    assertForeignKeyCheckResult({ threw: true });
    return;
  }
  assertForeignKeyCheckResult({ threw: false, rows });
}
