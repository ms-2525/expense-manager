import { DATA_SHEET_NAME } from '../headers';
import { MASTER_SHEET_CATEGORIES } from '../masterHeaders';
import {
  rawMasterSheetsFromWorkbook,
  rawSheetFromWorkbook,
} from '../parseWorkbook';

type FakeCell = { value: unknown };
type FakeRow = { cellCount: number; getCell: (c: number) => FakeCell };
type FakeSheet = {
  name: string;
  rowCount: number;
  getRow: (r: number) => FakeRow;
};

function sheet(
  name: string,
  header: unknown[],
  data: unknown[][] = [],
): FakeSheet {
  const rows: unknown[][] = [header, ...data];
  return {
    name,
    rowCount: rows.length,
    getRow: (r: number) => {
      const cells = rows[r - 1] ?? [];
      return {
        cellCount: cells.length,
        getCell: (c: number) => ({ value: cells[c - 1] ?? null }),
      };
    },
  };
}

function workbook(sheets: FakeSheet[]) {
  return { worksheets: sheets } as never;
}

describe('rawSheetFromWorkbook', () => {
  it('reads Transactions sheet only', () => {
    const wb = workbook([
      sheet(MASTER_SHEET_CATEGORIES, ['Name', 'Kind', 'Icon'], [
        ['Food', 'Expense', '🍔'],
      ]),
      sheet(DATA_SHEET_NAME, ['Date', 'Type'], [['2026-01-01', 'Expense']]),
    ]);
    const raw = rawSheetFromWorkbook(wb, 'a.xlsx');
    expect(raw.headers[0]).toBe('Date');
    expect(raw.rows).toHaveLength(1);
  });

  it('keeps a blank data row so excelRow still matches the spreadsheet', () => {
    const wb = workbook([
      sheet(DATA_SHEET_NAME, ['Date', 'Type'], [
        ['', ''],
        ['2026-01-01', 'Expense'],
      ]),
    ]);
    const raw = rawSheetFromWorkbook(wb, 'blank-row.xlsx');
    expect(raw.rows).toHaveLength(2);
    expect(raw.rows[1][0]).toBe('2026-01-01');
  });

  it('rejects non-Transactions sheet names (no legacy Data alias)', () => {
    const wb = workbook([
      sheet('Data', ['Date', 'Type'], [['2026-01-02', 'Income']]),
    ]);
    const raw = rawSheetFromWorkbook(wb, 'old-name.xlsx');
    expect(raw.headers).toEqual([]);
    expect(raw.rows).toEqual([]);
  });

  it('does not fall back to master sheets when Transactions is missing', () => {
    const wb = workbook([
      sheet(MASTER_SHEET_CATEGORIES, ['Name', 'Kind', 'Icon'], [
        ['Food', 'Expense', ''],
      ]),
    ]);
    const raw = rawSheetFromWorkbook(wb, 'masters-only.xlsx');
    expect(raw.headers).toEqual([]);
    expect(raw.rows).toEqual([]);
  });
});

describe('rawMasterSheetsFromWorkbook', () => {
  it('returns only official master sheets', () => {
    const wb = workbook([
      sheet('Instructions', ['Note'], [['hi']]),
      sheet(DATA_SHEET_NAME, ['Date'], [['2026-01-01']]),
      sheet(MASTER_SHEET_CATEGORIES, ['Name', 'Kind', 'Icon'], [
        ['Food', 'Expense', '🍔'],
      ]),
      sheet('Random', ['A'], [['x']]),
      sheet('Bill Trackers', ['Name'], [['Amex']]),
      sheet('Recurring', ['Name'], [['Rent']]),
      sheet('Budgets', ['Category'], [['Food']]),
    ]);
    const sheets = rawMasterSheetsFromWorkbook(wb);
    expect(sheets.map((s) => s.sheetName)).toEqual([MASTER_SHEET_CATEGORIES]);
    expect(sheets[0].rows).toHaveLength(1);
  });

  it('matches master sheet tabs case-insensitively and canonicalizes the name', () => {
    const wb = workbook([
      sheet('categories', ['Name', 'Kind', 'Icon'], [
        ['Food', 'Expense', '🍔'],
      ]),
      sheet('PAYMENT MODES', ['Name', 'Icon'], [['UPI', '📱']]),
      sheet('cashback rates', ['Percent'], [[1.5]]),
    ]);
    const sheets = rawMasterSheetsFromWorkbook(wb);
    expect(sheets.map((s) => s.sheetName)).toEqual([
      MASTER_SHEET_CATEGORIES,
      'Payment Modes',
      'Cashback Rates',
    ]);
    expect(sheets[0].rows).toEqual([['Food', 'Expense', '🍔']]);
    expect(sheets[1].rows).toEqual([['UPI', '📱']]);
    expect(sheets[2].rows).toEqual([[1.5]]);
  });

  it('unwraps rich-text headers and data cells', () => {
    const wb = workbook([
      sheet(
        MASTER_SHEET_CATEGORIES,
        [{ richText: [{ text: 'Na' }, { text: 'me' }] }, 'Kind', 'Icon'],
        [
          [
            { richText: [{ text: 'Ama' }, { text: 'zon' }] },
            'Expense',
            { richText: [{ text: 'dY' }, { text: '"' }] },
          ],
        ],
      ),
    ]);
    const sheets = rawMasterSheetsFromWorkbook(wb);
    expect(sheets[0].headers).toEqual(['Name', 'Kind', 'Icon']);
    expect(sheets[0].rows[0][0]).toBe('Amazon');
    expect(sheets[0].rows[0][2]).toBe('dY"');
  });
});
