/**
 * Export list formatting + header contract (ExcelJS mocked — uuid ESM issues under Jest).
 */

jest.mock('exceljs', () => {
  class MockSheet {
    name: string;
    rows: unknown[][] = [];
    constructor(name: string) {
      this.name = name;
    }
    addRow(vals: unknown[]) {
      this.rows.push([...vals]);
      return { font: {} };
    }
    getRow(n: number) {
      const vals = this.rows[n - 1] ?? [];
      return {
        font: {},
        getCell: (i: number) => ({ value: vals[i - 1] }),
      };
    }
    getColumn() {
      return { width: 0 };
    }
  }
  class Workbook {
    creator = '';
    created = new Date();
    private sheets: MockSheet[] = [];
    addWorksheet(name: string) {
      const s = new MockSheet(name);
      this.sheets.push(s);
      return s;
    }
    getWorksheet(name: string) {
      return this.sheets.find((s) => s.name === name);
    }
  }
  return { __esModule: true, default: { Workbook }, Workbook };
});

import type { Transaction } from '@/storage/local';

import { validateImport } from '../validateImport';
import type { ImportMasterContext } from '../types';
import {
  buildExportWorkbook,
  buildLinkedChildDisplayIdsByParent,
  formatAttachmentBytesAsMb,
  formatLinkedTransactionIdsForExport,
  type ExportNameMaps,
} from '../exportWorkbook';
import { emptyMasterExportPayload } from '../exportMasters';
import { EXPORT_HEADERS, joinExportList } from '../headers';
import {
  ACCOUNTS_HEADERS,
  BILL_TRACKERS_HEADERS,
  BUDGETS_HEADERS,
  MASTER_SHEET_BILL_TRACKERS,
  MASTER_SHEET_BUDGETS,
  MASTER_SHEET_RECURRING,
  RECURRING_HEADERS,
} from '../masterHeaders';

function baseTx(over: Partial<Transaction> = {}): Transaction {
  return {
    id: 'tx-1',
    userId: 'u1',
    displayId: 'T-000001',
    transactionDate: '2026-07-15',
    transactionTime: '14:30',
    sortKey: 0,
    type: 'expense',
    incomeAmountMinor: 0,
    expenseAmountMinor: -25_050,
    transferAmountMinor: 0,
    outflowAccountId: 'acc-1',
    inflowAccountId: null,
    categoryId: 'cat-1',
    subcategoryId: null,
    paymentModeId: 'pm-1',
    payeeId: null,
    remarks: 'coffee',
    cashbackPercentBp: 500,
    rewardPointValuePaise: 100,
    linkedTransactionId: null,
    isReconciled: true,
    status: 'sms',
    smsBody: 'INR 250.50 debited',
    recurringTemplateId: null,
    createdAt: '2026-07-15T10:00:00.000Z',
    updatedAt: '2026-07-15T11:00:00.000Z',
    tagIds: ['t1', 't2'],
    ...over,
  };
}

const emptyMaps = (): ExportNameMaps => ({
  accountName: new Map([['acc-1', 'Cash']]),
  categoryName: new Map([['cat-1', 'Food']]),
  subcategoryName: new Map(),
  paymentModeName: new Map([['pm-1', 'UPI']]),
  payeeName: new Map(),
  tagNames: new Map([['tx-1', ['Personal', 'Work']]]),
  displayIdByUuid: new Map([['tx-1', 'T-000001']]),
  attachmentNames: new Map([['tx-1', ['receipt.jpg', 'bill.pdf']]]),
  attachmentBytesTotal: new Map([['tx-1', 1_500_000]]),
  outflowBalanceAfterMinor: new Map([['tx-1', 9_750_00]]),
  inflowBalanceAfterMinor: new Map(),
  recurringTemplateName: new Map(),
});

