import {
  absoluteAttachmentUri,
  attachmentBytesExist,
  createAttachment,
  deleteAttachment,
  getAttachment,
  listAttachmentsForTransaction,
  purgeAttachmentBytesForTransaction,
  updateAttachmentOriginalFilename,
  relativeStorageKey,
  withAttachmentPresence,
} from '../attachments';
import type { AppDatabase } from '../db';

jest.mock('expo-crypto', () => {
  let n = 0;
  return {
    randomUUID: jest.fn(() => {
      n += 1;
      return `att-id-${n}`;
    }),
  };
});

const mockDeletedKeys: string[] = [];
const mockExistingKeys = new Set<string>();

jest.mock('expo-file-system/legacy', () => ({
  documentDirectory: 'file:///docs/',
  getInfoAsync: jest.fn(async (uri: string) => {
    const key = uri.replace('file:///docs/', '');
    return {
      exists: mockExistingKeys.has(key),
      isDirectory: false,
      uri,
    };
  }),
  deleteAsync: jest.fn(async (uri: string) => {
    const key = uri.replace('file:///docs/', '');
    mockDeletedKeys.push(key);
    mockExistingKeys.delete(key);
  }),
  makeDirectoryAsync: jest.fn(async () => undefined),
}));

type Row = Record<string, unknown>;

function createMemoryDb() {
  const attachments: Row[] = [];
  let inTxn = false;

  const db = {
    isInTransactionSync: () => inTxn,
    async execAsync(sql: string) {
      if (sql === 'BEGIN IMMEDIATE') inTxn = true;
      if (sql === 'COMMIT' || sql === 'ROLLBACK') inTxn = false;
    },
    async getAllAsync<T>(sql: string, ...params: unknown[]): Promise<T[]> {
      if (
        sql.includes('FROM transaction_attachments') &&
        sql.includes('transaction_id')
      ) {
        const [userId, transactionId] = params as [string, string];
        return attachments
          .filter(
            (a) =>
              a.user_id === userId && a.transaction_id === transactionId,
          )
          .sort((a, b) =>
            String(a.created_at).localeCompare(String(b.created_at)),
          ) as T[];
      }
      if (sql.includes('FROM transaction_attachments')) {
        const [userId] = params as [string];
        return attachments.filter((a) => a.user_id === userId) as T[];
      }
      return [] as T[];
    },
    async getFirstAsync<T>(
      sql: string,
      ...params: unknown[]
    ): Promise<T | null> {
      if (sql.includes('FROM transaction_attachments') && sql.includes('id =')) {
        const [id, userId] = params as [string, string];
        const row = attachments.find(
          (a) => a.id === id && a.user_id === userId,
        );
        return (row as T) ?? null;
      }
      return null;
    },
    async runAsync(sql: string, ...params: unknown[]) {
      if (sql.startsWith('INSERT INTO transaction_attachments')) {
        attachments.push({
          id: params[0],
          user_id: params[1],
          transaction_id: params[2],
          original_filename: params[3],
          content_type: params[4],
          byte_size: params[5],
          storage_key: params[6],
          created_at: params[7],
          updated_at: params[8],
        });
        return { changes: 1, lastInsertRowId: 0 };
      }
      if (sql.startsWith('UPDATE transaction_attachments')) {
        const [filename, updatedAt, id, userId] = params as [
          string,
          string,
          string,
          string,
        ];
        const row = attachments.find(
          (a) => a.id === id && a.user_id === userId,
        );
        if (!row) return { changes: 0, lastInsertRowId: 0 };
        row.original_filename = filename;
        row.updated_at = updatedAt;
        return { changes: 1, lastInsertRowId: 0 };
      }
      if (sql.startsWith('DELETE FROM transaction_attachments')) {
        const [id, userId] = params as [string, string];
        const before = attachments.length;
        for (let i = attachments.length - 1; i >= 0; i -= 1) {
          if (
            attachments[i].id === id &&
            attachments[i].user_id === userId
          ) {
            attachments.splice(i, 1);
          }
        }
        return { changes: before - attachments.length, lastInsertRowId: 0 };
      }
      return { changes: 0, lastInsertRowId: 0 };
    },
  };

  return { db: db as unknown as AppDatabase, attachments };
}

