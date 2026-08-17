/** Shown when the picked file is not a readable .xlsx. */
export const EXCEL_XLSX_ONLY_MESSAGE =
  'Use the .xlsx template. CSV and old .xls files are not supported.';

export function isExcelXlsxFileName(fileName: string): boolean {
  return fileName.trim().toLowerCase().endsWith('.xlsx');
}

export function excelWorkbookOpenErrorMessage(fileName: string): string {
  if (!isExcelXlsxFileName(fileName)) return EXCEL_XLSX_ONLY_MESSAGE;
  return 'Could not read or validate the Excel file.';
}