describe('joinExportList', () => {
  it('joins with comma and space', () => {
    expect(joinExportList(['Tag1', 'Tag2'])).toBe('Tag1, Tag2');
    expect(joinExportList(['receipt.jpg', 'bill.pdf'])).toBe(
      'receipt.jpg, bill.pdf',
    );
  });

  it('drops empty pieces', () => {
    expect(joinExportList(['A', '', '  ', 'B'])).toBe('A, B');
  });
});

describe('formatAttachmentBytesAsMb', () => {
  it('always shows MB with two decimals', () => {
    // ~0.22 MB
    expect(formatAttachmentBytesAsMb(Math.round(0.22 * 1024 * 1024))).toBe(
      '0.22',
    );
    // 100 KB ≈ 0.10 MB
    expect(formatAttachmentBytesAsMb(100 * 1024)).toBe('0.10');
    // 500 bytes → rounds to 0.00 MB
    expect(formatAttachmentBytesAsMb(500)).toBe('0.00');
    expect(formatAttachmentBytesAsMb(0)).toBe('0.00');
  });
});

describe('formatLinkedTransactionIdsForExport', () => {
  const displayIdByUuid = new Map([
    ['parent', 'T-000001'],
    ['child-1', 'T-000002'],
    ['child-2', 'T-000003'],
    ['solo', 'T-000004'],
  ]);

  it('shows parent on child row and children on parent row', () => {
    const childrenByParent = buildLinkedChildDisplayIdsByParent(
      [
        baseTx({
          id: 'parent',
          displayId: 'T-000001',
          linkedTransactionId: null,
        }),
        baseTx({
          id: 'child-1',
          displayId: 'T-000002',
          linkedTransactionId: 'parent',
        }),
        baseTx({
          id: 'child-2',
          displayId: 'T-000003',
          linkedTransactionId: 'parent',
        }),
      ],
      displayIdByUuid,
    );

    expect(
      formatLinkedTransactionIdsForExport(
        baseTx({
          id: 'child-1',
          displayId: 'T-000002',
          linkedTransactionId: 'parent',
        }),
        displayIdByUuid,
        childrenByParent,
      ),
    ).toBe('T-000001');

    expect(
      formatLinkedTransactionIdsForExport(
        baseTx({
          id: 'parent',
          displayId: 'T-000001',
          linkedTransactionId: null,
        }),
        displayIdByUuid,
        childrenByParent,
      ),
    ).toBe('T-000002, T-000003');
  });

  it('is blank when no links', () => {
    const childrenByParent = buildLinkedChildDisplayIdsByParent(
      [baseTx({ id: 'solo', displayId: 'T-000004', linkedTransactionId: null })],
      displayIdByUuid,
    );
    expect(
      formatLinkedTransactionIdsForExport(
        baseTx({ id: 'solo', displayId: 'T-000004', linkedTransactionId: null }),
        displayIdByUuid,
        childrenByParent,
      ),
    ).toBe('');
  });
});

