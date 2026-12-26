import { Buffer } from 'buffer';
import * as fs from 'node:fs';
import * as path from 'node:path';

import JSZip from 'jszip';

import { planAttachmentsZipFromBase64 } from '../importZip';

const exportedAt = '2026-08-02T00:00:00.000Z';

async function zipBase64(files: Record<string, string>): Promise<string> {
  const zip = new JSZip();
  for (const [path, body] of Object.entries(files)) {
    zip.file(path, body);
  }
  const raw = await zip.generateAsync({ type: 'nodebuffer' });
  return Buffer.from(raw).toString('base64');
}

function manifestJson(attachmentId: string): string {
  return JSON.stringify({
    formatVersion: 1,
    exportedAt,
    files: [
      {
        attachmentId,
        originalFilename: 'receipt.jpg',
        contentType: 'image/jpeg',
        byteSize: 12,
        relativePath: `files/${attachmentId}`,
      },
    ],
  });
}

describe('planAttachmentsZipFromBase64', () => {
  const records = [
    { id: 'att-1', originalFilename: 'receipt.jpg', byteSize: 12 },
  ];

  it('matches a root attachments zip to existing records', async () => {
    const base64 = await zipBase64({
      'manifest.json': manifestJson('att-1'),
      'files/att-1': 'photo-bytes',
    });
    await expect(
      planAttachmentsZipFromBase64(base64, records),
    ).resolves.toEqual({
      outcome: 'apply',
      matchedIds: ['att-1'],
      skippedIds: [],
    });
  });

  it('matches a wrapping-folder zip after full backup restore', async () => {
    const base64 = await zipBase64({
      'photos/manifest.json': manifestJson('att-1'),
      'photos/files/att-1': 'photo-bytes',
    });
    await expect(
      planAttachmentsZipFromBase64(base64, records),
    ).resolves.toEqual({
      outcome: 'apply',
      matchedIds: ['att-1'],
      skippedIds: [],
    });
  });

  it('rejects when the books have no attachment records', async () => {
    const base64 = await zipBase64({
      'manifest.json': manifestJson('att-1'),
      'files/att-1': 'photo-bytes',
    });
    await expect(
      planAttachmentsZipFromBase64(base64, []),
    ).resolves.toEqual({
      outcome: 'reject_all',
      zipFileCount: 1,
    });
  });

  it('rematches files/ members missing from a short manifest (9 on disk, 4 listed)', async () => {
    const ids = Array.from({ length: 9 }, (_, i) => `att-${i + 1}`);
    const records = ids.map((id) => ({
      id,
      originalFilename: `${id}.jpg`,
      byteSize: 12,
    }));
    const files: Record<string, string> = {
      'manifest.json': JSON.stringify({
        formatVersion: 1,
        exportedAt,
        files: ids.slice(0, 4).map((id) => ({
          attachmentId: id,
          originalFilename: `${id}.jpg`,
          contentType: 'image/jpeg',
          byteSize: 12,
          relativePath: `files/${id}`,
        })),
      }),
    };
    for (const id of ids) {
      files[`files/${id}`] = 'photo-bytes';
    }
    const base64 = await zipBase64(files);
    const plan = await planAttachmentsZipFromBase64(base64, records);
    expect(plan).toEqual({
      outcome: 'apply',
      matchedIds: ids,
      skippedIds: [],
    });
  });

  it('rematches extra files/ members under a wrapping folder', async () => {
    const records = [
      { id: 'att-1', originalFilename: 'a.jpg', byteSize: 12 },
      { id: 'att-2', originalFilename: 'b.jpg', byteSize: 12 },
    ];
    const base64 = await zipBase64({
      'photos/manifest.json': JSON.stringify({
        formatVersion: 1,
        exportedAt,
        files: [
          {
            attachmentId: 'att-1',
            originalFilename: 'a.jpg',
            contentType: 'image/jpeg',
            byteSize: 12,
            relativePath: 'files/att-1',
          },
        ],
      }),
      'photos/files/att-1': 'photo-bytes',
      'photos/files/att-2': 'photo-bytes',
    });
    await expect(
      planAttachmentsZipFromBase64(base64, records),
    ).resolves.toEqual({
      outcome: 'apply',
      matchedIds: ['att-1', 'att-2'],
      skippedIds: [],
    });
  });

  it('matches a zip that stores original names with extensions', async () => {
    const records = [
      { id: 'att-1', originalFilename: 'receipt.jpg', byteSize: 12 },
    ];
    const base64 = await zipBase64({
      'manifest.json': JSON.stringify({
        formatVersion: 1,
        exportedAt,
        files: [
          {
            attachmentId: 'att-1',
            originalFilename: 'receipt.jpg',
            contentType: 'image/jpeg',
            byteSize: 12,
            relativePath: 'files/receipt.jpg',
          },
        ],
      }),
      'files/receipt.jpg': 'photo-bytes',
    });
    await expect(
      planAttachmentsZipFromBase64(base64, records),
    ).resolves.toEqual({
      outcome: 'apply',
      matchedIds: ['att-1'],
      skippedIds: [],
    });
  });

  it('does not bind an omitted filename to another attachment by stem coincidence', async () => {
    const records = [
      { id: 'report', originalFilename: 'other.jpg', byteSize: 12 },
      { id: 'att-2', originalFilename: 'report.jpg', byteSize: 12 },
    ];
    const base64 = await zipBase64({
      'manifest.json': manifestJson('report'),
      'files/report': 'photo-bytes',
      'files/report.jpg': 'photo-bytes',
    });
    await expect(
      planAttachmentsZipFromBase64(base64, records),
    ).resolves.toEqual({
      outcome: 'apply',
      matchedIds: ['report', 'att-2'],
      skippedIds: [],
    });
  });

  it('skips an omitted files/{id}.ext member when only the stem matches an id', async () => {
    const records = [
      { id: 'att-1', originalFilename: 'a.jpg', byteSize: 12 },
    ];
    const base64 = await zipBase64({
      'manifest.json': manifestJson('att-1'),
      'files/att-1': 'photo-bytes',
      'files/att-1.pdf': 'unrelated-pdf',
    });
    await expect(
      planAttachmentsZipFromBase64(base64, records),
    ).resolves.toEqual({
      outcome: 'apply',
      matchedIds: ['att-1'],
      skippedIds: ['att-1'],
    });
  });

  it('does not guess when an omitted filename is ambiguous or already claimed', async () => {
    const records = [
      { id: 'att-1', originalFilename: 'receipt.jpg', byteSize: 12 },
      { id: 'att-2', originalFilename: 'receipt.jpg', byteSize: 12 },
    ];
    const base64 = await zipBase64({
      'manifest.json': JSON.stringify({
        formatVersion: 1,
        exportedAt,
        files: [
          {
            attachmentId: 'att-1',
            originalFilename: 'receipt.jpg',
            contentType: 'image/jpeg',
            byteSize: 12,
            relativePath: 'files/att-1',
          },
        ],
      }),
      'files/att-1': 'photo-bytes',
      // Simulated export name belongs to the already-matched att-1;
      // unique original filename is ambiguous between att-1 and att-2.
      'files/receipt.jpg': 'photo-bytes',
    });
    await expect(
      planAttachmentsZipFromBase64(base64, records),
    ).resolves.toEqual({
      outcome: 'apply',
      matchedIds: ['att-1'],
      skippedIds: ['receipt'],
    });
  });

  it('rematches an omitted duplicate-name export via its simulated (2) name', async () => {
    const records = [
      { id: 'att-1', originalFilename: 'receipt.jpg', byteSize: 12 },
      { id: 'att-2', originalFilename: 'receipt.jpg', byteSize: 12 },
    ];
    const base64 = await zipBase64({
      'manifest.json': JSON.stringify({
        formatVersion: 1,
        exportedAt,
        files: [
          {
            attachmentId: 'att-1',
            originalFilename: 'receipt.jpg',
            contentType: 'image/jpeg',
            byteSize: 12,
            relativePath: 'files/receipt.jpg',
          },
        ],
      }),
      'files/receipt.jpg': 'photo-bytes',
      'files/receipt (2).jpg': 'photo-bytes',
    });
    await expect(
      planAttachmentsZipFromBase64(base64, records),
    ).resolves.toEqual({
      outcome: 'apply',
      matchedIds: ['att-1', 'att-2'],
      skippedIds: [],
    });
  });

  it('does not treat junk files/ names as skipped zip members', async () => {
    const records = [
      { id: 'att-1', originalFilename: 'a.jpg', byteSize: 12 },
    ];
    const base64 = await zipBase64({
      'manifest.json': manifestJson('att-1'),
      'files/att-1': 'photo-bytes',
      'files/desktop.ini': '[.ShellClassInfo]',
    });
    await expect(
      planAttachmentsZipFromBase64(base64, records),
    ).resolves.toEqual({
      outcome: 'apply',
      matchedIds: ['att-1'],
      skippedIds: [],
    });
  });
});

