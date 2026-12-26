import {
  CATEGORIES_EXPORT_HEADERS,
  CATEGORIES_HEADERS,
  MASTER_SHEET_CATEGORIES,
} from '../masterHeaders';
import { appendMasterSheets, emptyMasterExportPayload } from '../exportMasters';

jest.mock('exceljs', () => {
  class MockSheet {
    name: string;
    rows: unknown[][] = [];
    constructor(name: string) {
      this.name = name;
    }
    addRow(vals: unknown[]) {
      this.rows.push([...vals]);
      return { font: {} };
    }
    getRow(n: number) {
      const vals = this.rows[n - 1] ?? [];
      return {
        font: {},
        getCell: (i: number) => ({ value: vals[i - 1] }),
      };
    }
    getColumn() {
      return { width: 0 };
    }
  }
  class Workbook {
    private sheets: MockSheet[] = [];
    addWorksheet(name: string) {
      const s = new MockSheet(name);
      this.sheets.push(s);
      return s;
    }
    getWorksheet(name: string) {
      return this.sheets.find((s) => s.name === name);
    }
  }
  return { __esModule: true, default: { Workbook }, Workbook };
});

import ExcelJS from 'exceljs';

describe('Categories Investment column (Excel masters)', () => {
  it('includes Investment in official Categories headers', () => {
    expect(CATEGORIES_HEADERS).toEqual(['Name', 'Kind', 'Icon', 'Investment']);
  });

  it('export writes Yes/No from isInvestment flag plus sort order', () => {
    const workbook = new ExcelJS.Workbook();
    appendMasterSheets(
      workbook,
      emptyMasterExportPayload({
        categories: [
          {
            name: 'SIP',
            kind: 'expense',
            icon: null,
            isInvestment: true,
            sortOrder: 0,
          },
          {
            name: 'Food',
            kind: 'expense',
            icon: '🍔',
            isInvestment: false,
            sortOrder: 1,
          },
          {
            name: 'Salary',
            kind: 'income',
            icon: null,
            isInvestment: false,
            sortOrder: 2,
          },
        ],
      }),
    );
    const sheet = workbook.getWorksheet(MASTER_SHEET_CATEGORIES) as unknown as {
      rows: unknown[][];
    };
    expect([...CATEGORIES_HEADERS]).toEqual(['Name', 'Kind', 'Icon', 'Investment']);
    expect(sheet.rows[0]).toEqual([...CATEGORIES_EXPORT_HEADERS]);
    expect(sheet.rows[1]).toEqual(['SIP', 'Expense', '', 'Yes', 0]);
    expect(sheet.rows[2]).toEqual(['Food', 'Expense', '🍔', 'No', 1]);
    expect(sheet.rows[3]).toEqual(['Salary', 'Income', '', 'No', 2]);
  });
});
