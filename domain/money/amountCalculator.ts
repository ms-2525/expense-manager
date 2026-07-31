/**
 * Pure amount calculator eval (PRD §9.2c / §28.6).
 * Left-to-right chain (phone-style). UI is a keypad shell only.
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

/**
 * Ephemeral calculator state for the keypad.
 * Expression is a chain of numbers with pending ops (left-to-right).
 */
export type CalculatorState = {
  /** Digits currently being typed (display buffer, may be empty after op). */
  entry: string;
  /** Accumulated left-to-right result so far (null before first number commit). */
  acc: number | null;
  /** Pending operator waiting for the next number. */
  pendingOp: CalculatorOp | null;
  /** True when entry is a fresh result (next digit replaces). */
  justEvaluated: boolean;
  /** Last error (e.g. div by zero) — tick disabled while set. */
  error: CalculatorEvalErr['reason'] | null;
};

export function createCalculatorState(seedDisplay?: string): CalculatorState {
  const entry = seedDisplay?.trim() ? seedDisplay.trim() : '';
  return {
    entry,
    acc: null,
    pendingOp: null,
    justEvaluated: false,
    error: null,
  };
}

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

/** Current live result for the keypad (acc + pending entry). */
export function liveCalculatorResult(state: CalculatorState): CalculatorEvalResult {
  if (state.error) {
    return { ok: false, reason: state.error };
  }

  const entryNum = parseEntryNumber(state.entry);

  if (state.acc == null) {
    if (entryNum == null) return { ok: false, reason: 'empty' };
    return { ok: true, result: entryNum };
  }

  if (state.pendingOp == null) {
    // No pending op: prefer the entry buffer (post-equals backspace / plain edit).
    if (entryNum != null) {
      return { ok: true, result: entryNum };
    }
    return { ok: true, result: state.acc };
  }

  // Pending op: if no right-hand entry yet, show left (acc).
  if (entryNum == null || state.entry === '' || state.justEvaluated) {
    return { ok: true, result: state.acc };
  }

  return applyBinaryOp(state.acc, state.pendingOp, entryNum);
}

/** Whether green tick may commit. */
export function canCommitCalculator(state: CalculatorState): boolean {
  const live = liveCalculatorResult(state);
  return live.ok && Number.isFinite(live.result);
}

/**
 * Round calculator result half-up to display precision, then to minor units.
 * All display formats: half-up to 2 decimals, then minor units.
 * (`integer` preset = no comma grouping only; still two decimals.)
 */
export function roundDisplayToMinor(
  result: number,
  _amountDisplayFormat: AmountDisplayFormat,
): number {
  if (!Number.isFinite(result)) {
    throw new MoneyFormatError('Calculator result is not a finite number.');
  }

  // Half-up to 2 decimal places, then minor units.
  const sign = result < 0 ? -1 : 1;
  const abs = Math.abs(result);
  const cents = Math.round(abs * 100 + Number.EPSILON);
  const minor = sign * cents;
  if (!Number.isSafeInteger(minor)) {
    throw new MoneyFormatError('Amount out of range.');
  }
  return minor;
}

// ─── Keypad reducers (pure) ─────────────────────────────────────────

export function calculatorClear(): CalculatorState {
  return createCalculatorState('');
}

export function calculatorDigit(
  state: CalculatorState,
  digit: string,
  allowDecimal: boolean,
): CalculatorState {
  if (!/^\d$/.test(digit)) return state;

  let entry = state.entry;
  if (state.justEvaluated || state.error) {
    entry = '';
  }

  // After an operator, start a fresh entry.
  if (state.pendingOp != null && state.justEvaluated) {
    entry = '';
  }

  if (entry === '0') {
    entry = digit;
  } else if (entry === '-0') {
    entry = `-${digit}`;
  } else {
    // Cap fraction digits at 2 when decimals allowed (entry buffer).
    if (allowDecimal && entry.includes('.')) {
      const frac = entry.split('.')[1] ?? '';
      if (frac.length >= 2) return state;
    }
    entry = `${entry}${digit}`;
  }

  return {
    ...state,
    entry,
    justEvaluated: false,
    error: null,
  };
}

export function calculatorDecimal(
  state: CalculatorState,
  allowDecimal: boolean,
): CalculatorState {
  if (!allowDecimal) return state;

  let entry = state.entry;
  if (state.justEvaluated || state.error) {
    entry = '0';
  }
  if (entry === '' || entry === '-') {
    entry = entry === '-' ? '-0.' : '0.';
  } else if (entry.includes('.')) {
    return state;
  } else {
    entry = `${entry}.`;
  }

  return {
    ...state,
    entry,
    justEvaluated: false,
    error: null,
  };
}