const ownerBackupDir = path.join(__dirname, '../../../14-9 Baackup');
const ownerBackupIt = fs.existsSync(ownerBackupDir) ? it : it.skip;

describe('owner 14-9 backup zip', () => {
  ownerBackupIt('rematches all 9 files in the books backup to the zip', async () => {
    const names = fs.readdirSync(ownerBackupDir);
    const zipName = names.find((n) => n.endsWith('.zip'));
    const emName = names.find((n) => n.endsWith('.embackup'));
    expect(zipName && emName).toBeTruthy();
    const em = JSON.parse(
      fs.readFileSync(path.join(ownerBackupDir, emName!), 'utf8'),
    ) as {
      tables: {
        transaction_attachments?: { id: string; original_filename: string; byte_size: number }[];
        account_note_attachments?: { id: string; original_filename: string; byte_size: number }[];
        bill_tracker_note_attachments?: { id: string; original_filename: string; byte_size: number }[];
      };
    };
    const rows = [
      ...(em.tables.transaction_attachments ?? []),
      ...(em.tables.account_note_attachments ?? []),
      ...(em.tables.bill_tracker_note_attachments ?? []),
    ];
    const records = rows.map((r) => ({
      id: r.id,
      originalFilename: r.original_filename,
      byteSize: r.byte_size,
    }));
    const base64 = fs
      .readFileSync(path.join(ownerBackupDir, zipName!))
      .toString('base64');
    const plan = await planAttachmentsZipFromBase64(base64, records);
    expect(records).toHaveLength(9);
    expect(plan).toEqual({
      outcome: 'apply',
      matchedIds: records.map((r) => r.id),
      skippedIds: [],
    });
  });
});
