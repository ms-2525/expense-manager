import { ZodError } from 'zod';

import type { AppDatabase } from '@/storage/local/dbWrite';

import { MATCH_FORMAT_ERROR } from '../domain';
import {
  SmsMappingError,
  clearSmsMappingCategoryRefs,
  clearSmsMappingPayeeRefs,
  clearSmsMappingSubcategoryRefs,
  createSmsMapping,
  deleteSmsMapping,
  listSmsMappings,
  updateSmsMapping,
} from '../storage/store';

jest.mock('@/storage/local/dbWrite', () => ({
  runDbWrite: async <T>(task: () => Promise<T>) => task(),
  withDbTransaction: async (_db: unknown, task: () => Promise<void>) => {
    await task();
  },
}));

let mockIdSeq = 0;
jest.mock('@/storage/local/ids', () => ({
  newId: () => {
    mockIdSeq += 1;
    return `map-${mockIdSeq}`;
  },
  nowIso: () => '2026-09-13T00:00:00.000Z',
}));

type Row = Record<string, unknown>;

function createMemoryDb() {
  const rows: Row[] = [];

  function updateRows(
    predicate: (row: Row) => boolean,
    patch: (row: Row) => void,
  ) {
    for (const row of rows) {
      if (predicate(row)) patch(row);
    }
  }

  const db = {
    async getAllAsync<T>(sql: string, ...params: unknown[]): Promise<T[]> {
      if (!sql.includes('FROM sms_mappings')) return [] as T[];
      const userId = params[0];
      return rows.filter((r) => r.user_id === userId) as T[];
    },
    async getFirstAsync<T>(sql: string, ...params: unknown[]): Promise<T | null> {
      if (!sql.includes('FROM sms_mappings')) return null;
      const [id, userId] = params;
      return (
        (rows.find((r) => r.id === id && r.user_id === userId) as T) ?? null
      );
    },
    async runAsync(sql: string, ...params: unknown[]) {
      if (sql.startsWith('INSERT INTO sms_mappings')) {
        rows.push({
          id: params[0],
          user_id: params[1],
          match: params[2],
          category_id: params[3],
          subcategory_id: params[4],
          payee_id: params[5],
          created_at: params[6],
          updated_at: params[7],
        });
        return;
      }
      if (sql.startsWith('DELETE FROM sms_mappings')) {
        const [id, userId] = params;
        const idx = rows.findIndex((r) => r.id === id && r.user_id === userId);
        if (idx >= 0) rows.splice(idx, 1);
        return;
      }
      if (sql.includes('SET subcategory_id = NULL') && sql.includes('IN (')) {
        // Stand-in for “subcategory belongs to the deleted category”:
        // the fixture has no subcategory→category map, so clear any sub ref.
        const [updatedAt] = params as [string];
        updateRows(
          (r) => r.subcategory_id != null,
          (r) => {
            r.subcategory_id = null;
            r.updated_at = updatedAt;
          },
        );
        return;
      }
      if (
        sql.includes('SET category_id = NULL') &&
        sql.includes('AND category_id = ?')
      ) {
        const [updatedAt, , categoryId] = params as [string, string, string];
        updateRows(
          (r) => r.category_id === categoryId,
          (r) => {
            r.category_id = null;
            r.updated_at = updatedAt;
          },
        );
        return;
      }
      if (sql.includes('SET subcategory_id = NULL')) {
        const [updatedAt, , subcategoryId] = params as [
          string,
          string,
          string,
        ];
        updateRows(
          (r) => r.subcategory_id === subcategoryId,
          (r) => {
            r.subcategory_id = null;
            r.updated_at = updatedAt;
          },
        );
        return;
      }
      if (sql.includes('SET payee_id = NULL')) {
        const [updatedAt, , payeeId] = params as [string, string, string];
        updateRows(
          (r) => r.payee_id === payeeId,
          (r) => {
            r.payee_id = null;
            r.updated_at = updatedAt;
          },
        );
        return;
      }
      if (sql.startsWith('UPDATE sms_mappings')) {
        const [
          match,
          categoryId,
          subcategoryId,
          payeeId,
          updatedAt,
          id,
          userId,
        ] = params;
        const row = rows.find((r) => r.id === id && r.user_id === userId);
        if (!row) return;
        Object.assign(row, {
          match,
          category_id: categoryId,
          subcategory_id: subcategoryId,
          payee_id: payeeId,
          updated_at: updatedAt,
        });
      }
    },
  };

  return { db: db as unknown as AppDatabase, rows };
}

