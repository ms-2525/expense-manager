import { APP_PIN_LENGTH, isFourDigitPin } from '@/domain/pin';

describe('isFourDigitPin', () => {
  it('accepts exactly four digits', () => {
    expect(isFourDigitPin('0000')).toBe(true);
    expect(isFourDigitPin('1234')).toBe(true);
    expect(isFourDigitPin('9999')).toBe(true);
  });

  it('rejects wrong length or non-digits', () => {
    expect(isFourDigitPin('')).toBe(false);
    expect(isFourDigitPin('123')).toBe(false);
    expect(isFourDigitPin('12345')).toBe(false);
    expect(isFourDigitPin('12a4')).toBe(false);
    expect(isFourDigitPin(' 1234')).toBe(false);
  });

  it('exports length constant', () => {
    expect(APP_PIN_LENGTH).toBe(4);
  });
});
