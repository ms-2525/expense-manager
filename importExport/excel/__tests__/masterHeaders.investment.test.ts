import {
  CATEGORIES_HEADERS,
  MASTER_SHEET_CATEGORIES,
} from '../masterHeaders';
import { appendMasterSheets } from '../exportMasters';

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

  it('export writes Yes/No from isInvestment flag', () => {
    const workbook = new ExcelJS.Workbook();
    appendMasterSheets(workbook, {
      accounts: [],
      categories: [
        { name: 'SIP', kind: 'expense', icon: null, isInvestment: true },
        { name: 'Food', kind: 'expense', icon: '🍔', isInvestment: false },
        { name: 'Salary', kind: 'income', icon: null, isInvestment: false },
      ],
      subcategories: [],
      paymentModes: [],
      tags: [],
      payees: [],
      cashbackRates: [],
      accountWiseEmpty: [],
    });
    const sheet = workbook.getWorksheet(MASTER_SHEET_CATEGORIES) as unknown as {
      rows: unknown[][];
    };
    expect(sheet.rows[0]).toEqual([...CATEGORIES_HEADERS]);
    expect(sheet.rows[1]).toEqual(['SIP', 'Expense', '', 'Yes']);
    expect(sheet.rows[2]).toEqual(['Food', 'Expense', '🍔', 'No']);
    expect(sheet.rows[3]).toEqual(['Salary', 'Income', '', 'No']);
  });
});
