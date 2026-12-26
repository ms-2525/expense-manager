/**
 * Import template must contain only importable sheets + importable columns.
 * Accounts / export-only Transactions columns must never appear here.
 */

jest.mock('exceljs', () => {
  class MockSheet {
    name: string;
    rows: unknown[][] = [];
    cellFonts: Record<string, { bold?: boolean; italic?: boolean }> = {};
    constructor(name: string) {
      this.name = name;
    }
    addRow(vals: unknown[]) {
      this.rows.push([...vals]);
      return { font: {} };
    }
    getRow(n: number) {
      const vals = this.rows[n - 1] ?? [];
      const sheet = this;
      return {
        font: {},
        getCell: (i: number) => {
          const key = `${n}:${i}`;
          const cell = {
            get value() {
              return vals[i - 1];
            },
            set value(v: unknown) {
              vals[i - 1] = v;
            },
            get font() {
              return sheet.cellFonts[key] ?? {};
            },
            set font(f: { bold?: boolean; italic?: boolean }) {
              sheet.cellFonts[key] = f;
            },
          };
          return cell;
        },
      };
    }
    getColumn() {
      return { width: 0 };
    }
    getCell(row: number, col: number) {
      if (!this.rows[row - 1]) this.rows[row - 1] = [];
      const r = this.rows[row - 1];
      const key = `${row}:${col}`;
      const sheet = this;
      const cell = {
        get value() {
          return r[col - 1];
        },
        set value(v: unknown) {
          r[col - 1] = v;
        },
        get font() {
          return sheet.cellFonts[key] ?? {};
        },
        set font(f: { bold?: boolean; italic?: boolean }) {
          sheet.cellFonts[key] = f;
        },
      };
      return cell;
    }
  }
  class Workbook {
    creator = '';
    created = new Date();
    private sheets: MockSheet[] = [];
    addWorksheet(name: string) {
      const s = new MockSheet(name);
      this.sheets.push(s);
      return s;
    }
    getWorksheet(name: string) {
      return this.sheets.find((s) => s.name === name);
    }
    get worksheets() {
      return this.sheets;
    }
  }
  return { __esModule: true, default: { Workbook }, Workbook };
});

import {
  FORBIDDEN_IMPORT_HEADERS,
  IMPORT_HEADERS,
  isMandatoryImportHeader,
} from '../headers';
import {
  CASHBACK_RATES_HEADERS,
  CATEGORIES_HEADERS,
  MASTER_SHEET_ACCOUNTS,
  MASTER_SHEET_ACCOUNT_TYPES,
  MASTER_SHEET_BILL_TRACKERS,
  MASTER_SHEET_BUDGETS,
  MASTER_SHEET_RECURRING,
  MASTER_SHEET_CASHBACK_RATES,
  MASTER_SHEET_CATEGORIES,
  MASTER_SHEET_NAMES,
  MASTER_SHEET_PAYMENT_MODES,
  MASTER_SHEET_PAYEES,
  MASTER_SHEET_SUBCATEGORIES,
  MASTER_SHEET_TAGS,
  NAMED_ICON_MASTER_HEADERS,
  PAYEES_EXPORT_HEADERS,
  PAYEES_TEMPLATE_HEADERS,
  SUBCATEGORIES_HEADERS,
  TAGS_HEADERS,
} from '../masterHeaders';
import { buildTemplateWorkbook } from '../templateWorkbook';

function headerRow(sheet: {
  getRow: (n: number) => { getCell: (i: number) => { value: unknown } };
}): string[] {
  const row = sheet.getRow(1);
  const out: string[] = [];
  for (let i = 1; i <= 40; i++) {
    const v = row.getCell(i).value;
    if (v == null || v === '') break;
    out.push(String(v));
  }
  return out;
}

