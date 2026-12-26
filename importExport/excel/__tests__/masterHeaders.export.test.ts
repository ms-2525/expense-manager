/**
 * Master export contract: headers, header-based column widths, and
 * export → validateMastersImport round-trip (ignoring export-only sheets).
 */

jest.mock('exceljs', () => {
  class MockSheet {
    name: string;
    rows: unknown[][] = [];
    columns: { width: number }[] = [];
    constructor(name: string) {
      this.name = name;
    }
    addRow(vals: unknown[]) {
      this.rows.push([...vals]);
      return { font: {} };
    }
    get rowCount() {
      return this.rows.length;
    }
    getRow(n: number) {
      const vals = this.rows[n - 1] ?? [];
      return {
        font: {},
        cellCount: vals.length,
        getCell: (i: number) => ({ value: vals[i - 1] }),
      };
    }
    getColumn(i: number) {
      if (!this.columns[i - 1]) this.columns[i - 1] = { width: 0 };
      return this.columns[i - 1];
    }
  }
  class Workbook {
    creator = '';
    created = new Date();
    private sheetList: MockSheet[] = [];
    addWorksheet(name: string) {
      const s = new MockSheet(name);
      this.sheetList.push(s);
      return s;
    }
    getWorksheet(name: string) {
      return this.sheetList.find((s) => s.name === name);
    }
    get worksheets() {
      return this.sheetList;
    }
  }
  return { __esModule: true, default: { Workbook }, Workbook };
});

import ExcelJS from 'exceljs';

import type { MasterScope, MasterType } from '@/domain/masters';

import { appendMasterSheets, emptyMasterExportPayload } from '../exportMasters';
import {
  ACCOUNTS_HEADERS,
  ACCOUNT_TYPES_HEADERS,
  BILL_TRACKERS_HEADERS,
  BUDGETS_HEADERS,
  CASHBACK_RATES_EXPORT_HEADERS,
  CATEGORIES_EXPORT_HEADERS,
  MASTER_SHEET_ACCOUNTS,
  MASTER_SHEET_ACCOUNT_TYPES,
  MASTER_SHEET_BILL_TRACKERS,
  MASTER_SHEET_BUDGETS,
  MASTER_SHEET_CASHBACK_RATES,
  MASTER_SHEET_CATEGORIES,
  MASTER_SHEET_NAMES,
  MASTER_SHEET_PAYMENT_MODES,
  MASTER_SHEET_PAYEES,
  MASTER_SHEET_RECURRING,
  MASTER_SHEET_SUBCATEGORIES,
  MASTER_SHEET_TAGS,
  NAMED_ICON_EXPORT_HEADERS,
  PAYEES_EXPORT_HEADERS,
  RECURRING_HEADERS,
  SUBCATEGORIES_EXPORT_HEADERS,
  TAGS_EXPORT_HEADERS,
} from '../masterHeaders';
import { rawMasterSheetsFromWorkbook } from '../parseWorkbook';
import {
  validateMastersImport,
  type MastersImportContext,
} from '../validateMastersImport';

type ExportSheet = {
  rows: unknown[][];
  columns: { width: number }[];
};

