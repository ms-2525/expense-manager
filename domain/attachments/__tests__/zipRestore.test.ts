import {
  normalizeAttachmentMatchId,
  planZipRestore,
  zipMemberAttachmentId,
} from '../zipRestore';

describe('normalizeAttachmentMatchId', () => {
  it('keeps a bare uuid', () => {
    expect(normalizeAttachmentMatchId('att-1')).toBe('att-1');
  });

  it('uses the last path segment for files/ and attachments/ prefixes', () => {
    expect(normalizeAttachmentMatchId('files/att-1')).toBe('att-1');
    expect(normalizeAttachmentMatchId('attachments/att-1')).toBe('att-1');
    expect(normalizeAttachmentMatchId('backup\\files\\att-1')).toBe('att-1');
  });

  it('trims whitespace', () => {
    expect(normalizeAttachmentMatchId('  att-1  ')).toBe('att-1');
  });
});

describe('zipMemberAttachmentId', () => {
  it('strips a safe extension from files/{id}.pdf', () => {
    expect(zipMemberAttachmentId('files/att-1.pdf')).toBe('att-1');
    expect(zipMemberAttachmentId('att-1.JPG')).toBe('att-1');
  });

  it('keeps a bare id and a human filename', () => {
    expect(zipMemberAttachmentId('att-1')).toBe('att-1');
    expect(zipMemberAttachmentId('files/Blr to ngp paytm.pdf')).toBe(
      'Blr to ngp paytm.pdf',
    );
  });
});

describe('planZipRestore', () => {
  it('rejects entire import when zero UUIDs match', () => {
    expect(
      planZipRestore(['a', 'b'], new Set(['x', 'y'])),
    ).toEqual({
      outcome: 'reject_all',
      reason: 'no_matches',
    });
  });

  it('plans partial match: restore matched, skip missing records', () => {
    expect(
      planZipRestore(['a', 'b', 'c'], new Set(['a', 'c', 'z'])),
    ).toEqual({
      outcome: 'apply',
      matchedIds: ['a', 'c'],
      skippedIds: ['b'],
      matches: [
        { recordId: 'a', zipAttachmentId: 'a' },
        { recordId: 'c', zipAttachmentId: 'c' },
      ],
    });
  });

  it('plans full match', () => {
    expect(planZipRestore(['a'], new Set(['a']))).toEqual({
      outcome: 'apply',
      matchedIds: ['a'],
      skippedIds: [],
      matches: [{ recordId: 'a', zipAttachmentId: 'a' }],
    });
  });

  it('matches files/{id} in the zip to a bare record id', () => {
    expect(
      planZipRestore(['files/att-1'], new Set(['att-1'])),
    ).toEqual({
      outcome: 'apply',
      matchedIds: ['att-1'],
      skippedIds: [],
      matches: [{ recordId: 'att-1', zipAttachmentId: 'files/att-1' }],
    });
  });

  it('falls back to unique filename + size when UUIDs differ', () => {
    expect(
      planZipRestore(['zip-old'], new Set(['rec-new']), {
        files: [
          {
            attachmentId: 'zip-old',
            originalFilename: 'receipt.JPG',
            byteSize: 2048,
          },
        ],
        records: [
          {
            id: 'rec-new',
            originalFilename: 'receipt.jpg',
            byteSize: 2048,
          },
        ],
      }),
    ).toEqual({
      outcome: 'apply',
      matchedIds: ['rec-new'],
      skippedIds: [],
      matches: [{ recordId: 'rec-new', zipAttachmentId: 'zip-old' }],
    });
  });

  it('filename-matches the unmatched remainder after one UUID hit', () => {
    expect(
      planZipRestore(['uuid-hit', 'zip-old'], new Set(['uuid-hit', 'rec-new']), {
        files: [
          {
            attachmentId: 'uuid-hit',
            originalFilename: 'a.jpg',
            byteSize: 10,
          },
          {
            attachmentId: 'zip-old',
            originalFilename: 'receipt.jpg',
            byteSize: 2048,
          },
        ],
        records: [
          { id: 'uuid-hit', originalFilename: 'a.jpg', byteSize: 10 },
          {
            id: 'rec-new',
            originalFilename: 'receipt.jpg',
            byteSize: 2048,
          },
        ],
      }),
    ).toEqual({
      outcome: 'apply',
      matchedIds: ['uuid-hit', 'rec-new'],
      skippedIds: [],
      matches: [
        { recordId: 'uuid-hit', zipAttachmentId: 'uuid-hit' },
        { recordId: 'rec-new', zipAttachmentId: 'zip-old' },
      ],
    });
  });

  it('does not filename-match when two records share name and size', () => {
    expect(
      planZipRestore(['zip-a'], new Set(['rec-1', 'rec-2']), {
        files: [
          {
            attachmentId: 'zip-a',
            originalFilename: 'image.jpg',
            byteSize: 100,
          },
        ],
        records: [
          { id: 'rec-1', originalFilename: 'image.jpg', byteSize: 100 },
          { id: 'rec-2', originalFilename: 'image.jpg', byteSize: 100 },
        ],
      }),
    ).toEqual({
      outcome: 'reject_all',
      reason: 'no_matches',
    });
  });
});