/**
 * Delete one character from the active entry.
 *
 * - Mid-expression (`100 + 200`): trims the right-hand entry only.
 * - After `=` / plain result (no pending op): trims the result digit-by-digit.
 * - Empty / bare sign → full clear.
 */
export function calculatorBackspace(state: CalculatorState): CalculatorState {
  const entry = state.entry.slice(0, -1);

  // Standalone number (after equals or plain entry): edit digit-by-digit.
  if (state.pendingOp == null) {
    if (!entry || entry === '-' || entry === '.' || entry === '-.') {
      return calculatorClear();
    }
    const n = parseEntryNumber(entry);
    return {
      entry,
      acc: n,
      pendingOp: null,
      justEvaluated: false,
      error: null,
    };
  }

  // Mid-expression: only trim the current right-hand entry.
  return {
    ...state,
    entry,
    justEvaluated: false,
    error: null,
  };
}

export function calculatorToggleSign(state: CalculatorState): CalculatorState {
  let entry = state.entry;
  if (state.justEvaluated && state.acc != null && state.pendingOp == null) {
    const flipped = -state.acc;
    entry = formatCalcNumber(flipped);
    return {
      ...state,
      entry,
      acc: flipped,
      justEvaluated: true,
      error: null,
    };
  }

  if (!entry || entry === '0' || entry === '0.') {
    entry = entry?.startsWith('-') ? entry.slice(1) : `-${entry || '0'}`;
  } else if (entry.startsWith('-')) {
    entry = entry.slice(1);
  } else {
    entry = `-${entry}`;
  }

  return {
    ...state,
    entry,
    justEvaluated: false,
    error: null,
  };
}

export function calculatorOp(
  state: CalculatorState,
  op: CalculatorOp,
): CalculatorState {
  const entryNum = parseEntryNumber(state.entry);

  // First number: park as acc and set pending op.
  if (state.acc == null) {
    if (entryNum == null) return state;
    return {
      entry: formatCalcNumber(entryNum),
      acc: entryNum,
      pendingOp: op,
      justEvaluated: true,
      error: null,
    };
  }

  // Replace pending op when no new entry yet.
  if (state.pendingOp != null && (state.justEvaluated || entryNum == null)) {
    return {
      ...state,
      pendingOp: op,
      justEvaluated: true,
      error: null,
    };
  }

  // Chain: apply pending op with current entry, then set new op.
  if (state.pendingOp != null && entryNum != null) {
    const step = applyBinaryOp(state.acc, state.pendingOp, entryNum);
    if (!step.ok) {
      return {
        ...state,
        error: step.reason,
        justEvaluated: true,
      };
    }
    return {
      entry: formatCalcNumber(step.result),
      acc: step.result,
      pendingOp: op,
      justEvaluated: true,
      error: null,
    };
  }

  // Acc exists, no pending: set op on current acc/entry.
  const base = entryNum ?? state.acc;
  return {
    entry: formatCalcNumber(base),
    acc: base,
    pendingOp: op,
    justEvaluated: true,
    error: null,
  };
}

export function calculatorEquals(state: CalculatorState): CalculatorState {
  if (state.pendingOp == null || state.acc == null) {
    const n = parseEntryNumber(state.entry);
    if (n == null) return state;
    return {
      entry: formatEqualsEntry(n),
      acc: n,
      pendingOp: null,
      justEvaluated: true,
      error: null,
    };
  }

  const entryNum = parseEntryNumber(state.entry);
  if (entryNum == null) {
    return {
      ...state,
      pendingOp: null,
      justEvaluated: true,
    };
  }

  const step = applyBinaryOp(state.acc, state.pendingOp, entryNum);
  if (!step.ok) {
    return {
      ...state,
      error: step.reason,
      justEvaluated: true,
    };
  }

  return {
    entry: formatEqualsEntry(step.result),
    acc: step.result,
    pendingOp: null,
    justEvaluated: true,
    error: null,
  };
}

/** Compact display for intermediate results (not profile-grouped). */
export function formatCalcNumber(n: number): string {
  if (!Number.isFinite(n)) return '0';
  // Trim floating noise; keep up to ~10 significant fraction digits for chain.
  const s = String(Number(n.toPrecision(12)));
  return s;
}

/**
 * Entry buffer after `=` — fixed 2 dp so backspace edits cents first
 * (200.00 → 200.0 → 200. → 200 → …).
 */
export function formatEqualsEntry(n: number): string {
  if (!Number.isFinite(n)) return '0.00';
  const sign = n < 0 ? -1 : 1;
  const cents = Math.round(Math.abs(n) * 100 + Number.EPSILON);
  const whole = Math.floor(cents / 100);
  const frac = String(cents % 100).padStart(2, '0');
  return `${sign < 0 ? '-' : ''}${whole}.${frac}`;
}
