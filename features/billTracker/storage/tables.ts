/**
 * Own tables for Bill trackers — created via schema v29 + ensure helper.
 * Safe to DROP when discarding this feature.
 */

export const BILL_TRACKER_TABLES = [
  'bill_tracker_note_attachments',
  'bill_tracker_notes',
  'bill_tracker_payments',
  'bill_tracker_cycles',
  'bill_trackers',
] as const;

export function getBillTrackerCreateStatements(): string[] {
  return [
    `CREATE TABLE IF NOT EXISTS bill_trackers (
      id TEXT PRIMARY KEY NOT NULL,
      user_id TEXT NOT NULL REFERENCES user_profile(id),
      name TEXT NOT NULL,
      icon TEXT,
      billing_cycle_day INTEGER NOT NULL CHECK (billing_cycle_day BETWEEN 1 AND 31),
      payment_grace_days INTEGER NOT NULL CHECK (payment_grace_days BETWEEN 1 AND 45),
      sort_order INTEGER NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    )`,

    `CREATE INDEX IF NOT EXISTS idx_bill_trackers_user
      ON bill_trackers(user_id)`,

    `CREATE UNIQUE INDEX IF NOT EXISTS idx_bill_trackers_user_name
      ON bill_trackers(user_id, lower(name))`,

    `CREATE TABLE IF NOT EXISTS bill_tracker_cycles (
      id TEXT PRIMARY KEY NOT NULL,
      user_id TEXT NOT NULL REFERENCES user_profile(id),
      tracker_id TEXT NOT NULL REFERENCES bill_trackers(id) ON DELETE CASCADE,
      close_iso TEXT NOT NULL,
      period_start_iso TEXT NOT NULL,
      period_end_iso TEXT NOT NULL,
      due_iso TEXT NOT NULL,
      statement_amount_minor INTEGER,
      paid_ticked INTEGER NOT NULL DEFAULT 0 CHECK (paid_ticked IN (0, 1)),
      paid_ticked_on_iso TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    )`,

    `CREATE UNIQUE INDEX IF NOT EXISTS idx_bill_tracker_cycles_tracker_close
      ON bill_tracker_cycles(tracker_id, close_iso)`,

    `CREATE INDEX IF NOT EXISTS idx_bill_tracker_cycles_user
      ON bill_tracker_cycles(user_id)`,

    `CREATE TABLE IF NOT EXISTS bill_tracker_payments (
      id TEXT PRIMARY KEY NOT NULL,
      user_id TEXT NOT NULL REFERENCES user_profile(id),
      cycle_id TEXT NOT NULL REFERENCES bill_tracker_cycles(id) ON DELETE CASCADE,
      amount_minor INTEGER NOT NULL CHECK (amount_minor > 0),
      paid_on_iso TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    )`,

    `CREATE INDEX IF NOT EXISTS idx_bill_tracker_payments_cycle
      ON bill_tracker_payments(cycle_id)`,

    `CREATE INDEX IF NOT EXISTS idx_bill_tracker_payments_user
      ON bill_tracker_payments(user_id)`,

    `CREATE TABLE IF NOT EXISTS bill_tracker_notes (
      id TEXT PRIMARY KEY NOT NULL,
      user_id TEXT NOT NULL REFERENCES user_profile(id),
      tracker_id TEXT NOT NULL REFERENCES bill_trackers(id) ON DELETE CASCADE,
      body TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    )`,

    `CREATE UNIQUE INDEX IF NOT EXISTS idx_bill_tracker_notes_user_tracker
      ON bill_tracker_notes(user_id, tracker_id)`,

    `CREATE TABLE IF NOT EXISTS bill_tracker_note_attachments (
      id TEXT PRIMARY KEY NOT NULL,
      user_id TEXT NOT NULL REFERENCES user_profile(id),
      bill_tracker_note_id TEXT NOT NULL REFERENCES bill_tracker_notes(id) ON DELETE CASCADE,
      original_filename TEXT NOT NULL,
      content_type TEXT,
      byte_size INTEGER NOT NULL CHECK (byte_size >= 0),
      storage_key TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    )`,

    `CREATE INDEX IF NOT EXISTS idx_bill_tracker_note_attachments_note
      ON bill_tracker_note_attachments(user_id, bill_tracker_note_id)`,
  ];
}
