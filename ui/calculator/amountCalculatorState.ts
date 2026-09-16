/**
 * Calculator keypad state machine — UI interaction only.
 * Safe math (evaluate chain, parse entry, round to minor) stays in domain.
 */

import {
  applyBinaryOp,
  parseEntryNumber,
  type CalculatorEvalErr,
  type CalculatorEvalResult,
  type CalculatorOp,
} from '@/domain/money/amountCalculator';
import { roundHalfAwayFromZero } from '@/domain/money';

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
    if (entryNum != null) {
      return { ok: true, result: entryNum };
    }
    return { ok: true, result: state.acc };
  }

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

  if (state.pendingOp != null && state.justEvaluated) {
    entry = '';
  }

  if (entry === '0') {
    entry = digit;
  } else if (entry === '-0') {
    entry = `-${digit}`;
  } else {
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

export function calculatorBackspace(state: CalculatorState): CalculatorState {
  const entry = state.entry.slice(0, -1);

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

  if (state.pendingOp != null && (state.justEvaluated || entryNum == null)) {
    return {
      ...state,
      pendingOp: op,
      justEvaluated: true,
      error: null,
    };
  }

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

export function formatCalcNumber(n: number): string {
  if (!Number.isFinite(n)) return '0';
  const s = String(Number(n.toPrecision(12)));
  return s;
}

export function formatEqualsEntry(n: number): string {
  if (!Number.isFinite(n)) return '0.00';
  const cents = roundHalfAwayFromZero(n * 100);
  const sign = cents < 0 ? '-' : '';
  const abs = Math.abs(cents);
  const whole = Math.floor(abs / 100);
  const frac = String(abs % 100).padStart(2, '0');
  return `${sign}${whole}.${frac}`;
}
