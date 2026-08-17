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

import {
  buildExportWorkbook,
  buildLinkedChildDisplayIdsByParent,
  formatAttachmentBytesAsMb,
  formatLinkedTransactionIdsForExport,
  type ExportNameMaps,
} from '../exportWorkbook';
import { EXPORT_HEADERS, joinExportList } from '../headers';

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
    expect(formatAttachmentBytesAsMb(0)).toBe('');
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

  it('writes Accounts sheet first when Include masters is on', () => {
    const wb = buildExportWorkbook([baseTx()], emptyMaps(), {
      includeMasters: true,
      masters: {
        accounts: [
          {
            name: 'CC_AXIS ACE',
            accountType: 'Credit card',
            icon: '💳',
            openingBalanceMinor: 30_687_16,
            openingAsOfDate: '2025-03-31',
            currentBalanceMinor: 25_000_00,
            creditLimitMinor: 200_000_00,
            billingCycleDay: 15,
            paymentGracePeriodDays: 20,
            isArchived: false,
          },
        ],
        categories: [],
        subcategories: [],
        paymentModes: [],
        tags: [],
        payees: [],
        cashbackRates: [],
        accountWiseEmpty: [],
      },
    });

    const accounts = wb.getWorksheet('Accounts') as {
      getRow: (n: number) => { getCell: (i: number) => { value: unknown } };
    };
    expect(accounts).toBeDefined();
    expect(accounts.getRow(1).getCell(1).value).toBe('Name');
    expect(accounts.getRow(1).getCell(2).value).toBe('Account Type');
    expect(accounts.getRow(1).getCell(6).value).toBe('Current Balance');
    expect(accounts.getRow(2).getCell(1).value).toBe('CC_AXIS ACE');
    expect(accounts.getRow(2).getCell(2).value).toBe('Credit card');
    expect(accounts.getRow(2).getCell(5).value).toBe('2025-03-31');
    expect(accounts.getRow(2).getCell(10).value).toBe('No');

    expect(wb.getWorksheet('Categories')).toBeDefined();
    expect(wb.getWorksheet('Transactions')).toBeDefined();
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
  });

  it('omits Accounts when Include masters is off', () => {
    const wb = buildExportWorkbook([baseTx()], emptyMaps());
    expect(wb.getWorksheet('Accounts')).toBeUndefined();
  });
});
