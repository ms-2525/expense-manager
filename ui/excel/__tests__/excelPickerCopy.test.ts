import {
  EXCEL_XLSX_ONLY_MESSAGE,
  excelWorkbookOpenErrorMessage,
  isExcelXlsxFileName,
} from '../excelPickerCopy';

describe('excel picker copy', () => {
  it('treats only .xlsx as the supported name', () => {
    expect(isExcelXlsxFileName('book.xlsx')).toBe(true);
    expect(isExcelXlsxFileName('BOOK.XLSX')).toBe(true);
    expect(isExcelXlsxFileName('book.csv')).toBe(false);
    expect(isExcelXlsxFileName('book.xls')).toBe(false);
  });

  it('tells the user to use the xlsx template for csv/xls', () => {
    expect(excelWorkbookOpenErrorMessage('rows.csv')).toBe(
      EXCEL_XLSX_ONLY_MESSAGE,
    );
    expect(excelWorkbookOpenErrorMessage('old.xls')).toBe(
      EXCEL_XLSX_ONLY_MESSAGE,
    );
  });
});