describe('buildExportWorkbook', () => {
  it('marks the workbook as created by WM$G', () => {
    const wb = buildExportWorkbook([baseTx()], emptyMaps()) as unknown as {
      creator: string;
    };
    expect(wb.creator).toBe('WM$G');
  });

  it('writes PRD export headers and multi-value / export-only cells', () => {
    const wb = buildExportWorkbook([baseTx()], emptyMaps());
    const sheet = wb.getWorksheet('Transactions') as {
      getRow: (n: number) => { getCell: (i: number) => { value: unknown } };
    };
    expect(sheet).toBeDefined();
    const headerRow = sheet.getRow(1);
    const headers = EXPORT_HEADERS.map(
      (_, i) => headerRow.getCell(i + 1).value,
    );
    expect(headers).toEqual([...EXPORT_HEADERS]);

    const row = sheet.getRow(2);
    const byHeader = (name: (typeof EXPORT_HEADERS)[number]) => {
      const idx = EXPORT_HEADERS.indexOf(name);
      return row.getCell(idx + 1).value;
    };

    expect(byHeader('Transaction Id')).toBe('T-000001');
    expect(byHeader('Date')).toBe('2026-07-15');
    expect(byHeader('Time')).toBe('14:30');
    expect(byHeader('Tags')).toBe('Personal, Work');
    expect(byHeader('Reconciled')).toBe('Yes');
    expect(byHeader('SMS Text')).toBe('INR 250.50 debited');
    expect(byHeader('Attachments')).toBe('receipt.jpg, bill.pdf');
    expect(byHeader('Attachment Size (MB)')).toBe(
      formatAttachmentBytesAsMb(1_500_000),
    );
    expect(byHeader('Created At')).toBe('2026-07-15T10:00:00.000Z');
    expect(byHeader('Updated At')).toBe('2026-07-15T11:00:00.000Z');
    expect(byHeader('Outflow Running Balance')).not.toBe('');
    expect(byHeader('Inflow Running Balance')).toBe('');
    expect(byHeader('Cashback Percent')).toBe('5');
    expect(byHeader('Cashback Amount')).not.toBe('');
  });

  it.each([
    [true, 'Yes'],
    [false, 'No'],
  ] as const)('exports Reconciled %s as %s', (isReconciled, cell) => {
    const wb = buildExportWorkbook([baseTx({ isReconciled })], emptyMaps());
    const sheet = wb.getWorksheet('Transactions') as {
      getRow: (n: number) => { getCell: (i: number) => { value: unknown } };
    };
    const idx = EXPORT_HEADERS.indexOf('Reconciled');
    expect(sheet.getRow(2).getCell(idx + 1).value).toBe(cell);
  });

  it('writes explicit 0% cashback as 0, not a blank cell', () => {
    const wb = buildExportWorkbook(
      [baseTx({ cashbackPercentBp: 0 })],
      emptyMaps(),
    );
    const sheet = wb.getWorksheet('Transactions') as {
      getRow: (n: number) => { getCell: (i: number) => { value: unknown } };
    };
    const idx = EXPORT_HEADERS.indexOf('Cashback Percent');
    expect(sheet.getRow(2).getCell(idx + 1).value).toBe('0');
    const amountIdx = EXPORT_HEADERS.indexOf('Cashback Amount');
    expect(sheet.getRow(2).getCell(amountIdx + 1).value).toBe('0.00');
  });

  it('leaves blank cashback percent when no rate is set', () => {
    const wb = buildExportWorkbook(
      [baseTx({ cashbackPercentBp: null })],
      emptyMaps(),
    );
    const sheet = wb.getWorksheet('Transactions') as {
      getRow: (n: number) => { getCell: (i: number) => { value: unknown } };
    };
    const idx = EXPORT_HEADERS.indexOf('Cashback Percent');
    expect(sheet.getRow(2).getCell(idx + 1).value).toBe('');
  });

  it('writes reward point value snapshot, recurring template name, and blank transfer cashback %', () => {
    const maps = emptyMaps();
    maps.recurringTemplateName = new Map([['rt-1', 'Rent']]);
    const wb = buildExportWorkbook(
      [
        baseTx({ rewardPointValuePaise: 25, recurringTemplateId: 'rt-1' }),
        baseTx({
          id: 'tx-2',
          displayId: 'T-000002',
          type: 'transfer',
          expenseAmountMinor: 0,
          transferAmountMinor: 5_000,
          cashbackPercentBp: 500,
          rewardPointValuePaise: 100,
          tagIds: [],
        }),
      ],
      maps,
    );
    const sheet = wb.getWorksheet('Transactions') as {
      getRow: (n: number) => { getCell: (i: number) => { value: unknown } };
    };
    const cell = (row: number, header: (typeof EXPORT_HEADERS)[number]) =>
      sheet.getRow(row).getCell(EXPORT_HEADERS.indexOf(header) + 1).value;
    expect(cell(2, 'Reward Point Value')).toBe('0.25');
    expect(cell(2, 'Recurring Template')).toBe('Rent');
    expect(cell(3, 'Cashback Percent')).toBe('');
    expect(cell(3, 'Reward Point Value')).toBe('1.00');
  });

  it('writes Accounts sheet first when Include masters is on', () => {
    const wb = buildExportWorkbook([baseTx()], emptyMaps(), {
      includeMasters: true,
      masters: emptyMasterExportPayload({
        accountTypes: [
          {
            name: 'Credit card',
            isCreditCard: true,
            isSystem: true,
            sortOrder: 1,
          },
        ],
        accounts: [
          {
            name: 'CC_AXIS ACE',
            accountType: 'Credit card',
            icon: '💳',
            isCreditCard: true,
            openingBalanceMinor: -30_687_16,
            openingAsOfDate: '2025-03-31',
            currentBalanceMinor: -25_000_00,
            creditLimitMinor: 200_000_00,
            billingCycleDay: 15,
            paymentGracePeriodDays: 20,
            minimumBalanceMinor: null,
            isArchived: false,
            rewardPointValuePaise: 25,
            notes: 'IFSC in locker',
            attachments: 'passbook.jpg',
            sortOrder: 2,
            colorHex: '#123456',
          },
        ],
      }),
    });

    const accounts = wb.getWorksheet('Accounts') as {
      getRow: (n: number) => { getCell: (i: number) => { value: unknown } };
    };
    expect(accounts).toBeDefined();
    expect(accounts.getRow(1).getCell(1).value).toBe('Name');
    expect(accounts.getRow(1).getCell(2).value).toBe('Account Type');
    expect(accounts.getRow(1).getCell(6).value).toBe('Current Balance');
    expect(accounts.getRow(1).getCell(10).value).toBe('Minimum Balance');
    expect(accounts.getRow(2).getCell(1).value).toBe('CC_AXIS ACE');
    expect(accounts.getRow(2).getCell(2).value).toBe('Credit card');
    expect(accounts.getRow(2).getCell(5).value).toBe('2025-03-31');
    expect(accounts.getRow(2).getCell(10).value).toBe('');
    expect(accounts.getRow(2).getCell(11).value).toBe('No');
    expect(accounts.getRow(1).getCell(12).value).toBe('Reward Point Value');
    expect(accounts.getRow(1).getCell(13).value).toBe('Notes');
    expect(accounts.getRow(1).getCell(14).value).toBe('Attachments');
    expect(accounts.getRow(1).getCell(15).value).toBe('Sort Order');
    expect(accounts.getRow(1).getCell(16).value).toBe('Color');
    expect(accounts.getRow(2).getCell(4).value).toBe('30687.16');
    expect(accounts.getRow(2).getCell(6).value).toBe('25000.00');
    expect(accounts.getRow(2).getCell(12).value).toBe('0.25');
    expect(accounts.getRow(2).getCell(13).value).toBe('IFSC in locker');
    expect(accounts.getRow(2).getCell(14).value).toBe('passbook.jpg');
    expect(accounts.getRow(2).getCell(15).value).toBe(2);
    expect(accounts.getRow(2).getCell(16).value).toBe('#123456');
    expect(ACCOUNTS_HEADERS).toHaveLength(16);

    expect(wb.getWorksheet('Account Types')).toBeDefined();
    const accountTypes = wb.getWorksheet('Account Types') as {
      getRow: (n: number) => { getCell: (i: number) => { value: unknown } };
    };
    expect(accountTypes.getRow(2).getCell(1).value).toBe('Credit card');
    expect(accountTypes.getRow(2).getCell(2).value).toBe('Yes');
    expect(accountTypes.getRow(2).getCell(3).value).toBe('Yes');
    expect(accountTypes.getRow(2).getCell(4).value).toBe(1);
    expect(wb.getWorksheet('Categories')).toBeDefined();
    expect(wb.getWorksheet(MASTER_SHEET_BILL_TRACKERS)).toBeDefined();
    expect(wb.getWorksheet(MASTER_SHEET_RECURRING)).toBeDefined();
    expect(wb.getWorksheet(MASTER_SHEET_BUDGETS)).toBeDefined();
    expect(wb.getWorksheet('Transactions')).toBeDefined();
  });

  it('writes bill trackers, recurring, and budgets when Include masters is on', () => {
    const wb = buildExportWorkbook([baseTx()], emptyMaps(), {
      includeMasters: true,
      masters: emptyMasterExportPayload({
        billTrackers: [
          {
            name: 'Amex',
            icon: '💳',
            billingCycleDay: 15,
            paymentGracePeriodDays: 20,
            notes: 'CVV in locker',
            attachments: 'bill.pdf',
            sortOrder: 3,
          },
        ],
        recurring: [
          {
            name: 'Rent',
            isActive: true,
            type: 'expense',
            incomeAmountMinor: 0,
            expenseAmountMinor: 15_000_00,
            transferAmountMinor: 0,
            outflowAccountName: 'Cash',
            inflowAccountName: '',
            categoryName: 'Housing',
            subcategoryName: '',
            paymentModeName: 'UPI',
            tags: 'Home',
            payeeName: 'Landlord',
            remarks: '1st of month',
            cashbackPercentBp: 0,
            pattern: 'monthly_once',
            weeklyWeekday: null,
            weeklyDaysMask: null,
            monthDay: 1,
            annualMonth: null,
            annualDay: null,
            transactionTime: '09:00',
            startDate: '2026-04-01',
            endDate: null,
            lastPostedDate: '2026-08-01',
            nextDueDate: '2026-09-01',
            skipDates: ['2026-05-01'],
          },
        ],
        budgets: [
          {
            categoryName: 'Groceries',
            subcategoryName: '',
            role: 'Parent',
            kind: 'Expense',
            grain: 'month',
            amountMinor: 15_000_00,
            startIso: '2026-04-01',
            endIso: null,
          },
          {
            categoryName: 'Groceries',
            subcategoryName: 'Fruit',
            role: 'Sub-category',
            kind: 'Expense',
            grain: 'month',
            amountMinor: 12_000_00,
            startIso: '2026-04-01',
            endIso: '2026-09-30',
          },
        ],
      }),
    });

    const trackers = wb.getWorksheet(MASTER_SHEET_BILL_TRACKERS) as {
      getRow: (n: number) => { getCell: (i: number) => { value: unknown } };
    };
    expect(BILL_TRACKERS_HEADERS[0]).toBe('Name');
    expect(trackers.getRow(1).getCell(1).value).toBe('Name');
    expect(trackers.getRow(2).getCell(1).value).toBe('Amex');
    expect(trackers.getRow(2).getCell(5).value).toBe('CVV in locker');
    expect(trackers.getRow(2).getCell(6).value).toBe('bill.pdf');
    expect(trackers.getRow(2).getCell(7).value).toBe(3);

    const recurring = wb.getWorksheet(MASTER_SHEET_RECURRING) as {
      getRow: (n: number) => { getCell: (i: number) => { value: unknown } };
    };
    const recByHeader = (name: (typeof RECURRING_HEADERS)[number]) => {
      const idx = RECURRING_HEADERS.indexOf(name);
      return recurring.getRow(2).getCell(idx + 1).value;
    };
    expect(recByHeader('Name')).toBe('Rent');
    expect(recByHeader('Active')).toBe('Yes');
    expect(recByHeader('Pattern')).toBe('Monthly');
    expect(recByHeader('Schedule')).toBe('Monthly on day 1');
    expect(recByHeader('Skip Dates')).toBe('2026-05-01');
    expect(recByHeader('Next Due Date')).toBe('2026-09-01');

    const budgets = wb.getWorksheet(MASTER_SHEET_BUDGETS) as {
      getRow: (n: number) => { getCell: (i: number) => { value: unknown } };
    };
    expect(BUDGETS_HEADERS).toContain('Role');
    expect(budgets.getRow(2).getCell(1).value).toBe('Groceries');
    expect(budgets.getRow(2).getCell(3).value).toBe('Parent');
    expect(budgets.getRow(2).getCell(5).value).toBe('Month');
    expect(budgets.getRow(3).getCell(2).value).toBe('Fruit');
    expect(budgets.getRow(3).getCell(3).value).toBe('Sub-category');
    expect(budgets.getRow(3).getCell(8).value).toBe('2026-09-30');
  });

  it('writes linked transaction ids on child and parent rows', () => {
    const maps = emptyMaps();
    maps.displayIdByUuid = new Map([
      ['parent', 'T-000010'],
      ['child', 'T-000011'],
    ]);

    const wb = buildExportWorkbook(
      [
        baseTx({
          id: 'parent',
          displayId: 'T-000010',
          linkedTransactionId: null,
        }),
        baseTx({
          id: 'child',
          displayId: 'T-000011',
          linkedTransactionId: 'parent',
        }),
      ],
      maps,
    );

    const sheet = wb.getWorksheet('Transactions') as {
      getRow: (n: number) => { getCell: (i: number) => { value: unknown } };
    };
    const linkedIdx = EXPORT_HEADERS.indexOf('Linked Transaction Id') + 1;
    expect(sheet.getRow(2).getCell(linkedIdx).value).toBe('T-000011');
    expect(sheet.getRow(3).getCell(linkedIdx).value).toBe('T-000010');
    const parentIdx = EXPORT_HEADERS.indexOf('Linked Parent Id') + 1;
    expect(sheet.getRow(2).getCell(parentIdx).value).toBe('');
    expect(sheet.getRow(3).getCell(parentIdx).value).toBe('T-000010');
  });

  it('omits Accounts when Include masters is off', () => {
    const wb = buildExportWorkbook([baseTx()], emptyMaps());
    expect(wb.getWorksheet('Accounts')).toBeUndefined();
    expect(wb.getWorksheet(MASTER_SHEET_BILL_TRACKERS)).toBeUndefined();
    expect(wb.getWorksheet(MASTER_SHEET_RECURRING)).toBeUndefined();
    expect(wb.getWorksheet(MASTER_SHEET_BUDGETS)).toBeUndefined();
  });
});