function fullPayload() {
  return emptyMasterExportPayload({
    accounts: [
      {
        name: 'Cash',
        accountType: 'Cash',
        icon: '💵',
        isCreditCard: false,
        openingBalanceMinor: 100_00,
        openingAsOfDate: '2026-04-01',
        currentBalanceMinor: 50_00,
        creditLimitMinor: null,
        billingCycleDay: null,
        paymentGracePeriodDays: null,
        minimumBalanceMinor: null,
        isArchived: false,
        rewardPointValuePaise: 100,
        notes: '',
        attachments: '',
        sortOrder: 0,
        colorHex: null,
      },
    ],
    accountTypes: [
      {
        name: 'Cash',
        isCreditCard: false,
        isSystem: true,
        sortOrder: 0,
      },
    ],
    billTrackers: [
      {
        name: 'Amex',
        icon: '💳',
        billingCycleDay: 15,
        paymentGracePeriodDays: 20,
        notes: '',
        attachments: '',
        sortOrder: 0,
      },
    ],
    categories: [
      {
        name: 'Food',
        kind: 'expense',
        icon: '🍔',
        isInvestment: false,
        sortOrder: 0,
      },
      {
        name: 'Salary',
        kind: 'income',
        icon: null,
        isInvestment: false,
        sortOrder: 1,
      },
    ],
    subcategories: [
      {
        categoryKind: 'expense',
        categoryName: 'Food',
        name: 'Lunch',
        icon: null,
        sortOrder: 0,
      },
    ],
    paymentModes: [{ name: 'UPI', icon: '📱', sortOrder: 0 }],
    tags: [{ name: 'Work', sortOrder: 0 }],
    payees: [
      {
        name: 'Amazon',
        icon: '📦',
        aliases: 'APL, AMAZON PAY',
        sortOrder: 0,
      },
    ],
    cashbackRates: [{ percentBp: 150, sortOrder: 0 }],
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
        categoryName: 'Food',
        subcategoryName: 'Lunch',
        paymentModeName: 'UPI',
        tags: 'Work',
        payeeName: '',
        remarks: '',
        cashbackPercentBp: null,
        pattern: 'monthly_once',
        weeklyWeekday: null,
        weeklyDaysMask: null,
        monthDay: 1,
        annualMonth: null,
        annualDay: null,
        transactionTime: null,
        startDate: '2026-04-01',
        endDate: null,
        lastPostedDate: null,
        nextDueDate: '2026-05-01',
        skipDates: [],
      },
    ],
    budgets: [
      {
        categoryName: 'Food',
        subcategoryName: '',
        role: 'Parent',
        kind: 'Expense',
        grain: 'month',
        amountMinor: 10_000_00,
        startIso: '2026-04-01',
        endIso: null,
      },
    ],
  });
}

function blankImportContext(): MastersImportContext {
  const scopes: Record<MasterType, MasterScope> = {
    category: 'global',
    subcategory: 'global',
    payment_mode: 'global',
    tag: 'global',
    payee: 'global',
    cashback_rate: 'global',
  };
  return {
    scopes,
    categoryKeys: new Set(),
    subcategoryKeys: new Set(),
    paymentModeKeys: new Set(),
    tagKeys: new Set(),
    payeeKeys: new Set(),
    payeePhraseKeys: new Set(),
    cashbackKeys: new Set(),
    fileName: 'export.xlsx',
  };
}

