/**
 * F8 — Device A → .embackup → Device B, then attachments zip rematch.
 * After user_id remap, planZipRestore still matches last-segment id, then
 * unique filename/size. Wrapping-folder zips. A missing matched member is
 * not a clean success.
 */

import { Buffer } from 'buffer';
import JSZip from 'jszip';

import { planZipRestore } from '@/domain/attachments';
import { SCHEMA_VERSION, type AppDatabase } from '@/storage/local';

import { remapTablesToUserId } from '../../fullBackup/remap';
import { serializeBackup } from '../../fullBackup/serializeBackup';
import { attachmentsZipPartialWriteMessage } from '../attachmentsZipRestoreCopy';
import { planAttachmentsZipFromBase64 } from '../importZip';
import { missingMatchedZipFiles } from '../zipEntries';

jest.mock('expo-crypto', () => ({
  randomUUID: jest.fn(() => 'uuid-test'),
}));

jest.mock('@/storage/local', () => {
  const actual = jest.requireActual('@/storage/local/schema') as {
    SCHEMA_VERSION: number;
  };
  return {
    SCHEMA_VERSION: actual.SCHEMA_VERSION,
    runDbWrite: async <T>(task: () => Promise<T>) => task(),
    withDbTransaction: async (
      _db: unknown,
      task: () => Promise<void>,
    ) => {
      await task();
    },
    clearAllPaints: jest.fn(),
  };
});

type Row = Record<string, unknown>;

function createTableStore(seed: Record<string, Row[]>) {
  const store: Record<string, Row[]> = Object.fromEntries(
    Object.entries(seed).map(([k, v]) => [k, v.map((r) => ({ ...r }))]),
  );

  const db = {
    getAllAsync: jest.fn(async (sql: string, ...params: unknown[]) => {
      const m = sql.match(/FROM\s+(\w+)/i);
      if (!m) return [];
      const table = m[1]!;
      const rows = store[table] ?? [];
      if (sql.includes('WHERE id = ?')) {
        return rows.filter((r) => r.id === params[0]);
      }
      if (sql.includes('WHERE user_id = ?')) {
        return rows.filter((r) => r.user_id === params[0]);
      }
      return rows;
    }),
    getFirstAsync: jest.fn(async () => null),
    runAsync: jest.fn(async () => ({ changes: 0, lastInsertRowId: 0 })),
    execAsync: jest.fn(async () => undefined),
  };

  return { db: db as unknown as AppDatabase, store };
}

const DEVICE_A = 'device-a';
const DEVICE_B = 'device-b';
const ATT_ID = 'att-device-a';
const FILENAME = 'receipt.jpg';
const BYTE_SIZE = 12;
const exportedAt = '2026-08-02T00:00:00.000Z';

function deviceASeed(): Record<string, Row[]> {
  return {
    user_profile: [
      {
        id: DEVICE_A,
        data_mode: 'offline',
        pin_hash: null,
        created_at: 't',
        updated_at: 't',
      },
    ],
    accounts: [
      {
        id: 'acc-1',
        user_id: DEVICE_A,
        name: 'Cash',
        type: 'Bank',
        opening_balance_minor: 0,
        opening_as_of_date: '2026-01-01',
        is_archived: 0,
        created_at: 't',
        updated_at: 't',
      },
    ],
    transactions: [
      {
        id: 'tx-1',
        user_id: DEVICE_A,
        display_id: 'T-000001',
        transaction_date: '2026-08-01',
        type: 'expense',
        expense_amount_minor: 100,
        income_amount_minor: 0,
        transfer_amount_minor: 0,
        outflow_account_id: 'acc-1',
        created_at: 't',
        updated_at: 't',
      },
    ],
    transaction_attachments: [
      {
        id: ATT_ID,
        user_id: DEVICE_A,
        transaction_id: 'tx-1',
        original_filename: FILENAME,
        content_type: 'image/jpeg',
        byte_size: BYTE_SIZE,
        storage_key: `attachments/${ATT_ID}`,
        created_at: 't',
        updated_at: 't',
      },
    ],
  };
}

async function backupThenRemapToB() {
  const { db } = createTableStore(deviceASeed());
  const file = await serializeBackup(db, DEVICE_A);
  expect(file.schemaVersion).toBe(SCHEMA_VERSION);
  const remapped = remapTablesToUserId(file.tables, DEVICE_B, DEVICE_A);
  const rows = remapped.transaction_attachments ?? [];
  expect(rows).toHaveLength(1);
  expect(rows[0]!.user_id).toBe(DEVICE_B);
  expect(rows[0]!.id).toBe(ATT_ID);
  return rows.map((r) => ({
    id: String(r.id),
    originalFilename: String(r.original_filename),
    byteSize: Number(r.byte_size),
  }));
}

async function zipBase64(files: Record<string, string>): Promise<string> {
  const zip = new JSZip();
  for (const [path, body] of Object.entries(files)) {
    zip.file(path, body);
  }
  const raw = await zip.generateAsync({ type: 'nodebuffer' });
  return Buffer.from(raw).toString('base64');
}

function manifestJson(args: {
  attachmentId: string;
  originalFilename?: string;
  byteSize?: number;
}): string {
  return JSON.stringify({
    formatVersion: 1,
    exportedAt,
    files: [
      {
        attachmentId: args.attachmentId,
        originalFilename: args.originalFilename ?? FILENAME,
        contentType: 'image/jpeg',
        byteSize: args.byteSize ?? BYTE_SIZE,
        relativePath: `files/${args.attachmentId}`,
      },
    ],
  });
}

describe('Device A → backup → Device B attachment zip rematch (F8)', () => {
  it('wrapping-folder zip matches remapped records by last-segment id', async () => {
    const records = await backupThenRemapToB();
    const base64 = await zipBase64({
      'photos/manifest.json': manifestJson({ attachmentId: ATT_ID }),
      [`photos/files/${ATT_ID}`]: 'photo-bytes',
    });
    await expect(planAttachmentsZipFromBase64(base64, records)).resolves.toEqual({
      outcome: 'apply',
      matchedIds: [ATT_ID],
      skippedIds: [],
    });
  });

  it('falls back to unique filename + size when zip UUIDs differ after restore', async () => {
    const records = await backupThenRemapToB();
    const plan = planZipRestore(['zip-old-uuid'], new Set(records.map((r) => r.id)), {
      files: [
        {
          attachmentId: 'zip-old-uuid',
          originalFilename: FILENAME,
          byteSize: BYTE_SIZE,
        },
      ],
      records,
    });
    expect(plan).toEqual({
      outcome: 'apply',
      matchedIds: [ATT_ID],
      skippedIds: [],
      matches: [{ recordId: ATT_ID, zipAttachmentId: 'zip-old-uuid' }],
    });
  });

  it('a missing matched zip member is not a clean restore', async () => {
    const records = await backupThenRemapToB();
    const zip = new JSZip();
    zip.file(
      'photos/manifest.json',
      manifestJson({ attachmentId: ATT_ID }),
    );
    // Manifest claims files/att-device-a; the member is absent.
    const missing = missingMatchedZipFiles(
      zip,
      [
        {
          zipAttachmentId: ATT_ID,
          relativePath: `files/${ATT_ID}`,
        },
      ],
      'photos/manifest.json',
    );
    expect(missing).toEqual([ATT_ID]);
    const copy = attachmentsZipPartialWriteMessage(0, records.length);
    expect(copy).toMatch(/No files were written/i);
    expect(copy).not.toMatch(/restored/i);
    expect(copy).not.toMatch(/complete restore/i);
  });
});
