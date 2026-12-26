import {
  validateMastersImport,
  type MastersImportContext,
  type RawMasterSheet,
} from '../validateMastersImport';
import {
  CATEGORIES_HEADERS,
  MASTER_SHEET_CASHBACK_RATES,
  MASTER_SHEET_CATEGORIES,
  MASTER_SHEET_PAYEES,
  MASTER_SHEET_PAYMENT_MODES,
  MASTER_SHEET_SUBCATEGORIES,
  MASTER_SHEET_TAGS,
  NAMED_ICON_MASTER_HEADERS,
  PAYEES_EXPORT_HEADERS,
  SUBCATEGORIES_HEADERS,
  TAGS_HEADERS,
} from '../masterHeaders';
import { formatBpAsPercent } from '@/domain/money';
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
    payeePhraseKeys: new Set(),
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
        isInvestment: false,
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
        isInvestment: false,
      },
    ]);
  });

  it('accepts Investment Yes on expense; rejects income + Yes', () => {
    const okSheets: RawMasterSheet[] = [
      {
        sheetName: MASTER_SHEET_CATEGORIES,
        headers: [...CATEGORIES_HEADERS],
        rows: [['SIP', 'Expense', '', 'Yes']],
      },
    ];
    const ok = validateMastersImport(okSheets, baseCtx());
    expect(ok.ok).toBe(true);
    if (ok.ok) {
      expect(ok.toCreate[0]).toMatchObject({
        name: 'SIP',
        isInvestment: true,
      });
    }

    const badSheets: RawMasterSheet[] = [
      {
        sheetName: MASTER_SHEET_CATEGORIES,
        headers: [...CATEGORIES_HEADERS],
        rows: [['Bonus', 'Income', '', 'Yes']],
      },
    ];
    const bad = validateMastersImport(badSheets, baseCtx());
    expect(bad.ok).toBe(false);
  });

  it('treats blank Investment as No; older sheets without column default off', () => {
    const blankSheets: RawMasterSheet[] = [
      {
        sheetName: MASTER_SHEET_CATEGORIES,
        headers: [...CATEGORIES_HEADERS],
        rows: [['Travel', 'Expense', '🚗', '']],
      },
    ];
    const blank = validateMastersImport(blankSheets, baseCtx());
    expect(blank.ok).toBe(true);
    if (blank.ok) {
      expect(blank.toCreate[0]).toMatchObject({
        name: 'Travel',
        isInvestment: false,
      });
    }

    // Pre–Investment column export (Name, Kind, Icon only)
    const legacySheets: RawMasterSheet[] = [
      {
        sheetName: MASTER_SHEET_CATEGORIES,
        headers: ['Name', 'Kind', 'Icon'],
        rows: [['Food', 'Expense', '🍔']],
      },
    ];
    const legacy = validateMastersImport(legacySheets, baseCtx());
    expect(legacy.ok).toBe(true);
    if (legacy.ok) {
      expect(legacy.toCreate[0]).toMatchObject({
        name: 'Food',
        isInvestment: false,
      });
    }
  });

  it('rejects invalid Investment cell values', () => {
    const sheets: RawMasterSheet[] = [
      {
        sheetName: MASTER_SHEET_CATEGORIES,
        headers: [...CATEGORIES_HEADERS],
        rows: [['SIP', 'Expense', '', 'Maybe']],
      },
    ];
    const result = validateMastersImport(sheets, baseCtx());
    expect(result.ok).toBe(false);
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

  it('parses Excel-fraction cashback percent the same way as transactions', () => {
    const sheets: RawMasterSheet[] = [
      {
        sheetName: MASTER_SHEET_CASHBACK_RATES,
        headers: ['Percent'],
        rows: [[0.05], ['1.5']],
      },
    ];
    const result = validateMastersImport(sheets, baseCtx());
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.toCreate).toEqual([
      { kind: 'cashback_rate', percentBp: 500 },
      { kind: 'cashback_rate', percentBp: 150 },
    ]);
  });

  it('rejects tag names containing comma or semicolon', () => {
    const sheets: RawMasterSheet[] = [
      {
        sheetName: MASTER_SHEET_TAGS,
        headers: [...TAGS_HEADERS],
        rows: [['Work, Home'], ['A;B']],
      },
    ];
    const result = validateMastersImport(sheets, baseCtx());
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.errors.map((e) => e.column)).toEqual(['Name', 'Name']);
  });
});

