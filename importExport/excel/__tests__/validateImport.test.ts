import { EXPORT_HEADERS, IMPORT_HEADERS } from '../headers';
import { validateImport, type RawImportSheet } from '../validateImport';
import type { ImportMasterContext } from '../types';

function baseContext(
  overrides: Partial<ImportMasterContext> = {},
): ImportMasterContext {
  return {
    accounts: [
      { id: 'acct-cash', name: 'Cash', icon: null, type: 'Cash' },
      { id: 'acct-bank', name: 'Bank', icon: null, type: 'Bank' },
    ],
    categories: [
      {
        id: 'cat-food',
        name: 'Food',
        kind: 'expense',
        accountId: null,
        icon: null,
      },
      {
        id: 'cat-salary',
        name: 'Salary',
        kind: 'income',
        accountId: null,
        icon: null,
      },
    ],
    subcategories: [
      {
        id: 'sub-coffee',
        name: 'Coffee',
        categoryId: 'cat-food',
        accountId: null,
        icon: null,
      },
    ],
    paymentModes: [
      { id: 'mode-upi', name: 'UPI', accountId: null },
    ],
    tags: [{ id: 'tag-work', name: 'Work', accountId: null }],
    payees: [{ id: 'payee-cafe', name: 'Cafe', accountId: null }],
    scopes: {
      category: 'global',
      subcategory: 'global',
      payment_mode: 'global',
      tag: 'global',
      payee: 'global',
      cashback_rate: 'global',
    },
    displayIdToUuid: new Map([['T-000001', 'uuid-1']]),
    freemiumRemaining: null,
    ...overrides,
  };
}

function sheet(
  rows: unknown[][],
  headers: string[] = [...IMPORT_HEADERS],
): RawImportSheet {
  return { headers, rows, fileName: 'test.xlsx' };
}

/** One expense row matching masters (IMPORT_HEADERS order, Time blank). */
function goodExpenseRow(): unknown[] {
  return [
    '2026-07-15',
    '',
    'Expense',
    '',
    '100.50',
    '',
    'Cash',
    '',
    'Food',
    'Coffee',
    'UPI',
    'Work',
    'Cafe',
    'Latte',
    '5',
    '',
  ];
}

