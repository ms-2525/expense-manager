import type { AppDatabase } from '@/storage/local/dbWrite';
import type { Transaction } from '@/storage/local';

import { resolveSmsMappingFill } from '../application/resolveFill';
import type { SmsMapping } from '../domain';
import { listSmsMappings } from '../storage/store';
import { applySmsMappingFillToSeed } from '../ui/useSmsMappingSeed';

jest.mock('../storage/store', () => ({
  listSmsMappings: jest.fn(),
}));

const listMock = listSmsMappings as jest.MockedFunction<typeof listSmsMappings>;
const db = {} as AppDatabase;

function mapping(
  id: string,
  match: string,
  labels?: Partial<
    Pick<SmsMapping, 'categoryId' | 'subcategoryId' | 'payeeId'>
  >,
): SmsMapping {
  return {
    id,
    match,
    categoryId: labels?.categoryId ?? null,
    subcategoryId: labels?.subcategoryId ?? null,
    payeeId: labels?.payeeId ?? null,
  };
}

function baseSeed(
  labels?: Partial<
    Pick<Transaction, 'categoryId' | 'subcategoryId' | 'payeeId'>
  >,
): Transaction {
  return {
    categoryId: null,
    subcategoryId: null,
    payeeId: null,
    ...labels,
  } as Transaction;
}

describe('resolveSmsMappingFill', () => {
  beforeEach(() => {
    listMock.mockReset();
  });

  it('fills fields set on a matching live mapping', async () => {
    listMock.mockResolvedValue([
      mapping('m1', '(zomato)', {
        categoryId: 'food',
        subcategoryId: 'delivery',
        payeeId: 'zomato',
      }),
    ]);
    const fill = await resolveSmsMappingFill(
      db,
      'u1',
      'INR 420 paid to ZOMATO via UPI.',
    );
    expect(fill).toEqual({
      categoryId: 'food',
      subcategoryId: 'delivery',
      payeeId: 'zomato',
    });
  });

  it('leaves fields blank when no mapping matches', async () => {
    listMock.mockResolvedValue([mapping('m1', '(swiggy+upi)')]);
    const fill = await resolveSmsMappingFill(
      db,
      'u1',
      'INR 500 debited from A/c XX12.',
    );
    expect(fill).toEqual({
      categoryId: null,
      subcategoryId: null,
      payeeId: null,
    });
  });

  it('the stricter matching group wins', async () => {
    listMock.mockResolvedValue([
      mapping('broad', '(swiggy)', { payeeId: 'swiggy' }),
      mapping('tight', '(swiggy+upi)', { payeeId: 'swiggy-upi' }),
    ]);
    const fill = await resolveSmsMappingFill(
      db,
      'u1',
      'INR 249 paid to SWIGGY via UPI.',
    );
    expect(fill.payeeId).toBe('swiggy-upi');
  });

  it('transfers stay unfilled and never read mappings', async () => {
    const fill = await resolveSmsMappingFill(
      db,
      'u1',
      'INR 249 paid to SWIGGY via UPI.',
      { isTransfer: true },
    );
    expect(fill).toEqual({
      categoryId: null,
      subcategoryId: null,
      payeeId: null,
    });
    expect(listMock).not.toHaveBeenCalled();
  });
});

describe('applySmsMappingFillToSeed', () => {
  it('fills only the fields present on the winning mapping', () => {
    const seed = applySmsMappingFillToSeed(baseSeed(), {
      categoryId: 'food',
      subcategoryId: null,
      payeeId: 'zomato',
    });
    expect(seed.categoryId).toBe('food');
    expect(seed.subcategoryId).toBeNull();
    expect(seed.payeeId).toBe('zomato');
  });

  it('leaves seed values alone when the mapping did not set that field', () => {
    const seed = applySmsMappingFillToSeed(
      baseSeed({ categoryId: 'groceries' }),
      { categoryId: null, subcategoryId: null, payeeId: 'amazon' },
    );
    expect(seed.categoryId).toBe('groceries');
    expect(seed.payeeId).toBe('amazon');
  });
});
