/**
 * Append global master sheets to an export workbook (PRD §14.4 / §14.7).
 * Icon is a separate column; Tags / Cashback have no icon.
 * Accounts + Account Types + Bill Trackers + Recurring + Budgets are
 * export-only (Include masters ON).
 */

import type ExcelJS from 'exceljs';
import type { MasterScope, MasterType } from '@/domain/masters';
import { formatBpAsPercent, minorToDisplay } from '@/domain/money';
import {
  recurringPatternSummary,
  recurringPatternTitle,
  type RecurringPattern,
} from '@/domain/recurring';
import { formatBudgetGrainLabel } from '@/features/budget/domain/box';
import type { BudgetGrain } from '@/features/budget/domain/types';

import { joinExportList } from './headers';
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
} from './masterHeaders';

export type ExportAccountRow = {
  name: string;
  accountType: string | null;
  icon: string | null;
  isCreditCard: boolean;
  openingBalanceMinor: number;
  openingAsOfDate: string;
  currentBalanceMinor: number;
  creditLimitMinor: number | null;
  billingCycleDay: number | null;
  paymentGracePeriodDays: number | null;
  minimumBalanceMinor: number | null;
  isArchived: boolean;
  rewardPointValuePaise: number;
  notes: string;
  attachments: string;
  sortOrder: number | null;
  colorHex: string | null;
};

export type ExportAccountTypeRow = {
  name: string;
  isCreditCard: boolean;
  isSystem: boolean;
  sortOrder: number;
};

export type ExportBillTrackerRow = {
  name: string;
  icon: string | null;
  billingCycleDay: number;
  paymentGracePeriodDays: number;
  notes: string;
  attachments: string;
  sortOrder: number;
};

export type ExportRecurringRow = {
  name: string;
  isActive: boolean;
  type: 'income' | 'expense' | 'transfer';
  incomeAmountMinor: number;
  expenseAmountMinor: number;
  transferAmountMinor: number;
  outflowAccountName: string;
  inflowAccountName: string;
  categoryName: string;
  subcategoryName: string;
  paymentModeName: string;
  tags: string;
  payeeName: string;
  remarks: string;
  cashbackPercentBp: number | null;
  pattern: RecurringPattern;
  weeklyWeekday: number | null;
  weeklyDaysMask: number | null;
  monthDay: number | null;
  annualMonth: number | null;
  annualDay: number | null;
  transactionTime: string | null;
  startDate: string;
  endDate: string | null;
  lastPostedDate: string | null;
  nextDueDate: string | null;
  skipDates: readonly string[];
};

export type ExportBudgetRow = {
  categoryName: string;
  subcategoryName: string;
  role: 'Parent' | 'Sub-category';
  kind: string;
  grain: BudgetGrain;
  amountMinor: number;
  startIso: string;
  endIso: string | null;
};

export type ExportCategoryRow = {
  name: string;
  kind: 'income' | 'expense';
  icon: string | null;
  isInvestment: boolean;
  sortOrder: number;
};

export type ExportSubcategoryRow = {
  categoryKind: 'income' | 'expense';
  categoryName: string;
  name: string;
  icon: string | null;
  sortOrder: number;
};

export type ExportNamedIconRow = {
  name: string;
  icon: string | null;
  /** Payees export only; comma-separated. */
  aliases?: string;
  sortOrder: number;
};

export type ExportNamedRow = {
  name: string;
  sortOrder: number;
};

export type ExportCashbackRow = {
  percentBp: number;
  sortOrder: number;
};

