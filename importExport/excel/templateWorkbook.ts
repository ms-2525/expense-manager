/**
 * Official import template: Instructions + master sheets (with Icon) + Transactions.
 * PRD §14.3 / §14.7.
 */

import './polyfill';
import ExcelJS from 'exceljs';

import { APP_SHORT_NAME } from '@/domain/branding';

import {
  DATA_SHEET_NAME,
  IMPORT_HEADERS,
  INSTRUCTIONS_SHEET_NAME,
  isMandatoryImportHeader,
} from './headers';
import {
  CASHBACK_RATES_HEADERS,
  CATEGORIES_HEADERS,
  MASTER_SHEET_CASHBACK_RATES,
  MASTER_SHEET_CATEGORIES,
  MASTER_SHEET_PAYMENT_MODES,
  MASTER_SHEET_PAYEES,
  MASTER_SHEET_SUBCATEGORIES,
  MASTER_SHEET_TAGS,
  MAX_MASTER_SHEET_ROWS,
  NAMED_ICON_MASTER_HEADERS,
  PAYEES_TEMPLATE_HEADERS,
  SUBCATEGORIES_HEADERS,
  TAGS_HEADERS,
} from './masterHeaders';

const INSTRUCTION_LINES = [
  `${APP_SHORT_NAME} — Excel import template (transactions + masters)`,
  '',
  'This file is import-only: only importable sheets and importable columns.',
  'It does NOT include Accounts, Account Types, Bill Trackers, Recurring, or Budgets, or export-only transaction columns (balances, SMS, status, …).',
  '',
  'How to use',
  '1. Fill the sheets you need. Sheet names and row-1 headers must stay exact.',
  '2. Save as .xlsx → Settings → Data → Backup & Restore → Excel.',
  '3. Use Import transactions for the Transactions sheet; Import masters for master sheets.',
  '4. Each import validates fully before any write. Errors block that import action.',
  '5. Sample rows on every sheet are examples — delete any you do not want to import.',
  '   The Transactions sample assumes an account named Cash exists (create it or edit that cell).',
  '',
  'Sheets in this template',
  '• Instructions (this sheet — never imported)',
  '• Categories, Subcategories, Payment Modes, Tags, Payees, Cashback Rates',
  '• Transactions',
  '',
  'Master sheets (global lists only)',
  '• Create-missing only: new names are added; existing names are skipped (including Others).',
  '• Icon is a SEPARATE column (emoji). Never put the icon inside the Name cell.',
  '• Categories: Name, Kind, Icon, Investment — Kind = Income or Expense; Investment = Yes/No (expense only; blank = No).',
  '• Subcategories: Category Kind, Category, Name, Icon — parent must match a category.',
  '• Payment Modes: Name, Icon.',
  '• Payees: Name, Icon, optional Aliases (comma-separated; each 3–80 characters, no commas). Aliases apply on create only.',
  '• Tags: Name only (no icons; no comma or semicolon).',
  '• Cashback Rates: Percent only (e.g. 1.5, or a 5% cell = 5%; must be greater than 0).',
  `• Max ${MAX_MASTER_SHEET_ROWS} data rows per master sheet.`,
  '• Account-wise master types cannot be imported here — switch to Global or use Full backup.',
  '• Accounts, Account Types, Bill Trackers, Recurring, and Budgets are export-only (Include masters ON). They are not on this template and are not imported.',
  '',
  'Transactions sheet (import columns only)',
  '• Max 1,000 data rows (excluding the header).',
  '• Header style: bold + italic = required for its Type (Date + Type always; Amount / Account / Category by row Type); bold only = optional. Blank or unused columns may be omitted.',
  '• Date: required. Excel date cells or text YYYY-MM-DD only.',
  '• Time: optional. Prefer HH:mm (24-hour). Excel time cells and text (including h:mm AM/PM) are accepted. Blank = date-only.',
  '• Type: Income, Expense, or Transfer (case-insensitive).',
  '• Account / category / mode / tag / payee names must already exist (or create masters first). Payees match by name only.',
  '• Tags: comma or semicolon (Tag1, Tag2). Tag names cannot contain a comma or semicolon.',
  '• Cashback Percent optional: blank = no rate; 0 / 0% = explicit 0%; a 5% cell = 5%; text "5" = 5%. Cashback amount is calculated in-app.',
  '• Do not add export-only columns (Reconciled, SMS Text, running balances, Transaction Id, Cashback Amount, Status, Reward Point Value, Recurring Template, Linked Parent Id, …).',
  '',
  'Columns on Transactions sheet for import (exact headers):',
  ...IMPORT_HEADERS.map((h, i) => {
    const mark = isMandatoryImportHeader(h) ? ' (mandatory)' : ' (optional)';
    return `${i + 1}. ${h}${mark}`;
  }),
];

