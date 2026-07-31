import {
  calculatorBackspace,
  calculatorClear,
  calculatorDigit,
  calculatorEquals,
  calculatorOp,
  calculatorToggleSign,
  canCommitCalculator,
  createCalculatorState,
  formatEqualsEntry,
  liveCalculatorResult,
} from '../amountCalculatorState';

describe('keypad reducers', () => {
  it('chains ops left-to-right and equals', () => {
    let s = createCalculatorState();
    s = calculatorDigit(s, '1', true);
    s = calculatorDigit(s, '2', true);
    s = calculatorDigit(s, '0', true);
    s = calculatorOp(s, '+');
    s = calculatorDigit(s, '3', true);
    s = calculatorDigit(s, '0', true);
    s = calculatorOp(s, '÷');
    s = calculatorDigit(s, '2', true);
    s = calculatorEquals(s);
    const live = liveCalculatorResult(s);
    expect(live).toEqual({ ok: true, result: 75 });
    expect(canCommitCalculator(s)).toBe(true);
  });

  it('toggle sign and clear', () => {
    let s = createCalculatorState('50');
    s = calculatorToggleSign(s);
    expect(liveCalculatorResult(s)).toEqual({ ok: true, result: -50 });
    s = calculatorClear();
    expect(canCommitCalculator(s)).toBe(false);
  });

  it('div zero sets error and blocks commit', () => {
    let s = createCalculatorState('10');
    s = calculatorOp(s, '÷');
    s = calculatorDigit(s, '0', true);
    s = calculatorEquals(s);
    expect(s.error).toBe('div_zero');
    expect(canCommitCalculator(s)).toBe(false);
  });

  it('backspace after equals trims the result digit-by-digit (not full clear)', () => {
    let s = createCalculatorState();
    s = calculatorDigit(s, '1', true);
    s = calculatorDigit(s, '0', true);
    s = calculatorDigit(s, '0', true);
    s = calculatorOp(s, '+');
    s = calculatorDigit(s, '1', true);
    s = calculatorDigit(s, '0', true);
    s = calculatorDigit(s, '0', true);
    s = calculatorEquals(s);
    expect(s.entry).toBe('200.00');
    expect(liveCalculatorResult(s)).toEqual({ ok: true, result: 200 });

    s = calculatorBackspace(s);
    expect(s.entry).toBe('200.0');
    expect(liveCalculatorResult(s)).toEqual({ ok: true, result: 200 });

    s = calculatorBackspace(s);
    expect(s.entry).toBe('200.');
    s = calculatorBackspace(s);
    expect(s.entry).toBe('200');
    s = calculatorBackspace(s);
    expect(s.entry).toBe('20');
    expect(liveCalculatorResult(s)).toEqual({ ok: true, result: 20 });
  });

  it('backspace mid-expression only trims the current entry', () => {
    let s = createCalculatorState();
    s = calculatorDigit(s, '1', true);
    s = calculatorDigit(s, '0', true);
    s = calculatorDigit(s, '0', true);
    s = calculatorOp(s, '+');
    s = calculatorDigit(s, '2', true);
    s = calculatorDigit(s, '0', true);
    s = calculatorDigit(s, '0', true);
    s = calculatorBackspace(s);
    expect(s.entry).toBe('20');
    expect(s.acc).toBe(100);
    expect(s.pendingOp).toBe('+');
  });

  it('formatEqualsEntry always uses two decimals', () => {
    expect(formatEqualsEntry(200)).toBe('200.00');
    expect(formatEqualsEntry(-1.5)).toBe('-1.50');
  });
});