export type MasterExportPayload = {
  /** Export-only; always written when Include masters is ON. */
  accounts: readonly ExportAccountRow[];
  accountTypes: readonly ExportAccountTypeRow[];
  billTrackers: readonly ExportBillTrackerRow[];
  categories: readonly ExportCategoryRow[];
  subcategories: readonly ExportSubcategoryRow[];
  paymentModes: readonly ExportNamedIconRow[];
  tags: readonly ExportNamedRow[];
  payees: readonly ExportNamedIconRow[];
  cashbackRates: readonly ExportCashbackRow[];
  recurring: readonly ExportRecurringRow[];
  budgets: readonly ExportBudgetRow[];
  /** Types that are Account-wise — sheets still written empty (headers only). */
  accountWiseEmpty: readonly MasterType[];
};

export function emptyMasterExportPayload(
  over: Partial<MasterExportPayload> = {},
): MasterExportPayload {
  return {
    accounts: [],
    accountTypes: [],
    billTrackers: [],
    categories: [],
    subcategories: [],
    paymentModes: [],
    tags: [],
    payees: [],
    cashbackRates: [],
    recurring: [],
    budgets: [],
    accountWiseEmpty: [],
    ...over,
  };
}

function styleHeader(
  sheet: ExcelJS.Worksheet,
  headers: readonly string[],
): void {
  const header = sheet.getRow(1);
  header.font = { bold: true };
  headers.forEach((h, i) => {
    sheet.getColumn(i + 1).width = Math.max(14, h.length + 2);
  });
  const iconIdx = headers.indexOf('Icon');
  if (iconIdx >= 0) {
    sheet.getColumn(iconIdx + 1).width = 10;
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
  styleHeader(sheet, headers);
}

function optionalMinor(minor: number | null): string | number {
  if (minor == null) return '';
  return minorToDisplay(minor);
}

function optionalInt(n: number | null): string | number {
  if (n == null) return '';
  return n;
}

function amountCell(minor: number): string | number {
  if (minor === 0) return '';
  return minorToDisplay(minor);
}

function typeLabel(type: ExportRecurringRow['type']): string {
  if (type === 'income') return 'Income';
  if (type === 'expense') return 'Expense';
  return 'Transfer';
}

/**
 * Write export-only lists + the six importable master sheets.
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
    minorToDisplay(
      a.isCreditCard ? -a.openingBalanceMinor : a.openingBalanceMinor,
    ),
    a.openingAsOfDate,
    minorToDisplay(a.isCreditCard ? -a.currentBalanceMinor : a.currentBalanceMinor),
    optionalMinor(a.creditLimitMinor),
    optionalInt(a.billingCycleDay),
    optionalInt(a.paymentGracePeriodDays),
    optionalMinor(a.minimumBalanceMinor),
    a.isArchived ? 'Yes' : 'No',
    minorToDisplay(a.rewardPointValuePaise),
    a.notes,
    a.attachments,
    a.sortOrder ?? '',
    a.colorHex ?? '',
  ]);
  addSheet(workbook, MASTER_SHEET_ACCOUNTS, ACCOUNTS_HEADERS, accountRows);

  const accountTypeRows: (string | number)[][] = payload.accountTypes.map(
    (t) => [
      t.name,
      t.isCreditCard ? 'Yes' : 'No',
      t.isSystem ? 'Yes' : 'No',
      t.sortOrder,
    ],
  );
  addSheet(
    workbook,
    MASTER_SHEET_ACCOUNT_TYPES,
    ACCOUNT_TYPES_HEADERS,
    accountTypeRows,
  );

  const trackerRows: (string | number)[][] = payload.billTrackers.map((t) => [
    t.name,
    t.icon ?? '',
    t.billingCycleDay,
    t.paymentGracePeriodDays,
    t.notes,
    t.attachments,
    t.sortOrder,
  ]);
  addSheet(
    workbook,
    MASTER_SHEET_BILL_TRACKERS,
    BILL_TRACKERS_HEADERS,
    trackerRows,
  );

  const empty = new Set(payload.accountWiseEmpty);

  const catRows: (string | number)[][] = empty.has('category')
    ? []
    : payload.categories.map((c) => [
        c.name,
        c.kind === 'income' ? 'Income' : 'Expense',
        c.icon ?? '',
        c.isInvestment ? 'Yes' : 'No',
        c.sortOrder,
      ]);
  addSheet(
    workbook,
    MASTER_SHEET_CATEGORIES,
    CATEGORIES_EXPORT_HEADERS,
    catRows,
  );

  const subRows: (string | number)[][] = empty.has('subcategory')
    ? []
    : payload.subcategories.map((s) => [
        s.categoryKind === 'income' ? 'Income' : 'Expense',
        s.categoryName,
        s.name,
        s.icon ?? '',
        s.sortOrder,
      ]);
  addSheet(
    workbook,
    MASTER_SHEET_SUBCATEGORIES,
    SUBCATEGORIES_EXPORT_HEADERS,
    subRows,
  );

  const modeRows: (string | number)[][] = empty.has('payment_mode')
    ? []
    : payload.paymentModes.map((m) => [m.name, m.icon ?? '', m.sortOrder]);
  addSheet(
    workbook,
    MASTER_SHEET_PAYMENT_MODES,
    NAMED_ICON_EXPORT_HEADERS,
    modeRows,
  );

  const tagRows: (string | number)[][] = empty.has('tag')
    ? []
    : payload.tags.map((t) => [t.name, t.sortOrder]);
  addSheet(workbook, MASTER_SHEET_TAGS, TAGS_EXPORT_HEADERS, tagRows);

  const payeeRows: (string | number)[][] = empty.has('payee')
    ? []
    : payload.payees.map((p) => [
        p.name,
        p.icon ?? '',
        p.aliases ?? '',
        p.sortOrder,
      ]);
  addSheet(
    workbook,
    MASTER_SHEET_PAYEES,
    PAYEES_EXPORT_HEADERS,
    payeeRows,
  );

  const cbRows: (string | number)[][] = empty.has('cashback_rate')
    ? []
    : payload.cashbackRates.map((r) => [
        formatBpAsPercent(r.percentBp),
        r.sortOrder,
      ]);
  addSheet(
    workbook,
    MASTER_SHEET_CASHBACK_RATES,
    CASHBACK_RATES_EXPORT_HEADERS,
    cbRows,
  );

  const recurringRows: (string | number)[][] = payload.recurring.map((r) => [
    r.name,
    r.isActive ? 'Yes' : 'No',
    typeLabel(r.type),
    amountCell(r.incomeAmountMinor),
    amountCell(r.expenseAmountMinor),
    amountCell(r.transferAmountMinor),
    r.outflowAccountName,
    r.inflowAccountName,
    r.categoryName,
    r.subcategoryName,
    r.paymentModeName,
    r.tags,
    r.payeeName,
    r.remarks,
    r.cashbackPercentBp == null
      ? ''
      : formatBpAsPercent(r.cashbackPercentBp),
    recurringPatternTitle(r.pattern),
    recurringPatternSummary({
      pattern: r.pattern,
      weeklyWeekday: r.weeklyWeekday,
      weeklyDaysMask: r.weeklyDaysMask,
      monthDay: r.monthDay,
      annualMonth: r.annualMonth,
      annualDay: r.annualDay,
    }),
    r.transactionTime ?? '',
    r.startDate,
    r.endDate ?? '',
    r.lastPostedDate ?? '',
    r.nextDueDate ?? '',
    joinExportList(r.skipDates),
  ]);
  addSheet(workbook, MASTER_SHEET_RECURRING, RECURRING_HEADERS, recurringRows);

  const budgetRows: (string | number)[][] = payload.budgets.map((b) => [
    b.categoryName,
    b.subcategoryName,
    b.role,
    b.kind,
    formatBudgetGrainLabel(b.grain),
    minorToDisplay(b.amountMinor),
    b.startIso,
    b.endIso ?? '',
  ]);
  addSheet(workbook, MASTER_SHEET_BUDGETS, BUDGETS_HEADERS, budgetRows);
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
