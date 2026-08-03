import {
  validateMastersImport,
  type MastersImportContext,
  type RawMasterSheet,
} from '../validateMastersImport';
import {
  CATEGORIES_HEADERS,
  MASTER_SHEET_CATEGORIES,
  MASTER_SHEET_PAYMENT_MODES,
  MASTER_SHEET_TAGS,
  NAMED_ICON_MASTER_HEADERS,
  TAGS_HEADERS,
} from '../masterHeaders';
import type { MasterScope, MasterType } from '@/domain/masters';

const scopesGlobal = (): Record<MasterType, MasterScope> => ({
  category: 'global',
  subcategory: 'global',
  payment_mode: 'global',
  tag: 'global',
  payee: 'global',
  cashback_rate: 'global',
});

function baseCtx(
  over: Partial<MastersImportContext> = {},
): MastersImportContext {
  return {
    scopes: scopesGlobal(),
    categoryKeys: new Set(),
    subcategoryKeys: new Set(),
    paymentModeKeys: new Set(),
    tagKeys: new Set(),
    payeeKeys: new Set(),
    cashbackKeys: new Set(),
    fileName: 'test.xlsx',
    ...over,
  };
}

describe('validateMastersImport icons', () => {
  it('creates category with separate Icon column', () => {
    const sheets: RawMasterSheet[] = [
      {
        sheetName: MASTER_SHEET_CATEGORIES,
        headers: [...CATEGORIES_HEADERS],
        rows: [['Food', 'Expense', '🍔']],
      },
    ];
    const result = validateMastersImport(sheets, baseCtx());
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.toCreate).toEqual([
      {
        kind: 'category',
        name: 'Food',
        categoryKind: 'expense',
        icon: '🍔',
      },
    ]);
  });

  it('matches master headers case-insensitively (any column order)', () => {
    const sheets: RawMasterSheet[] = [
      {
        sheetName: MASTER_SHEET_CATEGORIES,
        headers: ['icon', 'KIND', 'Name'],
        rows: [['🍔', 'Expense', 'Food']],
      },
    ];
    const result = validateMastersImport(sheets, baseCtx());
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.toCreate).toEqual([
      {
        kind: 'category',
        name: 'Food',
        categoryKind: 'expense',
        icon: '🍔',
      },
    ]);
  });

  it('skips existing name without updating icon', () => {
    const sheets: RawMasterSheet[] = [
      {
        sheetName: MASTER_SHEET_PAYMENT_MODES,
        headers: [...NAMED_ICON_MASTER_HEADERS],
        rows: [['UPI', '📱']],
      },
    ];
    const result = validateMastersImport(
      sheets,
      baseCtx({ paymentModeKeys: new Set(['upi']) }),
    );
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.errors[0].message).toMatch(/Nothing to import/i);
  });

  it('fails Account-wise sheets that have data rows', () => {
    const sheets: RawMasterSheet[] = [
      {
        sheetName: MASTER_SHEET_PAYMENT_MODES,
        headers: [...NAMED_ICON_MASTER_HEADERS],
        rows: [['Card', '💳']],
      },
    ];
    const result = validateMastersImport(
      sheets,
      baseCtx({
        scopes: { ...scopesGlobal(), payment_mode: 'account_wise' },
      }),
    );
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.errors[0].message).toMatch(/Account-wise/i);
  });

  it('rejects over-cap master sheets', () => {
    const rows = Array.from({ length: 151 }, (_, i) => [`Tag${i}`]);
    const sheets: RawMasterSheet[] = [
      {
        sheetName: MASTER_SHEET_TAGS,
        headers: [...TAGS_HEADERS],
        rows,
      },
    ];
    const result = validateMastersImport(sheets, baseCtx());
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.errors[0].message).toMatch(/Maximum is 150/i);
  });
});
