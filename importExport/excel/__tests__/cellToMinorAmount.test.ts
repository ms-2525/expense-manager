import {
  cellToCashbackBp,
  cellToMinorAmount,
  cellToOptionalString,
  cellToRequiredString,
  normalizeExcelAmountText,
  parseLinkedTransactionDisplayIds,
  parseTagNames,
  unwrapCellValue,
} from '../cellValue';

describe('normalizeExcelAmountText', () => {
  it('strips currency symbols, commas, and spaces', () => {
    expect(normalizeExcelAmountText('₹1,234.50')).toBe('1234.50');
    expect(normalizeExcelAmountText('$10')).toBe('10');
    expect(normalizeExcelAmountText('₹ 1, 234.50')).toBe('1234.50');
  });
});

describe('cellToMinorAmount', () => {
  it('parses symbol + Indian grouping text', () => {
    expect(cellToMinorAmount('₹1,234.50', 'Expense Amount')).toBe(123450);
    expect(cellToMinorAmount('$10', 'Income Amount')).toBe(1000);
  });

  it('leaves numeric cells as 2-decimal minor units', () => {
    expect(cellToMinorAmount(10.5, 'Expense Amount')).toBe(1050);
    expect(cellToMinorAmount(10, 'Income Amount')).toBe(1000);
    expect(cellToMinorAmount(19.99, 'Expense Amount')).toBe(1999);
  });

  it('rejects numeric cells with more than 2 decimals', () => {
    expect(cellToMinorAmount(10.5, 'Expense Amount')).toBe(1050);
    expect(() => cellToMinorAmount(10.505, 'Expense Amount')).toThrow(
      /up to 2 decimals/i,
    );
    expect(() => cellToMinorAmount(1.005, 'Expense Amount')).toThrow(
      /up to 2 decimals/i,
    );
    expect(cellToMinorAmount(0.1 + 0.2, 'Expense Amount')).toBe(30);
  });

  it('treats empty text as 0', () => {
    expect(cellToMinorAmount('', 'Expense Amount')).toBe(0);
    expect(cellToMinorAmount(null, 'Expense Amount')).toBe(0);
    expect(cellToMinorAmount('   ', 'Expense Amount')).toBe(0);
  });

  it('still rejects accounting parentheses and extra decimals', () => {
    expect(() => cellToMinorAmount('(100.00)', 'Expense Amount')).toThrow(
      /Expense Amount/,
    );
    expect(() => cellToMinorAmount('10.505', 'Expense Amount')).toThrow(
      /Expense Amount/,
    );
  });
});

describe('cellToCashbackBp', () => {
  it('treats blank as no rate and 0 as explicit 0%', () => {
    expect(cellToCashbackBp('')).toBeNull();
    expect(cellToCashbackBp(null)).toBeNull();
    expect(cellToCashbackBp('   ')).toBeNull();
    expect(cellToCashbackBp(0)).toBe(0);
    expect(cellToCashbackBp('0')).toBe(0);
    expect(cellToCashbackBp('0%')).toBe(0);
    expect(cellToCashbackBp(5)).toBe(500);
    expect(cellToCashbackBp('5.5')).toBe(550);
    expect(cellToCashbackBp(0.05)).toBe(500);
    expect(cellToCashbackBp('5')).toBe(500);
  });

  it('parses percent-fraction numeric cells without binary float noise', () => {
    expect(cellToCashbackBp(0.05)).toBe(500);
    expect(cellToCashbackBp(0.029)).toBe(290);
    expect(cellToCashbackBp(0.145)).toBe(1450);
    expect(cellToCashbackBp(0.0055)).toBe(55);
    expect(() => cellToCashbackBp(0.00001)).toThrow(/Cashback %/);
  });

  it('keeps 1 as 1% (not Excel 100%) and treats 0.5 as 50%', () => {
    expect(cellToCashbackBp(1)).toBe(100);
    expect(cellToCashbackBp(0.5)).toBe(5000);
  });

  it('unwraps a formula result before parsing', () => {
    expect(cellToCashbackBp({ result: 5 })).toBe(500);
  });

  it('rejects a non-numeric leftover type', () => {
    expect(() => cellToCashbackBp(true)).toThrow(/Cashback Percent/);
  });
});

describe('unwrapCellValue / cellToOptionalString', () => {
  it('unwraps formula, rich text, and nested result', () => {
    expect(unwrapCellValue({ result: 12 })).toBe(12);
    expect(unwrapCellValue({ result: { result: 'HDFC' } })).toBe('HDFC');
    expect(unwrapCellValue({ text: 'Cash' })).toBe('Cash');
    expect(
      unwrapCellValue({ richText: [{ text: 'Swi' }, { text: 'ggy' }] }),
    ).toBe('Swiggy');
    expect(unwrapCellValue(null)).toBeNull();
  });

  it('stringifies numbers and booleans; trims empty to null', () => {
    expect(cellToOptionalString(42)).toBe('42');
    expect(cellToOptionalString(true)).toBe('true');
    expect(cellToOptionalString(false)).toBe('false');
    expect(cellToOptionalString('  ')).toBeNull();
    expect(cellToOptionalString('  HDFC  ')).toBe('HDFC');
  });

  it('required string throws on blank', () => {
    expect(cellToRequiredString('Payee', 'Payee')).toBe('Payee');
    expect(() => cellToRequiredString('', 'Payee')).toThrow(/Payee is required/);
    expect(() => cellToRequiredString(null, 'Payee')).toThrow(/Payee is required/);
  });
});

describe('parseTagNames', () => {
  it('splits on comma or semicolon and drops empties', () => {
    expect(parseTagNames(null)).toEqual([]);
    expect(parseTagNames('')).toEqual([]);
    expect(parseTagNames('Food, Travel ;  Bills,,')).toEqual([
      'Food',
      'Travel',
      'Bills',
    ]);
  });
});

describe('parseLinkedTransactionDisplayIds', () => {
  it('accepts T-###### tokens split like tags', () => {
    expect(parseLinkedTransactionDisplayIds(null)).toEqual({ ok: true, ids: [] });
    expect(parseLinkedTransactionDisplayIds('')).toEqual({ ok: true, ids: [] });
    expect(parseLinkedTransactionDisplayIds('T-000001, T-000002')).toEqual({
      ok: true,
      ids: ['T-000001', 'T-000002'],
    });
  });

  it('rejects a token that is not T-######', () => {
    expect(parseLinkedTransactionDisplayIds('T-1')).toEqual({
      ok: false,
      invalidToken: 'T-1',
    });
    expect(parseLinkedTransactionDisplayIds('T-000001; banana')).toEqual({
      ok: false,
      invalidToken: 'banana',
    });
  });
});

describe('cellToMinorAmount extras', () => {
  it('unwraps a formula numeric result', () => {
    expect(cellToMinorAmount({ result: 10.5 }, 'Expense Amount')).toBe(1050);
  });

  it('rejects Infinity and non-number leftovers', () => {
    expect(() => cellToMinorAmount(Number.POSITIVE_INFINITY, 'Expense Amount')).toThrow(
      /Expense Amount/,
    );
    expect(() => cellToMinorAmount(true, 'Expense Amount')).toThrow(
      /must be a number/,
    );
  });
});
