import {
  formatAmountFieldDisplay,
  formatGroupedCount,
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

  it('formats no-separator mode with 2 decimals and no commas', () => {
    expect(formatMinorAmount(123456789, 'integer')).toBe('1234567.89');
    expect(formatMinorAmount(100, 'integer')).toBe('1.00');
    expect(formatMinorAmount(-1050, 'integer')).toBe('-10.50');
  });

  it('formats integer counts with Settings grouping and no decimals', () => {
    expect(formatGroupedCount(0, 'indian')).toBe('0');
    expect(formatGroupedCount(12, 'indian')).toBe('12');
    expect(formatGroupedCount(10589, 'indian')).toBe('10,589');
    expect(formatGroupedCount(100000, 'indian')).toBe('1,00,000');
    expect(formatGroupedCount(100000, 'western')).toBe('100,000');
    expect(formatGroupedCount(100000, 'integer')).toBe('100000');
    expect(formatGroupedCount(10589.9, 'western')).toBe('10,589');
  });

  it('blocks more than 2 decimal places while typing', () => {
    expect(sanitizeAmountTyping('10.555', 'indian')).toBe('10.55');
    expect(sanitizeAmountTyping('10.555', 'western')).toBe('10.55');
    expect(sanitizeAmountTyping('10.555', 'integer')).toBe('10.55');
    expect(processAmountInput('10.999', 'indian')).toBe('10.99');
  });

  it('no-separator mode keeps decimals and never inserts commas', () => {
    expect(sanitizeAmountTyping('10.5', 'integer')).toBe('10.5');
    expect(processAmountInput('1234567.89', 'integer')).toBe('1234567.89');
    expect(processAmountInput('1,234.56', 'integer')).toBe('1234.56');
  });

  it('parses grouped or plain input to minor units', () => {
    expect(parseAmountToMinor('12,34,567.89', 'indian')).toBe(123456789);
    expect(parseAmountToMinor('1,234,567.89', 'western')).toBe(123456789);
    expect(parseAmountToMinor('1234567.89', 'integer')).toBe(123456789);
    expect(parseAmountToMinor('1234.00', 'integer')).toBe(123400);
  });

  it('applies Indian commas while typing', () => {
    expect(processAmountInput('1234567.8', 'indian')).toBe('12,34,567.8');
  });

  it('applies western commas while typing', () => {
    expect(processAmountInput('1234567.8', 'western')).toBe('1,234,567.8');
  });

  it('formats closed AmountField display from plain or grouped value', () => {
    expect(formatAmountFieldDisplay('1234567.89', 'indian')).toEqual({
      text: '12,34,567.89',
      empty: false,
    });
    expect(formatAmountFieldDisplay('12,34,567.89', 'western')).toEqual({
      text: '1,234,567.89',
      empty: false,
    });
    expect(formatAmountFieldDisplay('1,234,567.89', 'integer')).toEqual({
      text: '1234567.89',
      empty: false,
    });
    expect(formatAmountFieldDisplay('', 'indian', 'Any')).toEqual({
      text: 'Any',
      empty: true,
    });
  });
});