describe('attachment storage', () => {
  beforeEach(() => {
    mockDeletedKeys.length = 0;
    mockExistingKeys.clear();
  });

  it('builds a local relative storage key (never a remote URL)', () => {
    expect(relativeStorageKey('abc')).toBe('attachments/abc');
    expect(absoluteAttachmentUri('attachments/abc')).toBe(
      'file:///docs/attachments/abc',
    );
    expect(absoluteAttachmentUri('attachments/abc')).not.toMatch(
      /^https?:/i,
    );
  });

  it('refuses a storage key that would leave the attachments folder', () => {
    expect(() => relativeStorageKey('../secret')).toThrow(/invalid/i);
  });

  it('creates and lists attachment metadata', async () => {
    const { db } = createMemoryDb();
    const created = await createAttachment(
      db,
      'user-1',
      {
        transactionId: 'tx-1',
        originalFilename: 'receipt.jpg',
        contentType: 'image/jpeg',
        byteSize: 1200,
      },
      { planTier: 'subscribed' },
    );

    expect(created.id).toBe('att-id-1');
    expect(created.storageKey).toBe('attachments/att-id-1');
    expect(created.byteSize).toBe(1200);

    const listed = await listAttachmentsForTransaction(db, 'user-1', 'tx-1');
    expect(listed).toHaveLength(1);
    expect(listed[0].originalFilename).toBe('receipt.jpg');
  });

  it('rejects create over the 5-file cap', async () => {
    const { db } = createMemoryDb();
    for (let i = 0; i < 5; i += 1) {
      await createAttachment(
        db,
        'user-1',
        {
          transactionId: 'tx-1',
          originalFilename: `f${i}.jpg`,
          contentType: 'image/jpeg',
          byteSize: 10,
        },
        { planTier: 'subscribed' },
      );
    }
    await expect(
      createAttachment(
        db,
        'user-1',
        {
          transactionId: 'tx-1',
          originalFilename: 'too-many.jpg',
          contentType: 'image/jpeg',
          byteSize: 10,
        },
        { planTier: 'subscribed' },
      ),
    ).rejects.toThrow(/5/i);
  });

  it('blocks free-tier mutate (explicit and default)', async () => {
    const { db } = createMemoryDb();
    await expect(
      createAttachment(
        db,
        'user-1',
        {
          transactionId: 'tx-1',
          originalFilename: 'a.jpg',
          contentType: 'image/jpeg',
          byteSize: 10,
        },
        { planTier: 'free' },
      ),
    ).rejects.toThrow(/subscribe/i);
    await expect(
      createAttachment(db, 'user-1', {
        transactionId: 'tx-1',
        originalFilename: 'b.jpg',
        contentType: 'image/jpeg',
        byteSize: 10,
      }),
    ).rejects.toThrow(/subscribe/i);
  });

  it('resolves present vs missing from filesystem', async () => {
    const { db } = createMemoryDb();
    const created = await createAttachment(
      db,
      'user-1',
      {
        transactionId: 'tx-1',
        originalFilename: 'a.jpg',
        contentType: 'image/jpeg',
        byteSize: 10,
      },
      { planTier: 'subscribed' },
    );

    expect(await attachmentBytesExist(created.storageKey)).toBe(false);
    expect((await withAttachmentPresence(created)).presence).toBe('missing');

    mockExistingKeys.add(created.storageKey);
    expect(await attachmentBytesExist(created.storageKey)).toBe(true);
    expect((await withAttachmentPresence(created)).presence).toBe('present');
  });

  it('deletes row and bytes', async () => {
    const { db, attachments } = createMemoryDb();
    const created = await createAttachment(
      db,
      'user-1',
      {
        transactionId: 'tx-1',
        originalFilename: 'a.jpg',
        contentType: 'image/jpeg',
        byteSize: 10,
      },
      { planTier: 'subscribed' },
    );
    mockExistingKeys.add(created.storageKey);

    await deleteAttachment(db, 'user-1', created.id, {
      planTier: 'subscribed',
    });
    expect(attachments).toHaveLength(0);
    expect(mockDeletedKeys).toContain(created.storageKey);
    expect(await getAttachment(db, 'user-1', created.id)).toBeNull();
  });

  it('renames the label without moving the storage key', async () => {
    const { db } = createMemoryDb();
    const created = await createAttachment(
      db,
      'user-1',
      {
        transactionId: 'tx-1',
        originalFilename: 'receipt.JPG',
        contentType: 'image/jpeg',
        byteSize: 10,
      },
      { planTier: 'subscribed' },
    );
    const storageKey = created.storageKey;

    const renamed = await updateAttachmentOriginalFilename(
      db,
      'user-1',
      created.id,
      'hotel bill',
    );
    expect(renamed.originalFilename).toBe('hotel bill.JPG');
    expect(renamed.storageKey).toBe(storageKey);
    expect(renamed.storageKey).toBe(`attachments/${created.id}`);

    await expect(
      updateAttachmentOriginalFilename(db, 'user-1', created.id, 'a/b'),
    ).rejects.toThrow(/Remove/);
  });

  it('purges bytes for a transaction (cascade prep)', async () => {
    const { db } = createMemoryDb();
    const a = await createAttachment(
      db,
      'user-1',
      {
        transactionId: 'tx-1',
        originalFilename: 'a.jpg',
        contentType: 'image/jpeg',
        byteSize: 10,
      },
      { planTier: 'subscribed' },
    );
    const b = await createAttachment(
      db,
      'user-1',
      {
        transactionId: 'tx-1',
        originalFilename: 'b.pdf',
        contentType: 'application/pdf',
        byteSize: 20,
      },
      { planTier: 'subscribed' },
    );
    mockExistingKeys.add(a.storageKey);
    mockExistingKeys.add(b.storageKey);

    await purgeAttachmentBytesForTransaction(db, 'user-1', 'tx-1');
    expect(mockDeletedKeys).toEqual(
      expect.arrayContaining([a.storageKey, b.storageKey]),
    );
  });
});
