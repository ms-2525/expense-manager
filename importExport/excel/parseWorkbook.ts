/**
 * ExcelJS workbook → RawImportSheet for validateImport.
 */

import type ExcelJS from 'exceljs';

import { DATA_SHEET_NAME, IMPORT_HEADERS } from './headers';
import type { RawImportSheet } from './validateImport';

function sheetByName(
  workbook: ExcelJS.Workbook,
  name: string,
): ExcelJS.Worksheet | undefined {
  return workbook.worksheets.find(
    (ws) => ws.name.trim().toLowerCase() === name.toLowerCase(),
  );
}

/**
 * Extract Transactions sheet headers + row values.
 * Prefer sheet named "Transactions" (legacy alias "Data" accepted);
 * fall back to first non-Instructions worksheet.
 */
export function rawSheetFromWorkbook(
  workbook: ExcelJS.Workbook,
  fileName: string,
): RawImportSheet {
  const sheet =
    sheetByName(workbook, DATA_SHEET_NAME) ??
    sheetByName(workbook, 'Data') ??
    workbook.worksheets.find(
      (ws) => ws.name.trim().toLowerCase() !== 'instructions',
    ) ??
    workbook.worksheets[0];
  if (!sheet) {
    return { headers: [], rows: [], fileName };
  }

  const headerRow = sheet.getRow(1);
  const headers: string[] = [];
  const colCount = Math.max(headerRow.cellCount, IMPORT_HEADERS.length);
  for (let c = 1; c <= colCount; c += 1) {
    const raw = headerRow.getCell(c).value;
    if (raw == null || raw === '') {
      headers.push('');
    } else if (typeof raw === 'string' || typeof raw === 'number') {
      headers.push(String(raw).trim());
    } else if (typeof raw === 'object' && raw !== null && 'text' in raw) {
      headers.push(String((raw as { text: string }).text).trim());
    } else {
      headers.push(String(raw).trim());
    }
  }

  // Trim trailing empty header labels
  while (headers.length > 0 && headers[headers.length - 1] === '') {
    headers.pop();
  }

  const rows: unknown[][] = [];
  const lastRow = sheet.rowCount;
  for (let r = 2; r <= lastRow; r += 1) {
    const row = sheet.getRow(r);
    const cells: unknown[] = [];
    let any = false;
    for (let c = 1; c <= headers.length; c += 1) {
      const cell = row.getCell(c);
      // Prefer result for formulas; Date objects stay as Date
      let value: unknown = cell.value;
      if (
        value &&
        typeof value === 'object' &&
        'result' in (value as object)
      ) {
        value = (value as { result: unknown }).result;
      }
      cells.push(value ?? null);
      if (value != null && String(value).trim() !== '') any = true;
    }
    if (any) rows.push(cells);
  }

  return { headers, rows, fileName };
}
