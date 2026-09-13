import { z } from 'zod';

import { findBackupIntegrityProblem } from './restoreIntegrity';
import {
  FULL_BACKUP_FORMAT_VERSION,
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

const countsSchema = z.object({
  masters: masterCountsSchema,
  transactions: txnCountsSchema,
  attachments: z.number().int().nonnegative(),
  attachmentsBytes: z.number().int().nonnegative(),
  budgets: z.number().int().nonnegative().optional().default(0),
  billTrackers: z.number().int().nonnegative().optional().default(0),
  accountNotes: z.number().int().nonnegative().optional().default(0),
  smsFingerprints: z.number().int().nonnegative().optional().default(0),
  smsMappings: z.number().int().nonnegative().optional().default(0),
  payeeAliases: z.number().int().nonnegative().optional().default(0),
});

const backupFileSchema = z.object({
  formatVersion: z.literal(FULL_BACKUP_FORMAT_VERSION),
  schemaVersion: z.number().int().positive(),
  exportedAt: z.string().min(1),
  counts: countsSchema,
  tables: z.record(z.string(), z.array(z.record(z.string(), z.unknown()))),
});

export function parseBackupFile(raw: string): ParseBackupResult {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw) as unknown;
  } catch {
    return { ok: false, message: 'Backup file is corrupt or not valid JSON.' };
  }

  const result = backupFileSchema.safeParse(parsed);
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

  return { ok: true, file: result.data as FullBackupFileV1 };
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
