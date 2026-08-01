/**
 * Official import template: Instructions + Data + one sample row (PRD §14.3).
 */

import './polyfill';
import ExcelJS from 'exceljs';

import { DATA_SHEET_NAME, IMPORT_HEADERS, INSTRUCTIONS_SHEET_NAME } from './headers';

const INSTRUCTION_LINES = [
  'Expanager — transaction import template',
  '',
  'How to use',
  '1. Fill the Data sheet (do not rename the sheet or change header text).',
  '2. Save as .xlsx and import from Settings → Data → Backup & Restore → Excel.',
  '3. Every row is validated before any write. One error blocks the whole file.',
  '',
  'Rules',
  '• Max 1,000 data rows (excluding the header).',
  '• Date: Excel date cells or text YYYY-MM-DD only (not 01/08/26 text).',
  '• Type: Income, Expense, or Transfer (case-insensitive).',
  '• Fill the amount column that matches Type; leave the others blank.',
  '• Account / category / subcategory / mode / tag / payee names must already exist in the app.',
  '• Import never creates masters.',
  '• Subcategory must belong to that row’s Category.',
  '• Tags: separate names with semicolon or comma.',
  '• Cashback Percent: optional 0–100 (amount is calculated in-app, not taken from the file).',
  '• Linked Transaction Id: optional existing T-000001 style id.',
  '• Reconciled is not imported (always off on new rows).',
  '• New display ids (T-######) are assigned on save; spreadsheet ids are not reused.',
  '',
  'Columns on Data sheet (exact headers):',
  ...IMPORT_HEADERS.map((h, i) => `${i + 1}. ${h}`),
];

/** Sample values aligned to IMPORT_HEADERS order. */
const SAMPLE_ROW: (string | number)[] = [
  '2026-07-15',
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

export function buildTemplateWorkbook(): ExcelJS.Workbook {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'Expanager';
  workbook.created = new Date();

  const instructions = workbook.addWorksheet(INSTRUCTIONS_SHEET_NAME);
  INSTRUCTION_LINES.forEach((line, i) => {
    instructions.getCell(i + 1, 1).value = line;
  });
  instructions.getColumn(1).width = 88;

  const data = workbook.addWorksheet(DATA_SHEET_NAME);
  data.addRow([...IMPORT_HEADERS]);
  data.addRow(SAMPLE_ROW);

  const header = data.getRow(1);
  header.font = { bold: true };
  IMPORT_HEADERS.forEach((_, i) => {
    data.getColumn(i + 1).width = Math.max(14, IMPORT_HEADERS[i].length + 2);
  });

  return workbook;
}