describe('sms mapping storage CRUD', () => {
  beforeEach(() => {
    mockIdSeq = 0;
  });

  it('saves match text with optional category / subcategory / payee', async () => {
    const { db } = createMemoryDb();
    const created = await createSmsMapping(db, 'u1', {
      match: '(netflix)',
      categoryId: 'subs',
      subcategoryId: 'ott',
      payeeId: 'netflix',
    });
    expect(created).toEqual({
      id: 'map-1',
      match: '(netflix)',
      categoryId: 'subs',
      subcategoryId: 'ott',
      payeeId: 'netflix',
    });
    expect(await listSmsMappings(db, 'u1')).toEqual([created]);
  });

  it('stores a payee-only mapping with blank fields as null', async () => {
    const { db } = createMemoryDb();
    const created = await createSmsMapping(db, 'u1', {
      match: '(zomato)',
      payeeId: 'zomato',
    });
    expect(created.categoryId).toBeNull();
    expect(created.subcategoryId).toBeNull();
    expect(created.payeeId).toBe('zomato');
  });

  it('saves unique groups of the same word side by side', async () => {
    const { db } = createMemoryDb();
    await createSmsMapping(db, 'u1', { match: '(swiggy+upi)' });
    await createSmsMapping(db, 'u1', { match: '(swiggy+neft)' });
    expect(await listSmsMappings(db, 'u1')).toHaveLength(2);
  });

  it('rejects invalid match text with the engine format error', async () => {
    const { db } = createMemoryDb();
    await expect(
      createSmsMapping(db, 'u1', { match: 'swiggy+upi' }),
    ).rejects.toThrow(MATCH_FORMAT_ERROR);
    expect(await listSmsMappings(db, 'u1')).toHaveLength(0);
  });

  it('rejects a lone group next to a tighter group of the same word', async () => {
    const { db } = createMemoryDb();
    await createSmsMapping(db, 'u1', { match: '(swiggy+upi)' });
    await expect(
      createSmsMapping(db, 'u1', { match: '(swiggy)' }),
    ).rejects.toThrow(/\(swiggy\+upi\)/);
    expect(await listSmsMappings(db, 'u1')).toHaveLength(1);
  });

  it('rejects a subcategory without a category', async () => {
    const { db } = createMemoryDb();
    try {
      await createSmsMapping(db, 'u1', {
        match: '(netflix)',
        subcategoryId: 'ott',
      });
      throw new Error('expected ZodError');
    } catch (e) {
      expect(e).toBeInstanceOf(ZodError);
      expect((e as ZodError).issues[0]?.message).toMatch(
        /category before a subcategory/i,
      );
    }
  });

  it('editing a mapping does not conflict with itself', async () => {
    const { db } = createMemoryDb();
    const created = await createSmsMapping(db, 'u1', {
      match: '(swiggy+upi)',
      categoryId: 'food',
    });
    const updated = await updateSmsMapping(db, 'u1', created.id, {
      match: '(swiggy+upi)',
      payeeId: 'swiggy',
    });
    expect(updated.match).toBe('(swiggy+upi)');
    expect(updated.categoryId).toBeNull();
    expect(updated.payeeId).toBe('swiggy');
  });

  it('editing a mapping onto another live mapping is rejected', async () => {
    const { db } = createMemoryDb();
    await createSmsMapping(db, 'u1', { match: '(swiggy+upi)' });
    const zomato = await createSmsMapping(db, 'u1', { match: '(zomato)' });
    await expect(
      updateSmsMapping(db, 'u1', zomato.id, { match: '(swiggy)' }),
    ).rejects.toBeInstanceOf(SmsMappingError);
    expect((await listSmsMappings(db, 'u1'))[1]?.match).toBe('(zomato)');
  });

  it('delete removes only that row', async () => {
    const { db } = createMemoryDb();
    const m1 = await createSmsMapping(db, 'u1', { match: '(swiggy)' });
    const m2 = await createSmsMapping(db, 'u1', { match: '(zomato)' });
    await deleteSmsMapping(db, 'u1', m1.id);
    expect((await listSmsMappings(db, 'u1')).map((m) => m.id)).toEqual([m2.id]);
  });

  it('keeps mappings isolated per user', async () => {
    const { db } = createMemoryDb();
    await createSmsMapping(db, 'u1', { match: '(swiggy)' });
    expect(await listSmsMappings(db, 'u2')).toHaveLength(0);
  });

  it('clears deleted master refs instead of losing the rule', async () => {
    const { db, rows } = createMemoryDb();
    await createSmsMapping(db, 'u1', {
      match: '(netflix)',
      categoryId: 'subs',
      subcategoryId: 'ott',
      payeeId: 'netflix',
    });

    await clearSmsMappingSubcategoryRefs(db, 'u1', 'ott');
    expect(rows[0]!.subcategory_id).toBeNull();
    expect(rows[0]!.category_id).toBe('subs');

    await clearSmsMappingPayeeRefs(db, 'u1', 'netflix');
    expect(rows[0]!.payee_id).toBeNull();

    await clearSmsMappingCategoryRefs(db, 'u1', 'subs');
    expect(rows[0]!.category_id).toBeNull();
  });
});
