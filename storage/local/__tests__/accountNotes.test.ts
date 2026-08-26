import {
  accountNoteHasContent,
  createAccountNoteAttachment,
  deleteAccountNoteForAccount,
  getAccountNote,
  listAccountIdsWithNotes,
  listAccountNoteAttachmentStorageKeysForAccount,
  listAttachmentsForAccountNote,
  saveAccountNoteBody,
  updateAccountNoteAttachmentOriginalFilename,
} from '../accountNotes';
import { purgeAttachmentBytesByKeys } from '../attachments';
import type { AppDatabase } from '../db';

jest.mock('expo-crypto', () => {
  let n = 0;
  return {
    randomUUID: jest.fn(() => {
      n += 1;
      return `note-id-${n}`;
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
  const notes: Row[] = [];
  const attachments: Row[] = [];
  let inTxn = false;

  const db = {
    isInTransactionSync: () => inTxn,
    async execAsync(sql: string) {
      if (sql === 'BEGIN IMMEDIATE') inTxn = true;
      if (sql === 'COMMIT' || sql === 'ROLLBACK') inTxn = false;
    },
    async getAllAsync<T>(sql: string, ...params: unknown[]): Promise<T[]> {
      if (sql.includes('FROM account_notes n') && sql.includes('EXISTS')) {
        const [userId] = params as [string];
        return notes
          .filter((n) => {
            if (n.user_id !== userId) return false;
            const body = String(n.body ?? '');
            if (body.trim().length > 0) return true;
            return attachments.some((a) => a.account_note_id === n.id);
          })
          .map((n) => ({ account_id: n.account_id })) as T[];
      }
      if (sql.includes('FROM account_notes') && sql.includes('SELECT account_id')) {
        const [userId] = params as [string];
        return notes
          .filter((n) => n.user_id === userId)
          .map((n) => ({ account_id: n.account_id })) as T[];
      }
      if (
        sql.includes('FROM account_note_attachments') &&
        sql.includes('INNER JOIN')
      ) {
        const [userId, accountId] = params as [string, string];
        const note = notes.find(
          (n) => n.user_id === userId && n.account_id === accountId,
        );
        if (!note) return [] as T[];
        return attachments
          .filter((a) => a.account_note_id === note.id)
          .map((a) => ({ storage_key: a.storage_key })) as T[];
      }
      if (
        sql.includes('FROM account_note_attachments') &&
        sql.includes('account_note_id')
      ) {
        const [userId, noteId] = params as [string, string];
        return attachments
          .filter(
            (a) => a.user_id === userId && a.account_note_id === noteId,
          )
          .sort((a, b) =>
            String(a.created_at).localeCompare(String(b.created_at)),
          ) as T[];
      }
      return [] as T[];
    },
    async getFirstAsync<T>(
      sql: string,
      ...params: unknown[]
    ): Promise<T | null> {
      if (sql.includes('FROM account_notes') && sql.includes('account_id')) {
        const [userId, accountId] = params as [string, string];
        const row = notes.find(
          (n) => n.user_id === userId && n.account_id === accountId,
        );
        return (row as T) ?? null;
      }
      if (sql.includes('FROM account_notes') && sql.includes('WHERE id')) {
        const [id, userId] = params as [string, string];
        const row = notes.find((n) => n.id === id && n.user_id === userId);
        return (row as T) ?? null;
      }
      if (sql.includes('FROM account_note_attachments') && sql.includes('WHERE id')) {
        const [id, userId] = params as [string, string];
        const row = attachments.find(
          (a) => a.id === id && a.user_id === userId,
        );
        return (row as T) ?? null;
      }
      return null;
    },
    async runAsync(sql: string, ...params: unknown[]) {
      if (sql.startsWith('INSERT INTO account_notes')) {
        const [id, userId, accountId, body, createdAt, updatedAt] = params as [
          string,
          string,
          string,
          string,
          string,
          string,
        ];
        notes.push({
          id,
          user_id: userId,
          account_id: accountId,
          body,
          created_at: createdAt,
          updated_at: updatedAt,
        });
        return { changes: 1, lastInsertRowId: 0 };
      }
      if (sql.startsWith('UPDATE account_note_attachments')) {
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
      if (sql.startsWith('UPDATE account_notes')) {
        const [body, updatedAt, id, userId] = params as [
          string,
          string,
          string,
          string,
        ];
        const row = notes.find((n) => n.id === id && n.user_id === userId);
        if (!row) return { changes: 0, lastInsertRowId: 0 };
        row.body = body;
        row.updated_at = updatedAt;
        return { changes: 1, lastInsertRowId: 0 };
      }
      if (sql.startsWith('DELETE FROM account_notes')) {
        const [userId, accountId] = params as [string, string];
        const idx = notes.findIndex(
          (n) => n.user_id === userId && n.account_id === accountId,
        );
        if (idx < 0) return { changes: 0, lastInsertRowId: 0 };
        const noteId = notes[idx]!.id;
        notes.splice(idx, 1);
        for (let i = attachments.length - 1; i >= 0; i -= 1) {
          if (attachments[i]!.account_note_id === noteId) {
            attachments.splice(i, 1);
          }
        }
        return { changes: 1, lastInsertRowId: 0 };
      }
      if (sql.startsWith('INSERT INTO account_note_attachments')) {
        const [
          id,
          userId,
          accountNoteId,
          originalFilename,
          contentType,
          byteSize,
          storageKey,
          createdAt,
          updatedAt,
        ] = params as [
          string,
          string,
          string,
          string,
          string | null,
          number,
          string,
          string,
          string,
        ];
        attachments.push({
          id,
          user_id: userId,
          account_note_id: accountNoteId,
          original_filename: originalFilename,
          content_type: contentType,
          byte_size: byteSize,
          storage_key: storageKey,
          created_at: createdAt,
          updated_at: updatedAt,
        });
        mockExistingKeys.add(storageKey);
        return { changes: 1, lastInsertRowId: 0 };
      }
      if (sql.startsWith('DELETE FROM account_note_attachments')) {
        const [id, userId] = params as [string, string];
        const idx = attachments.findIndex(
          (a) => a.id === id && a.user_id === userId,
        );
        if (idx < 0) return { changes: 0, lastInsertRowId: 0 };
        attachments.splice(idx, 1);
        return { changes: 1, lastInsertRowId: 0 };
      }
      return { changes: 0, lastInsertRowId: 0 };
    },
  };

  return { db: db as unknown as AppDatabase, notes, attachments };
}

describe('accountNotes storage', () => {
  beforeEach(() => {
    mockDeletedKeys.length = 0;
    mockExistingKeys.clear();
  });

  it('saves and reloads a note body', async () => {
    const { db } = createMemoryDb();
    const saved = await saveAccountNoteBody(db, 'u1', 'acc1', 'IFSC: 123');
    expect(saved.body).toBe('IFSC: 123');
    expect(await getAccountNote(db, 'u1', 'acc1')).toEqual(saved);
    expect(await listAccountIdsWithNotes(db, 'u1')).toEqual(new Set(['acc1']));
  });

  it('creates note attachments under caps and lists them', async () => {
    const { db } = createMemoryDb();
    const note = await saveAccountNoteBody(db, 'u1', 'acc1', 'x');
    const att = await createAccountNoteAttachment(
      db,
      'u1',
      {
        accountNoteId: note.id,
        originalFilename: 'passbook.jpg',
        contentType: 'image/jpeg',
        byteSize: 100,
      },
      { planTier: 'subscribed', id: 'att-1' },
    );
    expect(att.accountNoteId).toBe(note.id);
    const list = await listAttachmentsForAccountNote(db, 'u1', note.id);
    expect(list).toHaveLength(1);

    const renamed = await updateAccountNoteAttachmentOriginalFilename(
      db,
      'u1',
      att.id,
      'passbook scan',
    );
    expect(renamed.originalFilename).toBe('passbook scan.jpg');
    expect(renamed.storageKey).toBe(att.storageKey);
  });

  it('deleteAccountNoteForAccount wipes note and purges attachment bytes', async () => {
    const { db } = createMemoryDb();
    const note = await saveAccountNoteBody(db, 'u1', 'acc1', 'x');
    await createAccountNoteAttachment(
      db,
      'u1',
      {
        accountNoteId: note.id,
        originalFilename: 'a.jpg',
        contentType: 'image/jpeg',
        byteSize: 10,
      },
      { planTier: 'subscribed', id: 'att-wipe' },
    );
    await deleteAccountNoteForAccount(db, 'u1', 'acc1');
    expect(await getAccountNote(db, 'u1', 'acc1')).toBeNull();
    expect(mockDeletedKeys).toContain('attachments/att-wipe');
    expect(await listAccountIdsWithNotes(db, 'u1')).toEqual(new Set());
  });

  it('listAccountIdsWithNotes / accountNoteHasContent ignore whitespace-only empty pads', async () => {
    const { db } = createMemoryDb();
    await saveAccountNoteBody(db, 'u1', 'acc-empty', '   \n\t  ');
    expect(await accountNoteHasContent(db, 'u1', 'acc-empty')).toBe(false);
    expect(await listAccountIdsWithNotes(db, 'u1')).toEqual(new Set());

    await saveAccountNoteBody(db, 'u1', 'acc-text', 'IFSC');
    expect(await accountNoteHasContent(db, 'u1', 'acc-text')).toBe(true);
    expect(await listAccountIdsWithNotes(db, 'u1')).toEqual(
      new Set(['acc-text']),
    );

    const blank = await saveAccountNoteBody(db, 'u1', 'acc-att', '  ');
    await createAccountNoteAttachment(
      db,
      'u1',
      {
        accountNoteId: blank.id,
        originalFilename: 'passbook.jpg',
        contentType: 'image/jpeg',
        byteSize: 20,
      },
      { planTier: 'subscribed', id: 'att-only' },
    );
    expect(await accountNoteHasContent(db, 'u1', 'acc-att')).toBe(true);
    expect(await listAccountIdsWithNotes(db, 'u1')).toEqual(
      new Set(['acc-text', 'acc-att']),
    );
  });

  it('account-delete cascade contract: collect keys, wipe note rows, purge bytes', async () => {
    const { db, notes, attachments } = createMemoryDb();
    const note = await saveAccountNoteBody(db, 'u1', 'acc1', 'rituals');
    await createAccountNoteAttachment(
      db,
      'u1',
      {
        accountNoteId: note.id,
        originalFilename: 'scan.pdf',
        contentType: 'application/pdf',
        byteSize: 40,
      },
      { planTier: 'subscribed', id: 'att-cascade' },
    );

    const keys = await listAccountNoteAttachmentStorageKeysForAccount(
      db,
      'u1',
      'acc1',
    );
    expect(keys).toEqual(['attachments/att-cascade']);

    // Mirrors deleteAccount: FK CASCADE removes note + attachment rows, then bytes.
    const noteId = note.id;
    for (let i = attachments.length - 1; i >= 0; i -= 1) {
      if (attachments[i]!.account_note_id === noteId) {
        attachments.splice(i, 1);
      }
    }
    const noteIdx = notes.findIndex((n) => n.id === noteId);
    if (noteIdx >= 0) notes.splice(noteIdx, 1);
    await purgeAttachmentBytesByKeys(keys);

    expect(await getAccountNote(db, 'u1', 'acc1')).toBeNull();
    expect(await listAttachmentsForAccountNote(db, 'u1', noteId)).toEqual([]);
    expect(mockDeletedKeys).toContain('attachments/att-cascade');
  });
});
