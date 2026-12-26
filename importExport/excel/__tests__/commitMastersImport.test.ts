import { commitMastersImport } from '../commitMastersImport';
import type { MasterCreateCandidate } from '../validateMastersImport';
import type { AppDatabase } from '@/storage/local';
import { createPayee } from '@/storage/local';
import { replacePayeeAliases } from '@/features/smsPayeeAliases/storage/store';

const createdNames: string[] = [];

jest.mock('@/features/smsPayeeAliases/storage/store', () => ({
  replacePayeeAliases: jest.fn(async () => []),
}));

jest.mock('@/storage/local', () => ({
  runDbWrite: async <T,>(task: () => Promise<T>) => task(),
  clearAllPaints: jest.fn(),
  withDbTransaction: async (
    _db: unknown,
    task: () => Promise<void>,
  ) => {
    const snapshot = [...createdNames];
    try {
      await task();
    } catch (error) {
      createdNames.length = 0;
      createdNames.push(...snapshot);
      throw error;
    }
  },
  createCategory: jest.fn(async (_db: unknown, _userId: string, input: { name: string }) => {
    createdNames.push(input.name);
    return { id: `cat-${input.name}`, name: input.name, accountId: null, kind: 'expense' };
  }),
  createPaymentMode: jest.fn(),
  createPayee: jest.fn(),
  createTag: jest.fn(),
  createCashbackRate: jest.fn(),
  createSubcategory: jest.fn(async () => {
    throw new Error('injected fail');
  }),
  listCategories: jest.fn(async () =>
    createdNames.map((name) => ({
      id: `cat-${name}`,
      name,
      accountId: null,
      kind: 'expense',
    })),
  ),
}));

describe('commitMastersImport', () => {
  beforeEach(() => {
    createdNames.length = 0;
    jest.clearAllMocks();
  });

  it('creates a payee and stores its imported aliases', async () => {
    (createPayee as jest.Mock).mockResolvedValue({
      id: 'payee-1',
      name: 'Amazon',
    });
    const result = await commitMastersImport({} as AppDatabase, 'user-1', [
      {
        kind: 'payee',
        name: 'Amazon',
        icon: null,
        aliases: ['APL', 'AMAZON PAY'],
      },
    ]);
    expect(result.created.payees).toBe(1);
    expect(replacePayeeAliases).toHaveBeenCalledWith(
      {},
      'user-1',
      'payee-1',
      ['APL', 'AMAZON PAY'],
      { alreadyInWrite: true },
    );
  });

  it('rolls back earlier creates when a later create throws', async () => {
    const candidates: MasterCreateCandidate[] = [
      {
        kind: 'category',
        name: 'Food',
        categoryKind: 'expense',
        icon: null,
        isInvestment: false,
      },
      {
        kind: 'subcategory',
        name: 'Lunch',
        categoryKind: 'expense',
        categoryName: 'Food',
        icon: null,
      },
    ];

    await expect(
      commitMastersImport({} as AppDatabase, 'user-1', candidates),
    ).rejects.toThrow('injected fail');

    expect(createdNames).toEqual([]);
  });
});
