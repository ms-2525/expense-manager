/**
 * Pure amount calculator eval (PRD §9.2c / §28.6).
 * Left-to-right chain (phone-style). Keypad state lives in ui/calculator.
 */

import { type AmountDisplayFormat } from './amountFormat';
import { MoneyFormatError } from './minorUnits';

export type CalculatorOp = '+' | '-' | '×' | '÷';

export type CalculatorToken =
  | { kind: 'number'; value: number }
  | { kind: 'op'; op: CalculatorOp };

export type CalculatorEvalOk = { ok: true; result: number };
export type CalculatorEvalErr = {
  ok: false;
  reason: 'div_zero' | 'invalid' | 'empty';
};
export type CalculatorEvalResult = CalculatorEvalOk | CalculatorEvalErr;

/** Parse entry buffer to a finite number; empty → invalid. */
export function parseEntryNumber(entry: string): number | null {
  const t = entry.trim().replace(/,/g, '');
  if (!t || t === '-' || t === '.' || t === '-.') return null;
  const n = Number(t);
  if (!Number.isFinite(n)) return null;
  return n;
}

/**
 * Apply one binary op (left-to-right). Division by zero → div_zero.
 */
export function applyBinaryOp(
  left: number,
  op: CalculatorOp,
  right: number,
): CalculatorEvalResult {
  if (!Number.isFinite(left) || !Number.isFinite(right)) {
    return { ok: false, reason: 'invalid' };
  }
  let result: number;
  switch (op) {
    case '+':
      result = left + right;
      break;
    case '-':
      result = left - right;
      break;
    case '×':
      result = left * right;
      break;
    case '÷':
      if (right === 0) return { ok: false, reason: 'div_zero' };
      result = left / right;
      break;
    default:
      return { ok: false, reason: 'invalid' };
  }
  if (!Number.isFinite(result)) {
    return { ok: false, reason: 'invalid' };
  }
  return { ok: true, result };
}

/**
 * Evaluate a full token chain left-to-right (tests / non-interactive).
 * Example: 120 + 30 ÷ 2 → ((120+30)÷2) = 75
 */
export function evaluateCalculatorChain(
  tokens: readonly CalculatorToken[],
): CalculatorEvalResult {
  if (tokens.length === 0) return { ok: false, reason: 'empty' };
  if (tokens[0]?.kind !== 'number') return { ok: false, reason: 'invalid' };

  let acc = tokens[0].value;
  let i = 1;
  while (i < tokens.length) {
    const opTok = tokens[i];
    const numTok = tokens[i + 1];
    if (!opTok || opTok.kind !== 'op' || !numTok || numTok.kind !== 'number') {
      return { ok: false, reason: 'invalid' };
    }
    const step = applyBinaryOp(acc, opTok.op, numTok.value);
    if (!step.ok) return step;
    acc = step.result;
    i += 2;
  }
  return { ok: true, result: acc };
}

/**
 * Round calculator result half-up to display precision, then to minor units.
 */
export function roundDisplayToMinor(
  result: number,
  _amountDisplayFormat: AmountDisplayFormat,
): number {
  if (!Number.isFinite(result)) {
    throw new MoneyFormatError('Calculator result is not a finite number.');
  }

  const sign = result < 0 ? -1 : 1;
  const abs = Math.abs(result);
  const cents = Math.round(abs * 100 + Number.EPSILON);
  const minor = sign * cents;
  if (!Number.isSafeInteger(minor)) {
    throw new MoneyFormatError('Amount out of range.');
  }
  return minor;
}
