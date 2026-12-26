import { Buffer } from 'buffer';
import JSZip from 'jszip';

import type { AppDatabase } from '@/storage/local/dbWrite';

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
    if (mockFailOnMove > 0 && mockMoveCount === mockFailOnMove) {
      throw new Error('disk full');
    }
    const data = mockFiles.get(from);
    if (data == null) throw new Error(`missing part ${from}`);
    mockFiles.delete(from);
    mockFiles.set(to, data);
  }),
}));

type MetadataRow = {
  id: string;
  user_id: string;
  original_filename: string;
  content_type: string | null;
  byte_size: number;
  updated_at: string;
};

function createMetadataDb(seed: Record<string, MetadataRow[]>) {
  const store: Record<string, MetadataRow[]> = Object.fromEntries(
    Object.entries(seed).map(([k, v]) => [k, v.map((r) => ({ ...r }))]),
  );
  let inTxn = false;
  let failUpdateTable: string | null = null;
  const execAsync = jest.fn(async (sql: string) => {
    if (sql === 'BEGIN IMMEDIATE') inTxn = true;
    if (sql === 'COMMIT' || sql === 'ROLLBACK') inTxn = false;
  });
  const db = {
    isInTransactionSync: () => inTxn,
    execAsync,
    getFirstAsync: jest.fn(
      async (sql: string, attachmentId: string, userId: string) => {
        const table = sql.match(/FROM\s+(\w+)/i)?.[1];
        if (!table) return null;
        return (
          store[table]?.find(
            (r) => r.id === attachmentId && r.user_id === userId,
          ) ?? null
        );
      },
    ),
    runAsync: jest.fn(async (sql: string, ...params: unknown[]) => {
      const table = sql.match(/UPDATE\s+(\w+)\s+SET/i)?.[1];
      if (!table) throw new Error(`unexpected sql: ${sql}`);
      if (failUpdateTable === table) throw new Error('db locked');
      const row = store[table]?.find(
        (r) => r.id === params[4] && r.user_id === params[5],
      );
      if (!row) return { changes: 0, lastInsertRowId: 0 };
      row.original_filename = params[0] as string;
      row.content_type = params[1] as string | null;
      row.byte_size = params[2] as number;
      row.updated_at = params[3] as string;
      return { changes: 1, lastInsertRowId: 0 };
    }),
  };
  return {
    db: db as unknown as AppDatabase,
    store,
    execAsync,
    failUpdatesFor(table: string | null) {
      failUpdateTable = table;
    },
  };
}