describe('validateImport', () => {
  it('accepts a good file', () => {
    const result = validateImport(sheet([goodExpenseRow()]), baseContext());
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.rows).toHaveLength(1);
    expect(result.rows[0].type).toBe('expense');
    expect(result.rows[0].expenseAmountMinor).toBe(10050);
    expect(result.rows[0].categoryId).toBe('cat-food');
    expect(result.rows[0].subcategoryId).toBe('sub-coffee');
    expect(result.rows[0].cashbackPercentBp).toBe(500);
    expect(result.rows[0].transactionTime).toBeNull();
    expect(result.counts).toEqual({
      income: 0,
      expense: 1,
      investment: 0,
      transfer: 0,
      total: 1,
    });
  });

  it('accepts text and Excel serial Time values', () => {
    const withText = goodExpenseRow();
    withText[1] = '09:30';
    const withSerial = goodExpenseRow();
    withSerial[1] = 9.5 / 24;
    const result = validateImport(
      sheet([withText, withSerial]),
      baseContext(),
    );
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.rows[0].transactionTime).toBe('09:30');
    expect(result.rows[1].transactionTime).toBe('09:30');
  });

  it('fails invalid Time', () => {
    const row = goodExpenseRow();
    row[1] = 'not-a-time';
    const result = validateImport(sheet([row]), baseContext());
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.errors.some((e) => e.column === 'Time')).toBe(true);
  });

  it('accepts income and transfer rows with correct amount columns', () => {
    const income = [
      '2026-07-01',
      '',
      'Income',
      '5000',
      '',
      '',
      '',
      'Bank',
      'Salary',
      '',
      '',
      '',
      '',
      'July salary',
      '',
      '',
    ];
    const transfer = [
      '2026-07-02',
      '14:00',
      'Transfer',
      '',
      '',
      '200',
      'Bank',
      'Cash',
      '',
      '',
      '',
      '',
      '',
      'Move to cash',
      '',
      '',
    ];
    const result = validateImport(sheet([income, transfer]), baseContext());
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.counts).toEqual({
      income: 1,
      expense: 0,
      investment: 0,
      transfer: 1,
      total: 2,
    });
    expect(result.rows[0].incomeAmountMinor).toBe(500_000);
    expect(result.rows[1].transferAmountMinor).toBe(20_000);
    expect(result.rows[1].categoryId).toBeNull();
    expect(result.rows[1].transactionTime).toBe('14:00');
  });

  it('fails entire file on unknown category and includes column name', () => {
    const row = goodExpenseRow();
    row[8] = 'Grocerys';
    const result = validateImport(sheet([row]), baseContext());
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.errorCount).toBeGreaterThanOrEqual(1);
    expect(result.errors.some((e) => e.column === 'Category')).toBe(true);
    expect(result.errors[0].excelRow).toBe(2);
  });

  it('fails when subcategory does not belong to category', () => {
    const row = goodExpenseRow();
    row[8] = 'Food';
    row[9] = 'NotUnderFood';
    const result = validateImport(sheet([row]), baseContext());
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.errors.some((e) => e.column === 'Subcategory')).toBe(true);
  });

  it('rejects ambiguous regional text dates', () => {
    const row = goodExpenseRow();
    row[0] = '15/07/2026';
    const result = validateImport(sheet([row]), baseContext());
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.errors.some((e) => e.column === 'Date')).toBe(true);
  });

  it('accepts Excel serial dates', () => {
    // 2026-07-15 = serial 46218 (Excel 1900 system / 1899-12-30 epoch)
    const row = goodExpenseRow();
    row[0] = 46218;
    const result = validateImport(sheet([row]), baseContext());
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.rows[0].transactionDate).toBe('2026-07-15');
  });

  it('blocks over 1000 data rows', () => {
    const rows = Array.from({ length: 1001 }, () => goodExpenseRow());
    const result = validateImport(sheet(rows), baseContext());
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.errors[0].message).toMatch(/1000/);
  });

  it('blocks freemium over-limit entirely', () => {
    const result = validateImport(
      sheet([goodExpenseRow(), goodExpenseRow()]),
      baseContext({ freemiumRemaining: 1 }),
    );
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.errors[0].message).toMatch(/remain/i);
  });

  it('allows freemium unlimited stub (null remaining)', () => {
    const result = validateImport(
      sheet([goodExpenseRow()]),
      baseContext({ freemiumRemaining: null }),
    );
    expect(result.ok).toBe(true);
  });

  it('requires existing linked display id when set', () => {
    const row = goodExpenseRow();
    row[15] = 'T-999999';
    const result = validateImport(sheet([row]), baseContext());
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(
      result.errors.some((e) => e.column === 'Linked Transaction Id'),
    ).toBe(true);
  });

  it('resolves a single link to a Transaction Id in the same export file', () => {
    const headers = ['Transaction Id', ...IMPORT_HEADERS];
    const parent = ['T-000100', ...goodExpenseRow()];
    const child = ['T-000101', ...goodExpenseRow()];
    child[child.length - 1] = 'T-000100';
    const result = validateImport(
      sheet([parent, child], headers),
      baseContext({ displayIdToUuid: new Map() }),
    );
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.rows[0]!.fileDisplayId).toBe('T-000100');
    expect(result.rows[0]!.linkedTransactionId).toBeNull();
    expect(result.rows[1]!.linkedFileDisplayId).toBe('T-000100');
    expect(result.rows[1]!.linkedTransactionId).toBeNull();
  });

  it('prefers a Transaction Id in this file over the same live T-id', () => {
    const headers = ['Transaction Id', ...IMPORT_HEADERS];
    const parent = ['T-000001', ...goodExpenseRow()];
    const child = ['T-000101', ...goodExpenseRow()];
    child[child.length - 1] = 'T-000001';
    const result = validateImport(
      sheet([parent, child], headers),
      baseContext(),
    );
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.rows[1]!.linkedFileDisplayId).toBe('T-000001');
    expect(result.rows[1]!.linkedTransactionId).toBeNull();
  });

  it('still links to a live T-id when that id is not a row in this file', () => {
    const row = goodExpenseRow();
    row[15] = 'T-000001';
    const result = validateImport(sheet([row]), baseContext());
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.rows[0]!.linkedTransactionId).toBe('uuid-1');
    expect(result.rows[0]!.linkedFileDisplayId).toBeNull();
  });

  it('keeps blank cashback as no rate and 0 as explicit 0%', () => {
    const blank = goodExpenseRow();
    blank[14] = '';
    const zero = goodExpenseRow();
    zero[14] = '0';
    const zeroPct = goodExpenseRow();
    zeroPct[14] = '0%';
    const result = validateImport(
      sheet([blank, zero, zeroPct]),
      baseContext(),
    );
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.rows[0]!.cashbackPercentBp).toBeNull();
    expect(result.rows[1]!.cashbackPercentBp).toBe(0);
    expect(result.rows[2]!.cashbackPercentBp).toBe(0);
  });

  it('still imports a template without a Transaction Id column', () => {
    const result = validateImport(sheet([goodExpenseRow()]), baseContext());
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.rows[0]!.fileDisplayId).toBeNull();
    expect(result.rows[0]!.linkedFileDisplayId).toBeNull();
  });

  it('ignores multiple linked ids (parent export row) without error', () => {
    const row = goodExpenseRow();
    row[15] = 'T-000001, T-000002';
    const result = validateImport(
      sheet([row]),
      baseContext({
        displayIdToUuid: new Map([
          ['T-000001', 'tx-1'],
          ['T-000002', 'tx-2'],
        ]),
      }),
    );
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.rows[0]!.linkedTransactionId).toBeNull();
  });

  it('rejects invalid token in linked id list', () => {
    const row = goodExpenseRow();
    row[15] = 'T-000001, not-an-id';
    const result = validateImport(
      sheet([row]),
      baseContext({ displayIdToUuid: new Map([['T-000001', 'tx-1']]) }),
    );
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(
      result.errors.some(
        (e) =>
          e.column === 'Linked Transaction Id' &&
          e.message.includes('not-an-id'),
      ),
    ).toBe(true);
  });

  it('imports an export-shaped sheet including 0% cashback and file-local links', () => {
    const headers = [...EXPORT_HEADERS];
    const col = (name: (typeof EXPORT_HEADERS)[number]) =>
      headers.indexOf(name);
    const empty = (): unknown[] => headers.map(() => '');
    const parent = empty();
    parent[col('Transaction Id')] = 'T-000100';
    parent[col('Date')] = '2026-07-15';
    parent[col('Type')] = 'Expense';
    parent[col('Expense Amount')] = '100.50';
    parent[col('Outflow Account')] = 'Cash';
    parent[col('Category')] = 'Food';
    parent[col('Cashback Percent')] = '0';
    parent[col('Reconciled')] = 'Yes';
    const child = empty();
    child[col('Transaction Id')] = 'T-000101';
    child[col('Date')] = '2026-07-15';
    child[col('Type')] = 'Expense';
    child[col('Expense Amount')] = '50';
    child[col('Outflow Account')] = 'Cash';
    child[col('Category')] = 'Food';
    child[col('Linked Transaction Id')] = 'T-000100';
    const result = validateImport(
      sheet([parent, child], headers),
      baseContext({ displayIdToUuid: new Map() }),
    );
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.rows[0]!.cashbackPercentBp).toBe(0);
    expect(result.rows[1]!.linkedFileDisplayId).toBe('T-000100');
    expect(result.rows[1]!.linkedTransactionId).toBeNull();
    expect(result.rows[0]).not.toHaveProperty('isReconciled');
    expect(result.rows[1]).not.toHaveProperty('isReconciled');
  });

  it.each(['Yes', 'No', '', 'Maybe'])(
    'ignores a Reconciled cell of %j and does not turn the tick on',
    (cell) => {
      expect(IMPORT_HEADERS).not.toContain('Reconciled');
      const headers = [...IMPORT_HEADERS, 'Reconciled'];
      const result = validateImport(
        sheet([[...goodExpenseRow(), cell]], headers),
        baseContext(),
      );
      expect(result.ok).toBe(true);
      if (!result.ok) return;
      expect(result.rows[0]).not.toHaveProperty('isReconciled');
      expect(result.rows[0]!.type).toBe('expense');
      expect(result.rows[0]!.expenseAmountMinor).toBe(10050);
    },
  );

  it('reports a missing Transactions sheet instead of a column list', () => {
    const result = validateImport(sheet([], []), baseContext());
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.errors[0]!.message).toMatch(/Transactions sheet not found/);
  });

  it('dedupes repeated tag names so commit cannot hit a unique constraint', () => {
    const row = goodExpenseRow();
    row[11] = 'Work, Work';
    const result = validateImport(sheet([row]), baseContext());
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.rows[0]!.tagIds).toEqual(['tag-work']);
  });

  it('rejects remarks longer than 2000 characters', () => {
    const row = goodExpenseRow();
    row[13] = 'x'.repeat(2001);
    const result = validateImport(sheet([row]), baseContext());
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.errors.some((e) => e.column === 'Remarks')).toBe(true);
  });

  it('fails missing required headers', () => {
    const result = validateImport(
      sheet([goodExpenseRow()], ['Date', 'Type']),
      baseContext(),
    );
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.errors.some((e) => e.column === 'Expense Amount')).toBe(
      true,
    );
  });

  it('matches required headers case-insensitively (any column order)', () => {
    const headers = [
      'type',
      'DATE',
      'Time',
      'expense amount',
      'Income Amount',
      'Transfer Amount',
      'outflow account',
      'Inflow Account',
      'category',
      'Subcategory',
      'Payment Mode',
      'tags',
      'Payee Payer',
      'Remarks',
      'cashback percent',
      'Linked Transaction Id',
    ];
    // Values aligned to headers above (reordered vs IMPORT_HEADERS).
    const row = [
      'Expense',
      '2026-07-15',
      '09:30',
      '100.50',
      '',
      '',
      'Cash',
      '',
      'Food',
      'Coffee',
      'UPI',
      'Work',
      'Cafe',
      'Latte',
      '5',
      '',
    ];
    const result = validateImport(sheet([row], headers), baseContext());
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.rows[0].type).toBe('expense');
    expect(result.rows[0].expenseAmountMinor).toBe(10050);
    expect(result.rows[0].categoryId).toBe('cat-food');
    expect(result.rows[0].transactionTime).toBe('09:30');
  });

  it('reports the original spreadsheet row when a blank row is skipped', () => {
    const bad = goodExpenseRow();
    bad[2] = 'NotAType';
    const result = validateImport(
      sheet([[], bad]),
      baseContext(),
    );
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.errors[0].excelRow).toBe(3);
  });

  it('refuses archived accounts and names Full backup', () => {
    const result = validateImport(
      sheet([goodExpenseRow()]),
      baseContext({
        accounts: [
          {
            id: 'acct-cash',
            name: 'Cash',
            icon: null,
            type: 'Cash',
            isArchived: true,
          },
        ],
      }),
    );
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.errors[0].column).toBe('Outflow Account');
    expect(result.errors[0].message).toMatch(/Full backup/i);
    expect(result.errors[0].message).toMatch(/unarchive/i);
  });
});
