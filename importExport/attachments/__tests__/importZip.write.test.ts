import { Buffer } from 'buffer';
import JSZip from 'jszip';

import { importAttachmentsZip } from '../importZip';

const mockFiles = new Map<string, string>();
let mockMoveCount = 0;
let mockFailOnMove = 0;

jest.mock('@/storage/local/attachments', () => ({
  absoluteAttachmentUri: (key: string) => `file:///docs/${key}`,
  relativeStorageKey: (id: string) => `attachments/${id}`,
  ensureAttachmentsDirectory: async () => undefined,
}));

jest.mock('expo-file-system/legacy', () => ({
  EncodingType: { Base64: 'base64', UTF8: 'utf8' },
  documentDirectory: 'file:///docs/',
  readAsStringAsync: jest.fn(async (uri: string) => {
    const body = mockFiles.get(uri);
    if (body == null) throw new Error(`missing ${uri}`);
    return body;
  }),
  writeAsStringAsync: jest.fn(async (uri: string, data: string) => {
    mockFiles.set(uri, data);
  }),
  getInfoAsync: jest.fn(async (uri: string) => ({
    exists: mockFiles.has(uri),
    isDirectory: false,
    uri,
  })),
  deleteAsync: jest.fn(async (uri: string) => {
    mockFiles.delete(uri);
  }),
  moveAsync: jest.fn(async ({ from, to }: { from: string; to: string }) => {
    mockMoveCount += 1;
    if (mockFailOnMove > 0 && mockMoveCount >= mockFailOnMove) {
      throw new Error('disk full');
    }
    const data = mockFiles.get(from);
    if (data == null) throw new Error(`missing part ${from}`);
    mockFiles.delete(from);
    mockFiles.set(to, data);
  }),
}));

async function zipUriWithBytes(
  attachmentId: string,
  body: string,
  byteSize = Buffer.byteLength(body),
): Promise<string> {
  const zip = new JSZip();
  zip.file(
    'manifest.json',
    JSON.stringify({
      formatVersion: 1,
      exportedAt: '2026-08-29T00:00:00.000Z',
      files: [
        {
          attachmentId,
          originalFilename: 'receipt.jpg',
          contentType: 'image/jpeg',
          byteSize,
          relativePath: `files/${attachmentId}`,
        },
      ],
    }),
  );
  zip.file(`files/${attachmentId}`, body);
  const raw = await zip.generateAsync({ type: 'nodebuffer' });
  const uri = 'file:///cache/att.zip';
  mockFiles.set(uri, Buffer.from(raw).toString('base64'));
  return uri;
}

describe('importAttachmentsZip writes', () => {
  const records = [
    { id: 'att-1', originalFilename: 'receipt.jpg', byteSize: 2 },
  ];

  beforeEach(() => {
    mockFiles.clear();
    mockMoveCount = 0;
    mockFailOnMove = 0;
  });

  it('writes attachments/{id} when size matches', async () => {
    const uri = await zipUriWithBytes('att-1', 'ok');
    const result = await importAttachmentsZip(uri, records);
    expect(result.restored).toEqual(['att-1']);
    expect(mockFiles.has('file:///docs/attachments/att-1')).toBe(true);
    expect(mockFiles.has('file:///docs/attachments/att-1.part')).toBe(false);
  });

  it('writes files/ members omitted from the manifest', async () => {
    const zip = new JSZip();
    zip.file(
      'manifest.json',
      JSON.stringify({
        formatVersion: 1,
        exportedAt: '2026-08-29T00:00:00.000Z',
        files: [
          {
            attachmentId: 'a',
            originalFilename: 'a.jpg',
            contentType: 'image/jpeg',
            byteSize: 1,
            relativePath: 'files/a',
          },
        ],
      }),
    );
    zip.file('files/a', '1');
    zip.file('files/b', '2');
    const raw = await zip.generateAsync({ type: 'nodebuffer' });
    mockFiles.set('file:///cache/extra.zip', Buffer.from(raw).toString('base64'));

    const result = await importAttachmentsZip('file:///cache/extra.zip', [
      { id: 'a', originalFilename: 'a.jpg', byteSize: 1 },
      { id: 'b', originalFilename: 'b.jpg', byteSize: 1 },
    ]);
    expect(result.restored).toEqual(['a', 'b']);
    expect(result.skipped).toEqual([]);
    expect(mockFiles.has('file:///docs/attachments/a')).toBe(true);
    expect(mockFiles.has('file:///docs/attachments/b')).toBe(true);
  });

  it('refuses a size mismatch with 0 files on disk', async () => {
    const uri = await zipUriWithBytes('att-1', 'too-big', 2);
    await expect(importAttachmentsZip(uri, records)).rejects.toThrow(
      /size does not match/i,
    );
    expect(mockFiles.has('file:///docs/attachments/att-1')).toBe(false);
  });

  it('rolls back dests when a later move throws', async () => {
    const zip = new JSZip();
    zip.file(
      'manifest.json',
      JSON.stringify({
        formatVersion: 1,
        exportedAt: '2026-08-29T00:00:00.000Z',
        files: [
          {
            attachmentId: 'a',
            originalFilename: 'a.jpg',
            contentType: 'image/jpeg',
            byteSize: 1,
            relativePath: 'files/a',
          },
          {
            attachmentId: 'b',
            originalFilename: 'b.jpg',
            contentType: 'image/jpeg',
            byteSize: 1,
            relativePath: 'files/b',
          },
        ],
      }),
    );
    zip.file('files/a', '1');
    zip.file('files/b', '2');
    const raw = await zip.generateAsync({ type: 'nodebuffer' });
    mockFiles.set('file:///cache/two.zip', Buffer.from(raw).toString('base64'));
    mockFailOnMove = 2;

    await expect(
      importAttachmentsZip('file:///cache/two.zip', [
        { id: 'a', originalFilename: 'a.jpg', byteSize: 1 },
        { id: 'b', originalFilename: 'b.jpg', byteSize: 1 },
      ]),
    ).rejects.toThrow(/No files were written/i);

    expect(mockFiles.has('file:///docs/attachments/a')).toBe(false);
    expect(mockFiles.has('file:///docs/attachments/b')).toBe(false);
    expect(
      [...mockFiles.keys()].some((k) => k.endsWith('.part')),
    ).toBe(false);
  });
});
