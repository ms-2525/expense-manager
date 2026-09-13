import type { AppDatabase } from '@/storage/local/dbWrite';

import { phraseConflictMessage } from '../domain';
import {
  assertPayeeNameAvailable,
  copyPayeeAliases,
  deletePayeeAliases,
  listPayeeAliasesForPayee,
  movePayeeAliases,
  replacePayeeAliases,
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
    return `al-${mockIdSeq}`;
  },
  nowIso: () => '2026-09-13T00:00:00.000Z',
}));

type PayeeRow = {
  id: string;
  user_id: string;
  name: string;
  account_id: string | null;
};

type AliasRow = {
  id: string;
  user_id: string;
  payee_id: string;
  alias: string;
  sort_order: number;
  created_at: string;
};

function createMemoryDb(seed: {
  payees: PayeeRow[];
  aliases?: AliasRow[];
}) {
  const payees = seed.payees.map((row) => ({ ...row }));
  const aliases = (seed.aliases ?? []).map((row) => ({ ...row }));

  const db = {
    async getAllAsync<T>(sql: string, ...params: unknown[]): Promise<T[]> {
      if (sql.includes('FROM payees')) {
        const userId = params[0];
        const scoped = payees.filter((p) => p.user_id === userId);
        if (sql.includes('account_id IS NULL')) {
          return scoped.filter((p) => p.account_id == null) as T[];
        }
        if (sql.includes('account_id = ?')) {
          return scoped.filter((p) => p.account_id === params[1]) as T[];
        }
        return scoped as T[];
      }
      if (sql.includes('FROM payee_aliases')) {
        const userId = params[0];
        let rows = aliases.filter((a) => a.user_id === userId);
        if (sql.includes('INNER JOIN')) {
          const payeeIds = new Set(
            payees
              .filter((p) =>
                sql.includes('account_id IS NULL')
                  ? p.account_id == null
                  : p.account_id === params[1],
              )
              .map((p) => p.id),
          );
          rows = rows.filter((a) => payeeIds.has(a.payee_id));
        }
        if (sql.includes('AND payee_id = ?')) {
          rows = rows.filter((a) => a.payee_id === params[1]);
        }
        return rows
          .slice()
          .sort(
            (a, b) => a.sort_order - b.sort_order || (a.alias < b.alias ? -1 : 1),
          ) as T[];
      }
      return [] as T[];
    },
    async getFirstAsync<T>(sql: string, ...params: unknown[]): Promise<T | null> {
      if (sql.includes('FROM payees')) {
        const [userId, id] = params;
        return (
          (payees.find((p) => p.user_id === userId && p.id === id) as T) ??
          null
        );
      }
      return null;
    },
    async runAsync(sql: string, ...params: unknown[]) {
      if (sql.startsWith('DELETE FROM payee_aliases')) {
        const [userId, payeeId] = params;
        for (let i = aliases.length - 1; i >= 0; i -= 1) {
          if (
            aliases[i]!.user_id === userId &&
            aliases[i]!.payee_id === payeeId
          ) {
            aliases.splice(i, 1);
          }
        }
        return;
      }
      if (sql.startsWith('INSERT INTO payee_aliases')) {
        aliases.push({
          id: params[0] as string,
          user_id: params[1] as string,
          payee_id: params[2] as string,
          alias: params[3] as string,
          sort_order: params[4] as number,
          created_at: params[5] as string,
        });
        return;
      }
    },
  };

  return { db: db as unknown as AppDatabase, aliases };
}

