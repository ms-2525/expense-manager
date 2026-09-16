import {
  applyBinaryOp,
  evaluateCalculatorChain,
  parseEntryNumber,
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

  it('multiplies left-to-right', () => {
    expect(
      evaluateCalculatorChain([
        { kind: 'number', value: 3 },
        { kind: 'op', op: '×' },
        { kind: 'number', value: 4 },
        { kind: 'op', op: '+' },
        { kind: 'number', value: 2 },
      ]),
    ).toEqual({ ok: true, result: 14 });
  });

  it('empty chain, dangling op, and NaN are invalid', () => {
    expect(evaluateCalculatorChain([])).toEqual({
      ok: false,
      reason: 'empty',
    });
    expect(
      evaluateCalculatorChain([{ kind: 'op', op: '+' }]),
    ).toEqual({ ok: false, reason: 'invalid' });
    expect(
      evaluateCalculatorChain([
        { kind: 'number', value: 1 },
        { kind: 'op', op: '+' },
      ]),
    ).toEqual({ ok: false, reason: 'invalid' });
    expect(applyBinaryOp(Number.NaN, '+', 1)).toEqual({
      ok: false,
      reason: 'invalid',
    });
  });
});

describe('parseEntryNumber', () => {
  it.each([
    ['', null],
    ['  ', null],
    ['-', null],
    ['.', null],
    ['-.', null],
    ['12', 12],
    ['12.5', 12.5],
    ['1,250.50', 1250.5],
    ['  -3.25 ', -3.25],
  ])('parseEntryNumber(%j) → %s', (entry, expected) => {
    expect(parseEntryNumber(entry)).toBe(expected);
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

  it('rejects non-finite results', () => {
    expect(() => roundDisplayToMinor(Number.NaN, 'indian')).toThrow(
      /not a finite number/,
    );
    expect(() =>
      roundDisplayToMinor(Number.POSITIVE_INFINITY, 'indian'),
    ).toThrow(/not a finite number/);
  });
});
