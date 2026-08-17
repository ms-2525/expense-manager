import { cellToMinorAmount, normalizeExcelAmountText } from '../cellValue';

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
