/**
 * Append global master sheets to an export workbook (PRD §14.4 / §14.7).
 * Icon is a separate column; Tags / Cashback have no icon.
 * Accounts sheet is export-only (first when Include masters is ON).
 */

import type ExcelJS from 'exceljs';
import type { MasterScope, MasterType } from '@/domain/masters';
import { formatBpAsPercent, minorToDisplay } from '@/domain/money';

import {
  ACCOUNTS_HEADERS,
  CASHBACK_RATES_HEADERS,
  CATEGORIES_HEADERS,
  MASTER_SHEET_ACCOUNTS,
  MASTER_SHEET_CASHBACK_RATES,
  MASTER_SHEET_CATEGORIES,
  MASTER_SHEET_PAYMENT_MODES,
  MASTER_SHEET_PAYEES,
  MASTER_SHEET_SUBCATEGORIES,
  MASTER_SHEET_TAGS,
  NAMED_ICON_MASTER_HEADERS,
  SUBCATEGORIES_HEADERS,
  TAGS_HEADERS,
} from './masterHeaders';

export type ExportAccountRow = {
  name: string;
  accountType: string | null;
  icon: string | null;
  openingBalanceMinor: number;
  openingAsOfDate: string;
  currentBalanceMinor: number;
  creditLimitMinor: number | null;
  billingCycleDay: number | null;
  paymentGracePeriodDays: number | null;
  isArchived: boolean;
};

export type ExportCategoryRow = {
  name: string;
  kind: 'income' | 'expense';
  icon: string | null;
  isInvestment: boolean;
};

export type ExportSubcategoryRow = {
  categoryKind: 'income' | 'expense';
  categoryName: string;
  name: string;
  icon: string | null;
};

export type ExportNamedIconRow = {
  name: string;
  icon: string | null;
};

export type ExportNamedRow = {
  name: string;
};

export type ExportCashbackRow = {
  percentBp: number;
};

export type MasterExportPayload = {
  /** Export-only; always written when Include masters is ON. */
  accounts: readonly ExportAccountRow[];
  categories: readonly ExportCategoryRow[];
  subcategories: readonly ExportSubcategoryRow[];
  paymentModes: readonly ExportNamedIconRow[];
  tags: readonly ExportNamedRow[];
  payees: readonly ExportNamedIconRow[];
  cashbackRates: readonly ExportCashbackRow[];
  /** Types that are Account-wise — sheets still written empty (headers only). */
  accountWiseEmpty: readonly MasterType[];
};

function styleHeader(sheet: ExcelJS.Worksheet, colCount: number): void {
  const header = sheet.getRow(1);
  header.font = { bold: true };
  for (let i = 1; i <= colCount; i++) {
    sheet.getColumn(i).width = Math.max(14, 12);
  }
}

function addSheet(
  workbook: ExcelJS.Workbook,
  name: string,
  headers: readonly string[],
  rows: readonly (string | number)[][],
): void {
  const sheet = workbook.addWorksheet(name);
  sheet.addRow([...headers]);
  for (const row of rows) {
    sheet.addRow([...row]);
  }
  styleHeader(sheet, headers.length);
  const iconIdx = headers.indexOf('Icon');
  if (iconIdx >= 0) {
    sheet.getColumn(iconIdx + 1).width = 10;
  }
}

function optionalMinor(minor: number | null): string | number {
  if (minor == null) return '';
  return minorToDisplay(minor);
}

function optionalInt(n: number | null): string | number {
  if (n == null) return '';
  return n;
}

/**
 * Write Accounts (export-only) then all six importable master sheets.
 * Account-wise types get headers only.
 */
export function appendMasterSheets(
  workbook: ExcelJS.Workbook,
  payload: MasterExportPayload,
): void {
  const accountRows: (string | number)[][] = payload.accounts.map((a) => [
    a.name,
    a.accountType ?? '',
    a.icon ?? '',
    minorToDisplay(a.openingBalanceMinor),
    a.openingAsOfDate,
    minorToDisplay(a.currentBalanceMinor),
    optionalMinor(a.creditLimitMinor),
    optionalInt(a.billingCycleDay),
    optionalInt(a.paymentGracePeriodDays),
    a.isArchived ? 'Yes' : 'No',
  ]);
  addSheet(workbook, MASTER_SHEET_ACCOUNTS, ACCOUNTS_HEADERS, accountRows);

  const empty = new Set(payload.accountWiseEmpty);

  const catRows: (string | number)[][] = empty.has('category')
    ? []
    : payload.categories.map((c) => [
        c.name,
        c.kind === 'income' ? 'Income' : 'Expense',
        c.icon ?? '',
        c.isInvestment ? 'Yes' : 'No',
      ]);
  addSheet(workbook, MASTER_SHEET_CATEGORIES, CATEGORIES_HEADERS, catRows);

  const subRows: (string | number)[][] = empty.has('subcategory')
    ? []
    : payload.subcategories.map((s) => [
        s.categoryKind === 'income' ? 'Income' : 'Expense',
        s.categoryName,
        s.name,
        s.icon ?? '',
      ]);
  addSheet(
    workbook,
    MASTER_SHEET_SUBCATEGORIES,
    SUBCATEGORIES_HEADERS,
    subRows,
  );

  const modeRows: (string | number)[][] = empty.has('payment_mode')
    ? []
    : payload.paymentModes.map((m) => [m.name, m.icon ?? '']);
  addSheet(
    workbook,
    MASTER_SHEET_PAYMENT_MODES,
    NAMED_ICON_MASTER_HEADERS,
    modeRows,
  );

  const tagRows: (string | number)[][] = empty.has('tag')
    ? []
    : payload.tags.map((t) => [t.name]);
  addSheet(workbook, MASTER_SHEET_TAGS, TAGS_HEADERS, tagRows);

  const payeeRows: (string | number)[][] = empty.has('payee')
    ? []
    : payload.payees.map((p) => [p.name, p.icon ?? '']);
  addSheet(
    workbook,
    MASTER_SHEET_PAYEES,
    NAMED_ICON_MASTER_HEADERS,
    payeeRows,
  );

  const cbRows: (string | number)[][] = empty.has('cashback_rate')
    ? []
    : payload.cashbackRates.map((r) => [formatBpAsPercent(r.percentBp)]);
  addSheet(
    workbook,
    MASTER_SHEET_CASHBACK_RATES,
    CASHBACK_RATES_HEADERS,
    cbRows,
  );
}

/** Human labels for export summary “skipped Account-wise” tip. */
export function masterTypeExportLabel(type: MasterType): string {
  switch (type) {
    case 'category':
    case 'subcategory':
      return 'Categories & subcategories';
    case 'payment_mode':
      return 'Payment modes';
    case 'tag':
      return 'Tags';
    case 'payee':
      return 'Payees';
    case 'cashback_rate':
      return 'Cashback rates';
    default:
      return type;
  }
}

export function accountWiseTypesFromScopes(
  scopes: Record<MasterType, MasterScope>,
): MasterType[] {
  const out: MasterType[] = [];
  const types: MasterType[] = [
    'category',
    'subcategory',
    'payment_mode',
    'tag',
    'payee',
    'cashback_rate',
  ];
  for (const t of types) {
    if (scopes[t] === 'account_wise') out.push(t);
  }
  return out;
}
