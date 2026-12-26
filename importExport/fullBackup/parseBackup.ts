import { z } from 'zod';

import { findBackupIntegrityProblem } from './restoreIntegrity';
import {
  BACKUP_TOO_LARGE_MESSAGE,
  FULL_BACKUP_FORMAT_VERSION,
  MAX_BACKUP_CELL_CHARS,
  MAX_BACKUP_FILE_BYTES,
  MAX_BACKUP_TABLE_ROWS,
  MIN_RESTORABLE_SCHEMA_VERSION,
  RESTORE_TOO_OLD_MESSAGE,
  type FullBackupFileV1,
  type ParseBackupResult,
  type ValidateBackupResult,
} from './types';

const masterCountsSchema = z.object({
  accounts: z.number().int().nonnegative(),
  accountTypes: z.number().int().nonnegative(),
  categories: z.number().int().nonnegative(),
  subcategories: z.number().int().nonnegative(),
  payees: z.number().int().nonnegative(),
  paymentModes: z.number().int().nonnegative(),
  tags: z.number().int().nonnegative(),
  cashbackRates: z.number().int().nonnegative(),
  recurringTemplates: z.number().int().nonnegative(),
});

const txnCountsSchema = z.object({
  income: z.number().int().nonnegative(),
  expense: z.number().int().nonnegative(),
  transfer: z.number().int().nonnegative(),
  total: z.number().int().nonnegative(),
});

const optionalCount = z.number().int().nonnegative().optional().default(0);

const countsSchema = z.object({
  masters: masterCountsSchema,
  transactions: txnCountsSchema,
  attachments: z.number().int().nonnegative(),
  attachmentsBytes: z.number().int().nonnegative(),
  budgets: optionalCount,
  billTrackers: optionalCount,
  accountNotes: optionalCount,
  smsFingerprints: optionalCount,
  smsMappings: optionalCount,
  payeeAliases: optionalCount,
  cashbackCapRules: optionalCount,
  bankCheckDays: optionalCount,
  transactionAttachments: optionalCount,
  accountNoteAttachments: optionalCount,
  billTrackerNoteAttachments: optionalCount,
  smsSyncState: optionalCount,
  masterScopeSettings: optionalCount,
  smsAccountKeywords: optionalCount,
  recurringTemplateTags: optionalCount,
  transactionTags: optionalCount,
  billTrackerCycles: optionalCount,
  billTrackerPayments: optionalCount,
  billTrackerNotes: optionalCount,
  cashbackCapRuleRates: optionalCount,
  cashbackCapPeriodOverrides: optionalCount,
});

const backupFileSchema = z.object({
  formatVersion: z.literal(FULL_BACKUP_FORMAT_VERSION),
  schemaVersion: z.number().int().positive(),
  exportedAt: z.string().min(1),
  counts: countsSchema,
  tables: z.record(z.string(), z.array(z.record(z.string(), z.unknown()))),
});

function checkParsedBackupCaps(
  file: FullBackupFileV1,
): ParseBackupResult {
  if (file.schemaVersion < MIN_RESTORABLE_SCHEMA_VERSION) {
    return { ok: false, message: RESTORE_TOO_OLD_MESSAGE };
  }
  let totalRows = 0;
  for (const rows of Object.values(file.tables)) {
    totalRows += rows.length;
    if (totalRows > MAX_BACKUP_TABLE_ROWS) {
      return { ok: false, message: BACKUP_TOO_LARGE_MESSAGE };
    }
    for (const row of rows) {
      for (const value of Object.values(row)) {
        if (typeof value === 'string' && value.length > MAX_BACKUP_CELL_CHARS) {
          return { ok: false, message: BACKUP_TOO_LARGE_MESSAGE };
        }
      }
    }
  }
  return { ok: true, file };
}

function parseBackupValue(value: unknown): ParseBackupResult {
  const result = backupFileSchema.safeParse(value);
  if (!result.success) {
    const first = result.error.issues[0];
    const detail = first
      ? `${first.path.join('.') || 'file'}: ${first.message}`
      : 'unrecognized shape';
    return {
      ok: false,
      message: `Backup file is invalid (${detail}).`,
    };
  }
  return checkParsedBackupCaps(result.data as FullBackupFileV1);
}

/** Same shape/cap checks as parseBackupFile, for objects passed straight to commitRestore. */
export function assertBackupFileShape(value: unknown): FullBackupFileV1 {
  const result = parseBackupValue(value);
  if (!result.ok) throw new Error(result.message);
  return result.file;
}

export function parseBackupFile(raw: string): ParseBackupResult {
  if (raw.length > MAX_BACKUP_FILE_BYTES) {
    return { ok: false, message: BACKUP_TOO_LARGE_MESSAGE };
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw) as unknown;
  } catch {
    return { ok: false, message: 'Backup file is corrupt or not valid JSON.' };
  }
  return parseBackupValue(parsed);
}

export function validateBackupForRestore(
  file: FullBackupFileV1,
  appSchemaVersion: number,
): ValidateBackupResult {
  if (file.formatVersion !== FULL_BACKUP_FORMAT_VERSION) {
    return {
      ok: false,
      message: 'This backup uses an unsupported format. Please update the app.',
    };
  }
  if (file.schemaVersion < MIN_RESTORABLE_SCHEMA_VERSION) {
    return { ok: false, message: RESTORE_TOO_OLD_MESSAGE };
  }
  if (file.schemaVersion > appSchemaVersion) {
    return {
      ok: false,
      message:
        'This backup was made with a newer app version. Please update the app, then try again.',
    };
  }
  const integrity = findBackupIntegrityProblem(file.tables);
  if (integrity) {
    return { ok: false, message: integrity };
  }
  return { ok: true };
}
