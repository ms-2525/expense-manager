import {
  MASTER_SHEET_PAYEES,
  PAYEES_EXPORT_HEADERS,
} from '../masterHeaders';
import { appendMasterSheets, emptyMasterExportPayload } from '../exportMasters';
import {
  validateMastersImport,
  type MastersImportContext,
  type RawMasterSheet,
} from '../validateMastersImport';
import type { MasterScope, MasterType } from '@/domain/masters';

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

// eslint-disable-next-line @typescript-eslint/no-require-imports
const ExcelJS = require('exceljs') as typeof import('exceljs');

const scopesGlobal = (): Record<MasterType, MasterScope> => ({
  category: 'global',
  subcategory: 'global',
  payment_mode: 'global',
  tag: 'global',
  payee: 'global',
  cashback_rate: 'global',
});

function baseCtx(over: Partial<MastersImportContext> = {}): MastersImportContext {
  return {
    scopes: scopesGlobal(),
    categoryKeys: new Set(),
    subcategoryKeys: new Set(),
    paymentModeKeys: new Set(),
    tagKeys: new Set(),
    payeeKeys: new Set(),
    payeePhraseKeys: new Set(),
    cashbackKeys: new Set(),
    fileName: 'test.xlsx',
    ...over,
  };
}

describe('Payees Aliases column (Excel masters)', () => {
  it('Payees export headers end with Aliases and Sort Order', () => {
    expect([...PAYEES_EXPORT_HEADERS]).toEqual([
      'Name',
      'Icon',
      'Aliases',
      'Sort Order',
    ]);
  });

  it('export writes comma-separated aliases; blank when none', () => {
    const workbook = new ExcelJS.Workbook();
    appendMasterSheets(
      workbook,
      emptyMasterExportPayload({
        payees: [
          {
            name: 'Amazon',
            icon: null,
            aliases: 'APL, AMAZON PAY',
            sortOrder: 0,
          },
          { name: 'Cafe', icon: '☕', sortOrder: 1 },
        ],
      }),
    );
    const sheet = workbook.getWorksheet(MASTER_SHEET_PAYEES) as unknown as {
      rows: unknown[][];
    };
    expect(sheet.rows[0]).toEqual([...PAYEES_EXPORT_HEADERS]);
    expect(sheet.rows[1]).toEqual(['Amazon', '', 'APL, AMAZON PAY', 0]);
    expect(sheet.rows[2]).toEqual(['Cafe', '☕', '', 1]);
  });

  it('import reads Aliases on new payees', () => {
    const sheets: RawMasterSheet[] = [
      {
        sheetName: MASTER_SHEET_PAYEES,
        headers: [...PAYEES_EXPORT_HEADERS],
        rows: [['Amazon', '', 'APL, AMAZON PAY', 0]],
      },
    ];
    const result = validateMastersImport(sheets, baseCtx());
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.toCreate).toEqual([
      {
        kind: 'payee',
        name: 'Amazon',
        icon: null,
        aliases: ['APL', 'AMAZON PAY'],
      },
    ]);
  });

  it('import fails the file for an invalid alias', () => {
    const sheets: RawMasterSheet[] = [
      {
        sheetName: MASTER_SHEET_PAYEES,
        headers: [...PAYEES_EXPORT_HEADERS],
        rows: [['Amazon', '', 'ab', 0]],
      },
    ];
    const result = validateMastersImport(sheets, baseCtx());
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.errors[0]!.column).toBe('Aliases');
    }
  });
});