describe('buildTemplateWorkbook', () => {
  it('marks the template as created by WM$G', () => {
    const wb = buildTemplateWorkbook() as unknown as {
      creator: string;
      getWorksheet: (name: string) => {
        getCell: (row: number, col: number) => { value: unknown };
      };
    };
    expect(wb.creator).toBe('WM$G');
    expect(wb.getWorksheet('Instructions').getCell(1, 1).value).toBe(
      'WM$G — Excel import template (transactions + masters)',
    );
  });

  it('contains only Instructions + importable master sheets + Transactions', () => {
    const wb = buildTemplateWorkbook() as unknown as {
      worksheets: { name: string }[];
      getWorksheet: (name: string) => {
        getRow: (n: number) => { getCell: (i: number) => { value: unknown } };
      };
    };

    expect(wb.worksheets.map((s) => s.name)).toEqual([
      'Instructions',
      MASTER_SHEET_CATEGORIES,
      MASTER_SHEET_SUBCATEGORIES,
      MASTER_SHEET_PAYMENT_MODES,
      MASTER_SHEET_TAGS,
      MASTER_SHEET_PAYEES,
      MASTER_SHEET_CASHBACK_RATES,
      'Transactions',
    ]);

    expect(wb.getWorksheet(MASTER_SHEET_ACCOUNTS)).toBeUndefined();
    expect(wb.getWorksheet(MASTER_SHEET_ACCOUNT_TYPES)).toBeUndefined();
    expect(wb.getWorksheet(MASTER_SHEET_BILL_TRACKERS)).toBeUndefined();
    expect(wb.getWorksheet(MASTER_SHEET_RECURRING)).toBeUndefined();
    expect(wb.getWorksheet(MASTER_SHEET_BUDGETS)).toBeUndefined();
    expect([...MASTER_SHEET_NAMES]).not.toContain(MASTER_SHEET_ACCOUNTS);
    expect([...MASTER_SHEET_NAMES]).not.toContain(MASTER_SHEET_ACCOUNT_TYPES);
    expect([...MASTER_SHEET_NAMES]).not.toContain(MASTER_SHEET_BILL_TRACKERS);
    expect([...MASTER_SHEET_NAMES]).not.toContain(MASTER_SHEET_RECURRING);
    expect([...MASTER_SHEET_NAMES]).not.toContain(MASTER_SHEET_BUDGETS);
  });

  it('uses import-only headers on every data sheet', () => {
    const wb = buildTemplateWorkbook() as unknown as {
      getWorksheet: (name: string) => {
        getRow: (n: number) => { getCell: (i: number) => { value: unknown } };
      };
    };

    expect(headerRow(wb.getWorksheet(MASTER_SHEET_CATEGORIES))).toEqual([
      ...CATEGORIES_HEADERS,
    ]);
    expect(headerRow(wb.getWorksheet(MASTER_SHEET_SUBCATEGORIES))).toEqual([
      ...SUBCATEGORIES_HEADERS,
    ]);
    expect(headerRow(wb.getWorksheet(MASTER_SHEET_PAYMENT_MODES))).toEqual([
      ...NAMED_ICON_MASTER_HEADERS,
    ]);
    expect(headerRow(wb.getWorksheet(MASTER_SHEET_TAGS))).toEqual([
      ...TAGS_HEADERS,
    ]);
    expect(headerRow(wb.getWorksheet(MASTER_SHEET_PAYEES))).toEqual([
      ...PAYEES_TEMPLATE_HEADERS,
    ]);
    expect(headerRow(wb.getWorksheet(MASTER_SHEET_CASHBACK_RATES))).toEqual([
      ...CASHBACK_RATES_HEADERS,
    ]);

    const txHeaders = headerRow(wb.getWorksheet('Transactions'));
    expect(txHeaders).toEqual([...IMPORT_HEADERS]);
    for (const forbidden of FORBIDDEN_IMPORT_HEADERS) {
      expect(txHeaders).not.toContain(forbidden);
    }
  });

  it('Payees template has Aliases but no export-only Sort Order column', () => {
    const wb = buildTemplateWorkbook() as unknown as {
      getWorksheet: (name: string) => {
        getRow: (n: number) => { getCell: (i: number) => { value: unknown } };
      };
    };

    expect([...PAYEES_TEMPLATE_HEADERS]).toEqual(['Name', 'Icon', 'Aliases']);
    expect([...PAYEES_EXPORT_HEADERS]).toEqual([
      'Name',
      'Icon',
      'Aliases',
      'Sort Order',
    ]);
    const payees = headerRow(wb.getWorksheet(MASTER_SHEET_PAYEES));
    expect(payees).toEqual(['Name', 'Icon', 'Aliases']);
    expect(payees).not.toContain('Sort Order');

    for (const name of [
      MASTER_SHEET_CATEGORIES,
      MASTER_SHEET_SUBCATEGORIES,
      MASTER_SHEET_PAYMENT_MODES,
      MASTER_SHEET_TAGS,
      MASTER_SHEET_PAYEES,
      MASTER_SHEET_CASHBACK_RATES,
    ]) {
      expect(headerRow(wb.getWorksheet(name))).not.toContain('Sort Order');
    }
  });

  it('styles mandatory Transactions headers bold+italic; optional bold only', () => {
    const wb = buildTemplateWorkbook() as unknown as {
      getWorksheet: (name: string) => {
        getRow: (n: number) => {
          getCell: (i: number) => {
            value: unknown;
            font: { bold?: boolean; italic?: boolean };
          };
        };
      };
    };
    const row = wb.getWorksheet('Transactions').getRow(1);
    IMPORT_HEADERS.forEach((h, i) => {
      const font = row.getCell(i + 1).font;
      expect(font.bold).toBe(true);
      if (isMandatoryImportHeader(h)) {
        expect(font.italic).toBe(true);
      } else {
        expect(font.italic).toBeFalsy();
      }
    });
  });
});