function metadataRow(
  id: string,
  originalFilename: string,
  byteSize: number,
  contentType: string | null = null,
): MetadataRow {
  return {
    id,
    user_id: 'user-1',
    original_filename: originalFilename,
    content_type: contentType,
    byte_size: byteSize,
    updated_at: 'old',
  };
}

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

  it('rematches new-layout files omitted from the manifest by unique filename', async () => {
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
            relativePath: 'files/a.jpg',
          },
        ],
      }),
    );
    zip.file('files/a.jpg', '1');
    zip.file('files/My Receipt.jpg', 'hello');
    const raw = await zip.generateAsync({ type: 'nodebuffer' });
    mockFiles.set('file:///cache/spaced.zip', Buffer.from(raw).toString('base64'));

    const result = await importAttachmentsZip('file:///cache/spaced.zip', [
      { id: 'a', originalFilename: 'a.jpg', byteSize: 1 },
      { id: 'b', originalFilename: 'My Receipt.jpg', byteSize: 5 },
    ]);
    expect(result.restored).toEqual(['a', 'b']);
    expect(result.skipped).toEqual([]);
    expect(mockFiles.get('file:///docs/attachments/b')).toBe(
      Buffer.from('hello').toString('base64'),
    );
  });

  it('updates DB byte_size from the restored bytes when a member was omitted from the manifest', async () => {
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
    zip.file('files/b.jpg', 'hello');
    const raw = await zip.generateAsync({ type: 'nodebuffer' });
    mockFiles.set('file:///cache/extra.zip', Buffer.from(raw).toString('base64'));
    const { db, store } = createMetadataDb({
      transaction_attachments: [metadataRow('a', 'a.jpg', 1, 'image/jpeg')],
      account_note_attachments: [metadataRow('b', 'b.jpg', 1)],
    });

    const result = await importAttachmentsZip(
      'file:///cache/extra.zip',
      [
        { id: 'a', originalFilename: 'a.jpg', byteSize: 1 },
        { id: 'b', originalFilename: 'b.jpg', byteSize: 1 },
      ],
      { db, userId: 'user-1' },
    );

    expect(result.restored).toEqual(['a', 'b']);
    expect(store.account_note_attachments[0]!.byte_size).toBe(5);
    expect(store.account_note_attachments[0]!.original_filename).toBe('b.jpg');
    expect(store.account_note_attachments[0]!.content_type).toBeNull();
    expect(store.transaction_attachments[0]!.updated_at).toBe('old');
  });

  it('syncs manifest filename, content type and size to stale DB metadata', async () => {
    const zip = new JSZip();
    zip.file(
      'manifest.json',
      JSON.stringify({
        formatVersion: 1,
        exportedAt: '2026-08-29T00:00:00.000Z',
        files: [
          {
            attachmentId: 'att-1',
            originalFilename: 'receipt.jpg',
            contentType: 'image/jpeg',
            byteSize: 5,
            relativePath: 'files/receipt.jpg',
          },
        ],
      }),
    );
    zip.file('files/receipt.jpg', 'hello');
    const raw = await zip.generateAsync({ type: 'nodebuffer' });
    mockFiles.set('file:///cache/sync.zip', Buffer.from(raw).toString('base64'));
    const { db, store } = createMetadataDb({
      bill_tracker_note_attachments: [metadataRow('att-1', 'old.jpg', 1)],
    });

    await importAttachmentsZip(
      'file:///cache/sync.zip',
      [{ id: 'att-1', originalFilename: 'old.jpg', byteSize: 1 }],
      { db, userId: 'user-1' },
    );

    const row = store.bill_tracker_note_attachments[0]!;
    expect(row.byte_size).toBe(5);
    expect(row.original_filename).toBe('receipt.jpg');
    expect(row.content_type).toBe('image/jpeg');
  });

  it('rolls restored bytes back when metadata sync fails', async () => {
    const zip = new JSZip();
    zip.file(
      'manifest.json',
      JSON.stringify({
        formatVersion: 1,
        exportedAt: '2026-08-29T00:00:00.000Z',
        files: [
          {
            attachmentId: 'att-1',
            originalFilename: 'receipt.jpg',
            contentType: 'image/jpeg',
            byteSize: 5,
            relativePath: 'files/receipt.jpg',
          },
        ],
      }),
    );
    zip.file('files/receipt.jpg', 'hello');
    const raw = await zip.generateAsync({ type: 'nodebuffer' });
    mockFiles.set('file:///cache/fail-sync.zip', Buffer.from(raw).toString('base64'));
    const old = Buffer.from('old-bytes').toString('base64');
    mockFiles.set('file:///docs/attachments/att-1', old);
    const { db, store, failUpdatesFor, execAsync } = createMetadataDb({
      transaction_attachments: [metadataRow('att-1', 'receipt.jpg', 1)],
    });
    failUpdatesFor('transaction_attachments');

    await expect(
      importAttachmentsZip(
        'file:///cache/fail-sync.zip',
        [{ id: 'att-1', originalFilename: 'receipt.jpg', byteSize: 1 }],
        { db, userId: 'user-1' },
      ),
    ).rejects.toThrow(/No files were written/i);

    expect(mockFiles.get('file:///docs/attachments/att-1')).toBe(old);
    expect(store.transaction_attachments[0]!.byte_size).toBe(1);
    expect(execAsync.mock.calls.some(([sql]) => sql === 'ROLLBACK')).toBe(true);
  });

  it('preserves existing dest files when a later overwrite move fails', async () => {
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
    const oldA = Buffer.from('old-a').toString('base64');
    const oldB = Buffer.from('old-b').toString('base64');
    mockFiles.set('file:///docs/attachments/a', oldA);
    mockFiles.set('file:///docs/attachments/b', oldB);
    // 1 a→bak, 2 part-a→a, 3 b→bak, 4 part-b→b (fail), rollback restores.
    mockFailOnMove = 4;

    await expect(
      importAttachmentsZip('file:///cache/two.zip', [
        { id: 'a', originalFilename: 'a.jpg', byteSize: 1 },
        { id: 'b', originalFilename: 'b.jpg', byteSize: 1 },
      ]),
    ).rejects.toThrow(/No files were written/i);

    expect(mockFiles.get('file:///docs/attachments/a')).toBe(oldA);
    expect(mockFiles.get('file:///docs/attachments/b')).toBe(oldB);
    expect([...mockFiles.keys()].some((k) => k.endsWith('.bak'))).toBe(false);
    expect([...mockFiles.keys()].some((k) => k.endsWith('.part'))).toBe(false);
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