function importContext(): ImportMasterContext {
  return {
    accounts: [
      { id: 'acc-1', name: 'Cash', icon: null, type: 'Cash' },
      { id: 'acc-2', name: 'Bank', icon: null, type: 'Bank' },
    ],
    categories: [
      {
        id: 'cat-1',
        name: 'Food',
        kind: 'expense',
        accountId: null,
        icon: null,
      },
      {
        id: 'cat-sal',
        name: 'Salary',
        kind: 'income',
        accountId: null,
        icon: null,
      },
    ],
    subcategories: [],
    paymentModes: [{ id: 'pm-1', name: 'UPI', accountId: null }],
    tags: [{ id: 'tag-work', name: 'Work', accountId: null }],
    payees: [],
    scopes: {
      category: 'global',
      subcategory: 'global',
      payment_mode: 'global',
      tag: 'global',
      payee: 'global',
      cashback_rate: 'global',
    },
    displayIdToUuid: new Map(),
    freemiumRemaining: null,
  };
}

function exportedTransactionRows(transactions: Transaction[]) {
  const maps = emptyMaps();
  maps.accountName.set('acc-2', 'Bank');
  maps.categoryName.set('cat-sal', 'Salary');
  maps.tagNames = new Map(transactions.map((tx) => [tx.id, tx.tagIds.length ? ['Work'] : []]));
  maps.displayIdByUuid = new Map(transactions.map((tx) => [tx.id, tx.displayId]));
  maps.attachmentNames = new Map();
  maps.attachmentBytesTotal = new Map();
  maps.outflowBalanceAfterMinor = new Map();
  maps.inflowBalanceAfterMinor = new Map();

  const wb = buildExportWorkbook(transactions, maps);
  const sheet = wb.getWorksheet('Transactions') as {
    getRow: (n: number) => { getCell: (i: number) => { value: unknown } };
  };
  const headers = EXPORT_HEADERS.map(
    (_, i) => String(sheet.getRow(1).getCell(i + 1).value ?? ''),
  );
  const rows: unknown[][] = [];
  for (let r = 2; r < 20; r += 1) {
    const vals = EXPORT_HEADERS.map((_, i) => sheet.getRow(r).getCell(i + 1).value);
    if (vals.every((v) => v == null || v === '')) break;
    rows.push(vals);
  }
  return { headers, rows };
}

