import { planZipRestore } from '@/domain/attachments';

import {
  attachmentsZipManifestV1Schema,
  parseAttachmentsZipManifest,
  zipRelativePathForAttachment,
} from '../manifest';

const validManifest = {
  formatVersion: 1 as const,
  exportedAt: '2026-08-02T00:00:00.000Z',
  files: [
    {
      attachmentId: 'att-a',
      originalFilename: 'receipt.jpg',
      contentType: 'image/jpeg',
      byteSize: 1200,
      relativePath: 'files/att-a',
    },
    {
      attachmentId: 'att-b',
      originalFilename: 'invoice.pdf',
      contentType: 'application/pdf',
      byteSize: 4400,
      relativePath: 'files/att-b',
    },
  ],
};

describe('attachmentsZipManifestV1Schema', () => {
  it('accepts a valid v1 manifest', () => {
    expect(parseAttachmentsZipManifest(validManifest)).toEqual(validManifest);
  });

  it('accepts offset ISO exportedAt', () => {
    const withOffset = {
      ...validManifest,
      exportedAt: '2026-08-02T05:30:00+05:30',
    };
    expect(parseAttachmentsZipManifest(withOffset).exportedAt).toBe(
      withOffset.exportedAt,
    );
  });

  it('rejects wrong formatVersion', () => {
    const result = attachmentsZipManifestV1Schema.safeParse({
      ...validManifest,
      formatVersion: 2,
    });
    expect(result.success).toBe(false);
  });

  it('rejects non-ISO exportedAt', () => {
    const result = attachmentsZipManifestV1Schema.safeParse({
      ...validManifest,
      exportedAt: 'not-a-date',
    });
    expect(result.success).toBe(false);
  });

  it('rejects missing attachmentId', () => {
    const result = attachmentsZipManifestV1Schema.safeParse({
      ...validManifest,
      files: [{ ...validManifest.files[0], attachmentId: '' }],
    });
    expect(result.success).toBe(false);
  });

  it('rejects negative byteSize', () => {
    const result = attachmentsZipManifestV1Schema.safeParse({
      ...validManifest,
      files: [{ ...validManifest.files[0], byteSize: -1 }],
    });
    expect(result.success).toBe(false);
  });

  it('rejects whitespace-only ids, filenames and paths', () => {
    const blankId = attachmentsZipManifestV1Schema.safeParse({
      ...validManifest,
      files: [{ ...validManifest.files[0], attachmentId: '   ' }],
    });
    expect(blankId.success).toBe(false);
    const blankName = attachmentsZipManifestV1Schema.safeParse({
      ...validManifest,
      files: [{ ...validManifest.files[0], originalFilename: '   ' }],
    });
    expect(blankName.success).toBe(false);
    const blankPath = attachmentsZipManifestV1Schema.safeParse({
      ...validManifest,
      files: [{ ...validManifest.files[0], relativePath: '   ' }],
    });
    expect(blankPath.success).toBe(false);
  });

  it('rejects path-escaping relativePath values', () => {
    for (const relativePath of ['../secret', 'files/../../x', '/abs/path']) {
      const result = attachmentsZipManifestV1Schema.safeParse({
        ...validManifest,
        files: [{ ...validManifest.files[0], relativePath }],
      });
      expect(result.success).toBe(false);
    }
  });

  it('rejects duplicate attachmentId and duplicate relativePath', () => {
    const dupId = attachmentsZipManifestV1Schema.safeParse({
      ...validManifest,
      files: [
        validManifest.files[0],
        {
          ...validManifest.files[1],
          attachmentId: 'files/att-a',
          relativePath: 'files/other.pdf',
        },
      ],
    });
    expect(dupId.success).toBe(false);
    const dupPath = attachmentsZipManifestV1Schema.safeParse({
      ...validManifest,
      files: [
        validManifest.files[0],
        {
          ...validManifest.files[1],
          relativePath: 'files\\ATT-A',
        },
      ],
    });
    expect(dupPath.success).toBe(false);
    const dupCaseId = attachmentsZipManifestV1Schema.safeParse({
      ...validManifest,
      files: [
        validManifest.files[0],
        {
          ...validManifest.files[1],
          attachmentId: 'ATT-A',
          relativePath: 'files/other.pdf',
        },
      ],
    });
    expect(dupCaseId.success).toBe(false);
  });
});

describe('zipRelativePathForAttachment', () => {
  it('uses files/{attachmentId} when no original name is given', () => {
    expect(zipRelativePathForAttachment('abc-123')).toBe('files/abc-123');
  });

  it('uses the original name and extension in files/', () => {
    const taken = new Set<string>();
    expect(
      zipRelativePathForAttachment('abc-123', 'Blr to ngp paytm.pdf', taken),
    ).toBe('files/Blr to ngp paytm.pdf');
    expect(
      zipRelativePathForAttachment('abc-124', 'Blr to ngp paytm.pdf', taken),
    ).toBe('files/Blr to ngp paytm (2).pdf');
  });

  it('refuses a path-escaping attachment id', () => {
    expect(() => zipRelativePathForAttachment('../secret')).toThrow(
      /invalid/i,
    );
  });
});

describe('planZipRestore with parsed manifest ids', () => {
  it('rejects entire restore when no UUIDs match', () => {
    const manifest = parseAttachmentsZipManifest(validManifest);
    const ids = manifest.files.map((f) => f.attachmentId);
    expect(planZipRestore(ids, new Set(['other']))).toEqual({
      outcome: 'reject_all',
      reason: 'no_matches',
    });
  });

  it('applies partial match: restore matched, skip missing records', () => {
    const manifest = parseAttachmentsZipManifest(validManifest);
    const ids = manifest.files.map((f) => f.attachmentId);
    expect(planZipRestore(ids, new Set(['att-a', 'unrelated']))).toEqual({
      outcome: 'apply',
      matchedIds: ['att-a'],
      skippedIds: ['att-b'],
      matches: [{ recordId: 'att-a', zipAttachmentId: 'att-a' }],
    });
  });

  it('applies when all manifest ids match existing records', () => {
    const manifest = parseAttachmentsZipManifest(validManifest);
    const ids = manifest.files.map((f) => f.attachmentId);
    expect(planZipRestore(ids, new Set(['att-a', 'att-b']))).toEqual({
      outcome: 'apply',
      matchedIds: ['att-a', 'att-b'],
      skippedIds: [],
      matches: [
        { recordId: 'att-a', zipAttachmentId: 'att-a' },
        { recordId: 'att-b', zipAttachmentId: 'att-b' },
      ],
    });
  });
});
