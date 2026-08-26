import { Buffer } from 'buffer';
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
});