describe('master export headers + widths', () => {
  it('writes the expected headers on every export sheet', () => {
    const workbook = new ExcelJS.Workbook();
    appendMasterSheets(workbook, fullPayload());

    const expected: [string, readonly string[]][] = [
      [MASTER_SHEET_ACCOUNTS, ACCOUNTS_HEADERS],
      [MASTER_SHEET_ACCOUNT_TYPES, ACCOUNT_TYPES_HEADERS],
      [MASTER_SHEET_BILL_TRACKERS, BILL_TRACKERS_HEADERS],
      [MASTER_SHEET_CATEGORIES, CATEGORIES_EXPORT_HEADERS],
      [MASTER_SHEET_SUBCATEGORIES, SUBCATEGORIES_EXPORT_HEADERS],
      [MASTER_SHEET_PAYMENT_MODES, NAMED_ICON_EXPORT_HEADERS],
      [MASTER_SHEET_TAGS, TAGS_EXPORT_HEADERS],
      [MASTER_SHEET_PAYEES, PAYEES_EXPORT_HEADERS],
      [MASTER_SHEET_CASHBACK_RATES, CASHBACK_RATES_EXPORT_HEADERS],
      [MASTER_SHEET_RECURRING, RECURRING_HEADERS],
      [MASTER_SHEET_BUDGETS, BUDGETS_HEADERS],
    ];
    for (const [name, headers] of expected) {
      const sheet = workbook.getWorksheet(name) as unknown as ExportSheet;
      expect(sheet).toBeDefined();
      expect(sheet.rows[0]).toEqual([...headers]);
    }

    expect([...ACCOUNTS_HEADERS].slice(-2)).toEqual(['Sort Order', 'Color']);
    expect([...ACCOUNT_TYPES_HEADERS]).toEqual([
      'Name',
      'Credit Card',
      'System',
      'Sort Order',
    ]);
    expect([...PAYEES_EXPORT_HEADERS]).toEqual([
      'Name',
      'Icon',
      'Aliases',
      'Sort Order',
    ]);
  });

  it('sizes columns from header length (Icon fixed at 10) like the template', () => {
    const workbook = new ExcelJS.Workbook();
    appendMasterSheets(workbook, fullPayload());

    const accounts = workbook.getWorksheet(
      MASTER_SHEET_ACCOUNTS,
    ) as unknown as ExportSheet;
    ACCOUNTS_HEADERS.forEach((h, i) => {
      const expected = h === 'Icon' ? 10 : Math.max(14, h.length + 2);
      expect(accounts.columns[i]!.width).toBe(expected);
    });
    // Header longer than the old hard-coded 14 must widen.
    const openingIdx = ACCOUNTS_HEADERS.indexOf('Opening As Of Date');
    expect(accounts.columns[openingIdx]!.width).toBeGreaterThan(14);

    for (const name of [
      MASTER_SHEET_ACCOUNT_TYPES,
      MASTER_SHEET_BILL_TRACKERS,
      MASTER_SHEET_CATEGORIES,
      MASTER_SHEET_SUBCATEGORIES,
      MASTER_SHEET_PAYMENT_MODES,
      MASTER_SHEET_TAGS,
      MASTER_SHEET_PAYEES,
      MASTER_SHEET_CASHBACK_RATES,
      MASTER_SHEET_RECURRING,
      MASTER_SHEET_BUDGETS,
    ]) {
      const sheet = workbook.getWorksheet(name) as unknown as ExportSheet;
      const headers = sheet.rows[0]!.map(String);
      headers.forEach((h, i) => {
        const expected = h === 'Icon' ? 10 : Math.max(14, h.length + 2);
        expect(sheet.columns[i]!.width).toBe(expected);
      });
    }
  });
});

describe('master export → validateMastersImport round-trip', () => {
  it('imports only the six importable sheets and accepts export-only columns', () => {
    const workbook = new ExcelJS.Workbook();
    appendMasterSheets(workbook, fullPayload());

    const rawSheets = rawMasterSheetsFromWorkbook(workbook);
    expect(rawSheets.map((s) => s.sheetName)).toEqual([...MASTER_SHEET_NAMES]);
    expect(rawSheets.map((s) => s.sheetName)).not.toContain(
      MASTER_SHEET_ACCOUNTS,
    );
    expect(rawSheets.map((s) => s.sheetName)).not.toContain(
      MASTER_SHEET_ACCOUNT_TYPES,
    );
    expect(rawSheets.map((s) => s.sheetName)).not.toContain(
      MASTER_SHEET_BILL_TRACKERS,
    );
    expect(rawSheets.map((s) => s.sheetName)).not.toContain(
      MASTER_SHEET_RECURRING,
    );
    expect(rawSheets.map((s) => s.sheetName)).not.toContain(
      MASTER_SHEET_BUDGETS,
    );

    const result = validateMastersImport(rawSheets, blankImportContext());
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.counts).toEqual({
      categories: 2,
      subcategories: 1,
      paymentModes: 1,
      tags: 1,
      payees: 1,
      cashbackRates: 1,
      skippedExisting: 0,
      duplicatesCollapsed: 0,
    });
    const payee = result.toCreate.find((c) => c.kind === 'payee');
    expect(payee).toEqual({
      kind: 'payee',
      name: 'Amazon',
      icon: '📦',
      aliases: ['APL', 'AMAZON PAY'],
    });
    const sub = result.toCreate.find((c) => c.kind === 'subcategory');
    expect(sub).toMatchObject({
      name: 'Lunch',
      categoryKind: 'expense',
      categoryName: 'Food',
    });
  });
});
