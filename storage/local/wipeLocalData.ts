/**
 * Full local wipe for Forgot PIN recovery (ticket 12A).
 * Keeps the same user_profile id + data_mode so the app shell stays usable,
 * clears PIN, deletes all product rows, reseeds starters, clears attachment files.
 */

import * as FileSystem from 'expo-file-system/legacy';

import { clearAllPaints } from './paintInvalidation';
import { ensureSystemAccountTypes } from './accountTypes';
import { ATTACHMENTS_DIR } from './attachments';
import type { AppDatabase } from './dbWrite';
import { runDbWrite, withDbTransaction } from './dbWrite';
import { ensureStarterMasters } from './ensureMasters';
import { newId, nowIso } from './ids';
import { MASTER_TYPES } from './seed';
import { ensureSmsHelperStore } from './smsHelper';

/** Child tables wiped before profile reset (FK-safe order). */
const WIPE_DELETE_ORDER = [
  'transaction_tags',
  'transaction_attachments',
  'account_note_attachments',
  'account_notes',
  'bill_tracker_note_attachments',
  'bill_tracker_notes',
  'bill_tracker_payments',
  'bill_tracker_cycles',
  'bill_trackers',
  'budgets',
  'transactions',
  'recurring_template_tags',
  'recurring_templates',
  'sms_account_keywords',
  'sms_helper_settings',
  'sms_fingerprint_state',
  'sms_autofill_observations',
  'sms_autofill_settings',
  'sms_sync_state',
  'cashback_rates',
  'tags',
  'payees',
  'payment_modes',
  'subcategories',
  'categories',
  'master_scope_settings',
  'accounts',
  'account_types',
  'device_session',
] as const;

async function clearAttachmentFiles(): Promise<void> {
  const base = FileSystem.documentDirectory;
  if (!base) return;
  await FileSystem.deleteAsync(`${base}${ATTACHMENTS_DIR}`, {
    idempotent: true,
  });
}

/**
 * Wipe all local product data for this user, turn PIN off, restore seed masters.
 * Attachment bytes are cleared after SQLite commit succeeds.
 */
export async function wipeAllLocalUserData(
  db: AppDatabase,
  userId: string,
): Promise<void> {
  const now = nowIso();

  await runDbWrite(async () => {
    await withDbTransaction(db, async () => {
      await db.execAsync('PRAGMA foreign_keys = OFF');
      try {
        for (const table of WIPE_DELETE_ORDER) {
          await db.runAsync(`DELETE FROM ${table} WHERE user_id = ?`, userId);
        }

        await db.runAsync(
          `UPDATE user_profile SET
            email = NULL,
            display_name = NULL,
            currency_symbol = '₹',
            currency_code = 'INR',
            fy_start_month = 4,
            home_period_type = 'month',
            home_period_custom_start = NULL,
            home_period_custom_end = NULL,
            home_period_anchor = NULL,
            pin_hash = NULL,
            lifetime_creates_used = 0,
            lifetime_creates_limit = 100,
            plan_tier = 'free',
            next_display_txn_seq = 1,
            date_display_format = 'DD-MM-YYYY',
            amount_display_format = 'indian',
            time_display_format = '24h',
            group_accounts_by_type = 0,
            card_payment_reminder_enabled = 0,
            card_payment_reminder_time = '09:00',
            updated_at = ?
           WHERE id = ?`,
          now,
          userId,
        );

        for (const masterType of MASTER_TYPES) {
          await db.runAsync(
            `INSERT INTO master_scope_settings (id, user_id, master_type, scope, updated_at)
             VALUES (?, ?, ?, 'global', ?)`,
            newId(),
            userId,
            masterType,
            now,
          );
        }
      } finally {
        await db.execAsync('PRAGMA foreign_keys = ON');
      }
    });
  });

  await ensureSystemAccountTypes(db, userId);
  await ensureStarterMasters(db, userId);
  await ensureSmsHelperStore(db, userId);
  await clearAttachmentFiles();
  clearAllPaints();
}