describe('Excel export → validateImport round-trip', () => {
  it('preserves date, type, amounts, unicode remarks, and 0% vs blank cashback', () => {
    const spend = baseTx({
      id: 'tx-spend',
      displayId: 'T-000010',
      expenseAmountMinor: 10_050,
      remarks: 'Café naïve 你好',
      cashbackPercentBp: 500,
      tagIds: ['t1'],
      isReconciled: false,
      status: 'manual',
      smsBody: null,
    });
    const refund = baseTx({
      id: 'tx-refund',
      displayId: 'T-000011',
      expenseAmountMinor: -2_000,
      remarks: 'refund',
      cashbackPercentBp: 0,
      tagIds: [],
      isReconciled: false,
      status: 'manual',
      smsBody: null,
    });
    const income = baseTx({
      id: 'tx-inc',
      displayId: 'T-000012',
      type: 'income',
      incomeAmountMinor: 50_000,
      expenseAmountMinor: 0,
      outflowAccountId: null,
      inflowAccountId: 'acc-2',
      categoryId: 'cat-sal',
      remarks: null,
      cashbackPercentBp: null,
      tagIds: [],
      isReconciled: false,
      status: 'manual',
      smsBody: null,
    });
    const transfer = baseTx({
      id: 'tx-tr',
      displayId: 'T-000013',
      type: 'transfer',
      incomeAmountMinor: 0,
      expenseAmountMinor: 0,
      transferAmountMinor: 1_500,
      outflowAccountId: 'acc-1',
      inflowAccountId: 'acc-2',
      categoryId: null,
      paymentModeId: null,
      remarks: '',
      cashbackPercentBp: null,
      tagIds: [],
      isReconciled: false,
      status: 'manual',
      smsBody: null,
    });

    const exported = exportedTransactionRows([spend, refund, income, transfer]);
    const result = validateImport(
      {
        headers: exported.headers,
        rows: exported.rows,
        fileName: 'round-trip.xlsx',
      },
      importContext(),
    );
    expect(result.ok).toBe(true);
    if (!result.ok) return;

    expect(result.counts).toEqual({
      income: 1,
      expense: 2,
      investment: 0,
      transfer: 1,
      total: 4,
    });
    expect(result.rows[0]!.transactionDate).toBe('2026-07-15');
    expect(result.rows[0]!.transactionTime).toBe('14:30');
    expect(result.rows[0]!.type).toBe('expense');
    expect(result.rows[0]!.expenseAmountMinor).toBe(10_050);
    expect(result.rows[0]!.remarks).toBe('Café naïve 你好');
    expect(result.rows[0]!.cashbackPercentBp).toBe(500);
    expect(result.rows[0]!.outflowAccountId).toBe('acc-1');
    expect(result.rows[0]!.categoryId).toBe('cat-1');

    expect(result.rows[1]!.expenseAmountMinor).toBe(-2_000);
    expect(result.rows[1]!.cashbackPercentBp).toBe(0);

    expect(result.rows[2]!.type).toBe('income');
    expect(result.rows[2]!.incomeAmountMinor).toBe(50_000);
    expect(result.rows[2]!.inflowAccountId).toBe('acc-2');
    expect(result.rows[2]!.cashbackPercentBp).toBeNull();

    expect(result.rows[3]!.type).toBe('transfer');
    expect(result.rows[3]!.transferAmountMinor).toBe(1_500);
    expect(result.rows[3]!.outflowAccountId).toBe('acc-1');
    expect(result.rows[3]!.inflowAccountId).toBe('acc-2');
    expect(result.rows[3]!.categoryId).toBeNull();
  });
});