const SAMPLE_DATA_ROW: (string | number)[] = [
  '2026-07-15',
  '',
  'Expense',
  '',
  250.5,
  '',
  'Cash',
  '',
  'Food',
  '',
  'UPI',
  '',
  '',
  'Sample coffee — delete this row before real import',
  '',
  '',
];

function addHeaderedSheet(
  workbook: ExcelJS.Workbook,
  name: string,
  headers: readonly string[],
  sampleRows: readonly (string | number)[][] = [],
): void {
  const sheet = workbook.addWorksheet(name);
  sheet.addRow([...headers]);
  sheet.getRow(1).font = { bold: true };
  for (const row of sampleRows) {
    sheet.addRow([...row]);
  }
  headers.forEach((h, i) => {
    sheet.getColumn(i + 1).width =
      h === 'Icon' ? 10 : Math.max(14, h.length + 2);
  });
}

export function buildTemplateWorkbook(): ExcelJS.Workbook {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = APP_SHORT_NAME;
  workbook.created = new Date();

  const instructions = workbook.addWorksheet(INSTRUCTIONS_SHEET_NAME);
  INSTRUCTION_LINES.forEach((line, i) => {
    instructions.getCell(i + 1, 1).value = line;
  });
  instructions.getColumn(1).width = 96;

  addHeaderedSheet(workbook, MASTER_SHEET_CATEGORIES, CATEGORIES_HEADERS, [
    ['Food', 'Expense', '🍔', 'No'],
    ['Salary', 'Income', '💰', 'No'],
    ['Others', 'Expense', '', 'No'],
  ]);
  addHeaderedSheet(
    workbook,
    MASTER_SHEET_SUBCATEGORIES,
    SUBCATEGORIES_HEADERS,
    [
      ['Expense', 'Food', 'Groceries', '🛒'],
      ['Expense', 'Food', 'Restaurants', '🍽️'],
    ],
  );
  addHeaderedSheet(
    workbook,
    MASTER_SHEET_PAYMENT_MODES,
    NAMED_ICON_MASTER_HEADERS,
    [
      ['UPI', '📱'],
      ['Cash', '💵'],
    ],
  );
  addHeaderedSheet(workbook, MASTER_SHEET_TAGS, TAGS_HEADERS, [
    ['Personal'],
    ['Work'],
  ]);
  addHeaderedSheet(workbook, MASTER_SHEET_PAYEES, PAYEES_TEMPLATE_HEADERS, [
    ['Amazon', '📦', 'APL, AMAZON PAY'],
    ['Employer', '👔'],
  ]);
  addHeaderedSheet(
    workbook,
    MASTER_SHEET_CASHBACK_RATES,
    CASHBACK_RATES_HEADERS,
    [[1.5], [5]],
  );

  const data = workbook.addWorksheet(DATA_SHEET_NAME);
  data.addRow([...IMPORT_HEADERS]);
  data.addRow(SAMPLE_DATA_ROW);
  IMPORT_HEADERS.forEach((h, i) => {
    const cell = data.getRow(1).getCell(i + 1);
    cell.font = isMandatoryImportHeader(h)
      ? { bold: true, italic: true }
      : { bold: true };
    data.getColumn(i + 1).width = Math.max(14, h.length + 2);
  });

  return workbook;
}