describe('validateMastersImport hardening', () => {
  it('accepts common Excel percent-fraction cells without float noise', () => {
    const bpValues = [5, 150, 500, 1000, 100_000];
    const sheets: RawMasterSheet[] = [
      {
        sheetName: MASTER_SHEET_CASHBACK_RATES,
        headers: ['Percent'],
        rows: [
          [0.029],
          [0.145],
          [0.0055],
          ...bpValues.map((bp) => [formatBpAsPercent(bp)]),
        ],
      },
    ];
    const result = validateMastersImport(sheets, baseCtx());
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.toCreate).toEqual([
      { kind: 'cashback_rate', percentBp: 290 },
      { kind: 'cashback_rate', percentBp: 1450 },
      { kind: 'cashback_rate', percentBp: 55 },
      ...bpValues.map((percentBp) => ({ kind: 'cashback_rate', percentBp })),
    ]);
  });

  it('rejects Excel percent cells with more than 2 percent decimals', () => {
    const sheets: RawMasterSheet[] = [
      {
        sheetName: MASTER_SHEET_CASHBACK_RATES,
        headers: ['Percent'],
        rows: [[0.00001]],
      },
    ];
    const result = validateMastersImport(sheets, baseCtx());
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.errors[0].column).toBe('Percent');
  });

  it('rejects names over storage limits before commit', () => {
    const long = 'x'.repeat(41);
    const cases: { sheetName: string; headers: string[]; row: unknown[] }[] = [
      {
        sheetName: MASTER_SHEET_CATEGORIES,
        headers: [...CATEGORIES_HEADERS],
        row: [long, 'Expense', '', 'No'],
      },
      {
        sheetName: MASTER_SHEET_SUBCATEGORIES,
        headers: [...SUBCATEGORIES_HEADERS],
        row: ['Expense', 'Food', long, ''],
      },
      {
        sheetName: MASTER_SHEET_PAYMENT_MODES,
        headers: [...NAMED_ICON_MASTER_HEADERS],
        row: [long, ''],
      },
      {
        sheetName: MASTER_SHEET_TAGS,
        headers: [...TAGS_HEADERS],
        row: [long],
      },
      {
        sheetName: MASTER_SHEET_PAYEES,
        headers: [...PAYEES_EXPORT_HEADERS],
        row: ['y'.repeat(81), '', '', 0],
      },
    ];
    for (const c of cases) {
      const result = validateMastersImport(
        [{ sheetName: c.sheetName, headers: c.headers, rows: [c.row] }],
        baseCtx({ categoryKeys: new Set(['expense|food']) }),
      );
      expect(result.ok).toBe(false);
      if (result.ok) continue;
      expect(result.errors[0].column).toBe('Name');
      expect(result.errors[0].message).toMatch(/too long/i);
    }
  });

  it('rejects subcategories under system Others', () => {
    const sheets: RawMasterSheet[] = [
      {
        sheetName: MASTER_SHEET_SUBCATEGORIES,
        headers: [...SUBCATEGORIES_HEADERS],
        rows: [
          ['Expense', 'Others', 'Misc', ''],
          ['Income', 'Others', 'Bonus', ''],
        ],
      },
    ];
    const result = validateMastersImport(
      sheets,
      baseCtx({
        categoryKeys: new Set(['expense|others', 'income|others']),
      }),
    );
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.errors.map((e) => e.column)).toEqual([
      'Category',
      'Category',
    ]);
    expect(result.errors[0].message).toMatch(/Others cannot have subcategories/);
  });

  it('reports a distinct error when no master sheets are present', () => {
    const result = validateMastersImport([], baseCtx());
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.errors[0].message).toMatch(/No master sheets found/i);
  });

  it('skips legacy comma/semicolon tags that already exist on export round-trip', () => {
    const sheets: RawMasterSheet[] = [
      {
        sheetName: MASTER_SHEET_TAGS,
        headers: [...TAGS_HEADERS],
        rows: [['Work, Home'], ['Fresh']],
      },
    ];
    const result = validateMastersImport(
      sheets,
      baseCtx({ tagKeys: new Set(['work, home']) }),
    );
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.toCreate).toEqual([{ kind: 'tag', name: 'Fresh' }]);
    expect(result.counts.skippedExisting).toBe(1);
  });

  it('validates payee name/alias conflicts before commit', () => {
    const ctx = baseCtx({
      payeeKeys: new Set(['amazon']),
      payeePhraseKeys: new Set(['amazon', 'apl']),
    });
    const run = (rows: unknown[][], c = ctx) =>
      validateMastersImport(
        [
          {
            sheetName: MASTER_SHEET_PAYEES,
            headers: [...PAYEES_EXPORT_HEADERS],
            rows,
          },
        ],
        c,
      );

    const aliasHitsExisting = run([['Flipkart', '', 'APL', 0]]);
    expect(aliasHitsExisting.ok).toBe(false);
    if (!aliasHitsExisting.ok) {
      expect(aliasHitsExisting.errors[0].column).toBe('Aliases');
      expect(aliasHitsExisting.errors[0].message).toMatch(/already used/i);
    }

    const nameHitsExistingAlias = run([['APL', '', '', 0]]);
    expect(nameHitsExistingAlias.ok).toBe(false);
    if (!nameHitsExistingAlias.ok) {
      expect(nameHitsExistingAlias.errors[0].column).toBe('Name');
    }

    const aliasHitsOwnName = run(
      [['Flipkart', '', 'flipkart', 0]],
      baseCtx(),
    );
    expect(aliasHitsOwnName.ok).toBe(false);
    if (!aliasHitsOwnName.ok) {
      expect(aliasHitsOwnName.errors[0].column).toBe('Aliases');
    }

    const twoNewShareAlias = run(
      [
        ['Flipkart', '', 'APL', 0],
        ['Myntra', '', 'apl', 0],
      ],
      baseCtx(),
    );
    expect(twoNewShareAlias.ok).toBe(false);
    if (!twoNewShareAlias.ok) {
      expect(twoNewShareAlias.errors[0].excelRow).toBe(3);
      expect(twoNewShareAlias.errors[0].column).toBe('Aliases');
    }

    const nameHitsPendingAlias = run(
      [
        ['Alpha', '', 'Beta', 0],
        ['Beta', '', '', 0],
      ],
      baseCtx(),
    );
    expect(nameHitsPendingAlias.ok).toBe(false);
    if (!nameHitsPendingAlias.ok) {
      expect(nameHitsPendingAlias.errors[0].excelRow).toBe(3);
      expect(nameHitsPendingAlias.errors[0].column).toBe('Name');
    }
  });

  it('skips existing payees before validating Aliases (aliases not updated)', () => {
    const sheets: RawMasterSheet[] = [
      {
        sheetName: MASTER_SHEET_PAYEES,
        headers: [...PAYEES_EXPORT_HEADERS],
        rows: [
          ['Amazon', '', 'x', 0],
          ['Flipkart', '', 'APL', 1],
        ],
      },
    ];
    const result = validateMastersImport(
      sheets,
      baseCtx({
        payeeKeys: new Set(['amazon']),
        payeePhraseKeys: new Set(['amazon']),
      }),
    );
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.toCreate).toEqual([
      {
        kind: 'payee',
        name: 'Flipkart',
        icon: null,
        aliases: ['APL'],
      },
    ]);
    expect(result.counts.skippedExisting).toBe(1);
  });

  it('unwraps rich-text and formula cells in names and aliases', () => {
    const sheets: RawMasterSheet[] = [
      {
        sheetName: MASTER_SHEET_PAYEES,
        headers: [...PAYEES_EXPORT_HEADERS],
        rows: [
          [
            { richText: [{ text: 'Ama' }, { text: 'zon' }] },
            '',
            { richText: [{ text: 'AP' }, { text: 'L' }] },
            0,
          ],
          [{ result: 'Myntra' }, '', '', 1],
        ],
      },
    ];
    const result = validateMastersImport(sheets, baseCtx());
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.toCreate.map((c) => (c.kind === 'payee' ? [c.name, c.aliases] : c))).toEqual([
      ['Amazon', ['APL']],
      ['Myntra', []],
    ]);
  });
});