describe('payee alias store', () => {
  beforeEach(() => {
    mockIdSeq = 0;
  });

  it('rejects a name that matches another payee alias', async () => {
    const { db } = createMemoryDb({
      payees: [
        {
          id: 'amz',
          user_id: 'u1',
          name: 'Amazon',
          account_id: null,
        },
      ],
      aliases: [
        {
          id: 'a1',
          user_id: 'u1',
          payee_id: 'amz',
          alias: 'APL',
          sort_order: 0,
          created_at: 't',
        },
      ],
    });
    await expect(
      assertPayeeNameAvailable(db, 'u1', 'apl', { accountId: null }),
    ).rejects.toThrow(phraseConflictMessage('apl'));
  });

  it('replaces aliases in add order and blocks a clash with another name', async () => {
    const { db } = createMemoryDb({
      payees: [
        {
          id: 'amz',
          user_id: 'u1',
          name: 'Amazon',
          account_id: null,
        },
        {
          id: 'hdfc',
          user_id: 'u1',
          name: 'HDFC',
          account_id: null,
        },
      ],
    });
    await expect(
      replacePayeeAliases(db, 'u1', 'amz', ['HDFC']),
    ).rejects.toThrow(phraseConflictMessage('HDFC'));

    const saved = await replacePayeeAliases(db, 'u1', 'amz', [
      'APL',
      'AMAZON PAY',
    ]);
    expect(saved).toEqual(['APL', 'AMAZON PAY']);
    expect(await listPayeeAliasesForPayee(db, 'u1', 'amz')).toEqual([
      'APL',
      'AMAZON PAY',
    ]);
  });

  it('rejects an intra-list duplicate ignoring case', async () => {
    const { db } = createMemoryDb({
      payees: [
        { id: 'amz', user_id: 'u1', name: 'Amazon', account_id: null },
      ],
    });
    await expect(
      replacePayeeAliases(db, 'u1', 'amz', ['APL', ' apl ']),
    ).rejects.toThrow(phraseConflictMessage('apl'));
    expect(await listPayeeAliasesForPayee(db, 'u1', 'amz')).toEqual([]);
  });

  it('rejects its own name as an alias', async () => {
    const { db } = createMemoryDb({
      payees: [
        { id: 'amz', user_id: 'u1', name: 'Amazon', account_id: null },
      ],
    });
    await expect(
      replacePayeeAliases(db, 'u1', 'amz', [' amazon ']),
    ).rejects.toThrow(phraseConflictMessage('amazon'));
  });

  it('allows the same phrase in a different master scope only', async () => {
    const { db } = createMemoryDb({
      payees: [
        { id: 'amz', user_id: 'u1', name: 'Amazon', account_id: null },
        { id: 'acc-payee', user_id: 'u1', name: 'Petrol', account_id: 'acc-1' },
      ],
      aliases: [
        {
          id: 'a1',
          user_id: 'u1',
          payee_id: 'amz',
          alias: 'APL',
          sort_order: 0,
          created_at: 't',
        },
      ],
    });
    // Same phrase on an account-wise payee: different pool, allowed.
    await replacePayeeAliases(db, 'u1', 'acc-payee', ['APL']);
    expect(await listPayeeAliasesForPayee(db, 'u1', 'acc-payee')).toEqual([
      'APL',
    ]);
    // A new name colliding with that account's alias is blocked in that scope.
    await expect(
      assertPayeeNameAvailable(db, 'u1', 'apl', { accountId: 'acc-1' }),
    ).rejects.toThrow(phraseConflictMessage('apl'));
    // …but stays available in the global scope.
    await expect(
      assertPayeeNameAvailable(db, 'u1', 'Petrol', { accountId: null }),
    ).resolves.toBeUndefined();
  });

  it('copies aliases with text and order for scope-clone targets', async () => {
    const { db } = createMemoryDb({
      payees: [
        { id: 'amz', user_id: 'u1', name: 'Amazon', account_id: null },
        { id: 'amz-a', user_id: 'u1', name: 'Amazon', account_id: 'acc-a' },
      ],
      aliases: [
        {
          id: 'a1',
          user_id: 'u1',
          payee_id: 'amz',
          alias: 'APL',
          sort_order: 0,
          created_at: 't',
        },
        {
          id: 'a2',
          user_id: 'u1',
          payee_id: 'amz',
          alias: 'AMAZON PAY',
          sort_order: 1,
          created_at: 't',
        },
      ],
    });
    await copyPayeeAliases(db, 'u1', 'amz', 'amz-a');
    expect(await listPayeeAliasesForPayee(db, 'u1', 'amz-a')).toEqual([
      'APL',
      'AMAZON PAY',
    ]);
    // Source untouched.
    expect(await listPayeeAliasesForPayee(db, 'u1', 'amz')).toEqual([
      'APL',
      'AMAZON PAY',
    ]);
  });

  it('moves aliases onto the merge survivor, skipping dupes, then clears source', async () => {
    const { db, aliases } = createMemoryDb({
      payees: [
        { id: 'cafe-a', user_id: 'u1', name: 'Cafe', account_id: 'acc-a' },
        { id: 'cafe-b', user_id: 'u1', name: 'Cafe', account_id: 'acc-b' },
      ],
      aliases: [
        {
          id: 'a1',
          user_id: 'u1',
          payee_id: 'cafe-a',
          alias: 'APL',
          sort_order: 0,
          created_at: 't',
        },
        {
          id: 'a2',
          user_id: 'u1',
          payee_id: 'cafe-b',
          alias: ' apl ',
          sort_order: 0,
          created_at: 't',
        },
        {
          id: 'a3',
          user_id: 'u1',
          payee_id: 'cafe-b',
          alias: 'CC',
          sort_order: 1,
          created_at: 't',
        },
      ],
    });
    await movePayeeAliases(db, 'u1', 'cafe-b', 'cafe-a');
    // Survivor order kept; ' apl ' skipped as a dupe of APL; CC appended.
    expect(await listPayeeAliasesForPayee(db, 'u1', 'cafe-a')).toEqual([
      'APL',
      'CC',
    ]);
    expect(aliases.filter((a) => a.payee_id === 'cafe-b')).toEqual([]);
  });

  it('deletes one payee aliases without touching others', async () => {
    const { db, aliases } = createMemoryDb({
      payees: [
        { id: 'amz', user_id: 'u1', name: 'Amazon', account_id: null },
        { id: 'hdfc', user_id: 'u1', name: 'HDFC', account_id: null },
      ],
      aliases: [
        {
          id: 'a1',
          user_id: 'u1',
          payee_id: 'amz',
          alias: 'APL',
          sort_order: 0,
          created_at: 't',
        },
        {
          id: 'a2',
          user_id: 'u1',
          payee_id: 'hdfc',
          alias: 'HDB',
          sort_order: 0,
          created_at: 't',
        },
      ],
    });
    await deletePayeeAliases(db, 'u1', 'amz');
    expect(aliases.map((a) => a.payee_id)).toEqual(['hdfc']);
  });
});
