/**
 * Profile exclusions + user-id remap for full restore (ticket 15).
 */

import type { BackupTableKey, BackupTableRows } from './types';
import { BACKUP_TABLE_KEYS } from './types';

/** Fields never taken from backup as-is. */
export function applyProfileExclusions(
  profile: Record<string, unknown>,
  transactionCount: number,
): Record<string, unknown> {
  return {
    ...profile,
    pin_hash: null,
    lifetime_creates_used: transactionCount,
  };
}

/**
 * Remap every `user_id` / profile `id` in exported tables onto the device user.
 * Keeps DataModeContext userId stable across restore.
 */
export function remapTablesToUserId(
  tables: BackupTableRows,
  deviceUserId: string,
  backupUserId: string,
): BackupTableRows {
  if (backupUserId === deviceUserId) {
    return tables;
  }

  const out: BackupTableRows = {};
  for (const key of BACKUP_TABLE_KEYS) {
    const rows = tables[key];
    if (!rows) continue;
    out[key] = rows.map((row) => remapRow(key, row, deviceUserId, backupUserId));
  }
  return out;
}

function remapRow(
  table: BackupTableKey,
  row: Record<string, unknown>,
  deviceUserId: string,
  backupUserId: string,
): Record<string, unknown> {
  const next = { ...row };
  if (table === 'user_profile' && next.id === backupUserId) {
    next.id = deviceUserId;
  }
  if (next.user_id === backupUserId) {
    next.user_id = deviceUserId;
  }
  return next;
}

export function resolveBackupUserId(tables: BackupTableRows): string | null {
  const profile = tables.user_profile?.[0];
  if (!profile) return null;
  const id = profile.id;
  return typeof id === 'string' && id.length > 0 ? id : null;
}
