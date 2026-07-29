import {
  formatMinorAmount,
  parseAmountToMinor,
  processAmountInput,
  sanitizeAmountTyping,
} from '../amountFormat';

describe('amount grouping & decimals', () => {
  it('formats Indian lakhs style with 2 decimals', () => {
    expect(formatMinorAmount(123456789, 'indian')).toBe('12,34,567.89');
  });

  it('formats western thousands with 2 decimals', () => {
    expect(formatMinorAmount(123456789, 'western')).toBe('1,234,567.89');
  });

  it('formats integer mode with no decimals', () => {
    expect(formatMinorAmount(123456789, 'integer')).toBe('12,34,568');
    expect(formatMinorAmount(100, 'integer')).toBe('1');
  });

  it('blocks more than 2 decimal places while typing', () => {
    expect(sanitizeAmountTyping('10.555', 'indian')).toBe('10.55');
    expect(sanitizeAmountTyping('10.555', 'western')).toBe('10.55');
    expect(processAmountInput('10.999', 'indian')).toBe('10.99');
  });

  it('blocks decimals entirely in integer mode', () => {
    expect(sanitizeAmountTyping('10.5', 'integer')).toBe('10');
    expect(processAmountInput('1,234.56', 'integer')).toBe('1,234');
  });

  it('parses grouped input to minor units', () => {
    expect(parseAmountToMinor('12,34,567.89', 'indian')).toBe(123456789);
    expect(parseAmountToMinor('1,234,567.89', 'western')).toBe(123456789);
    expect(parseAmountToMinor('1,234', 'integer')).toBe(123400);
  });

  it('applies Indian commas while typing', () => {
    expect(processAmountInput('1234567.8', 'indian')).toBe('12,34,567.8');
  });

  it('applies western commas while typing', () => {
    expect(processAmountInput('1234567.8', 'western')).toBe('1,234,567.8');
  });
});
