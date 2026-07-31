import {
  applyBinaryOp,
  calculatorBackspace,
  calculatorClear,
  calculatorDigit,
  calculatorEquals,
  calculatorOp,
  calculatorToggleSign,
  canCommitCalculator,
  createCalculatorState,
  evaluateCalculatorChain,
  formatEqualsEntry,
  liveCalculatorResult,
  roundDisplayToMinor,
  type CalculatorToken,
} from '../amountCalculator';

describe('evaluateCalculatorChain (left-to-right)', () => {
  it('evaluates 120 + 30 ÷ 2 as ((120+30)÷2) = 75', () => {
    const tokens: CalculatorToken[] = [
      { kind: 'number', value: 120 },
      { kind: 'op', op: '+' },
      { kind: 'number', value: 30 },
      { kind: 'op', op: '÷' },
      { kind: 'number', value: 2 },
    ];
    expect(evaluateCalculatorChain(tokens)).toEqual({ ok: true, result: 75 });
  });

  it('blocks division by zero', () => {
    expect(applyBinaryOp(10, '÷', 0)).toEqual({
      ok: false,
      reason: 'div_zero',
    });
    expect(
      evaluateCalculatorChain([
        { kind: 'number', value: 10 },
        { kind: 'op', op: '÷' },
        { kind: 'number', value: 0 },
      ]),
    ).toEqual({ ok: false, reason: 'div_zero' });
  });

  it('supports negative results', () => {
    expect(
      evaluateCalculatorChain([
        { kind: 'number', value: 5 },
        { kind: 'op', op: '-' },
        { kind: 'number', value: 12 },
      ]),
    ).toEqual({ ok: true, result: -7 });
  });
});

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

describe('roundDisplayToMinor', () => {
  it('rounds half-up to 2 dp for indian/western', () => {
    expect(roundDisplayToMinor(10.005, 'indian')).toBe(1001);
    expect(roundDisplayToMinor(10.004, 'western')).toBe(1000);
    expect(roundDisplayToMinor(-1.235, 'indian')).toBe(-124);
  });

  it('no-separator mode still rounds to two decimals (not whole units)', () => {
    expect(roundDisplayToMinor(12.4, 'integer')).toBe(1240);
    expect(roundDisplayToMinor(12.5, 'integer')).toBe(1250);
    expect(roundDisplayToMinor(-3.2, 'integer')).toBe(-320);
  });


  it('allows negative commit values', () => {
    expect(roundDisplayToMinor(-50.25, 'indian')).toBe(-5025);
  });
});
