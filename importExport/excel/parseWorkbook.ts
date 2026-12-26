/**
 * ExcelJS workbook → raw sheets for transaction / masters import.
 */

import type ExcelJS from 'exceljs';

import { cellToOptionalString, unwrapCellValue } from './cellValue';
import { DATA_SHEET_NAME, IMPORT_HEADERS } from './headers';
import { MASTER_SHEET_NAMES } from './masterHeaders';
import type { RawImportSheet } from './validateImport';
import type { RawMasterSheet } from './validateMastersImport';

function sheetByName(
  workbook: ExcelJS.Workbook,
  name: string,
): ExcelJS.Worksheet | undefined {
  return workbook.worksheets.find(
    (ws) => ws.name.trim().toLowerCase() === name.toLowerCase(),
  );
}

function headerLabel(raw: unknown): string {
  return cellToOptionalString(raw) ?? '';
}

function readSheetMatrix(
  sheet: ExcelJS.Worksheet,
  minHeaderCols: number,
): { headers: string[]; rows: unknown[][] } {
  const headerRow = sheet.getRow(1);
  const headers: string[] = [];
  const colCount = Math.max(headerRow.cellCount, minHeaderCols);
  for (let c = 1; c <= colCount; c += 1) {
    headers.push(headerLabel(headerRow.getCell(c).value));
  }
  while (headers.length > 0 && headers[headers.length - 1] === '') {
    headers.pop();
  }

  const rows: unknown[][] = [];
  const lastRow = sheet.rowCount;
  for (let r = 2; r <= lastRow; r += 1) {
    const row = sheet.getRow(r);
    const cells: unknown[] = [];
    for (let c = 1; c <= headers.length; c += 1) {
      const value = unwrapCellValue(row.getCell(c).value);
      cells.push(value ?? null);
    }
    rows.push(cells);
  }

  return { headers, rows };
}

/**
 * Extract Transactions sheet only (PRD §14.5).
 * Never fall back to master / random sheets or older sheet names.
 */
export function rawSheetFromWorkbook(
  workbook: ExcelJS.Workbook,
  fileName: string,
): RawImportSheet {
  const sheet = sheetByName(workbook, DATA_SHEET_NAME);
  if (!sheet) {
    return { headers: [], rows: [], fileName };
  }
  const { headers, rows } = readSheetMatrix(sheet, IMPORT_HEADERS.length);
  return { headers, rows, fileName };
}

/**
 * Extract present official master sheets only (PRD §14.6).
 * Sheet tab match is case-insensitive; sheetName is always the official label.
 * Transactions / Instructions / unknown names are ignored.
 */
export function rawMasterSheetsFromWorkbook(
  workbook: ExcelJS.Workbook,
): RawMasterSheet[] {
  const out: RawMasterSheet[] = [];
  for (const official of MASTER_SHEET_NAMES) {
    const sheet = sheetByName(workbook, official);
    if (!sheet) continue;
    const { headers, rows } = readSheetMatrix(sheet, 1);
    // Canonical name so validateMastersImport keys match MASTER_SHEET_* constants.
    out.push({ sheetName: official, headers, rows });
  }
  return out;
}
