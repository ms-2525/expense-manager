/**
 * Excel cell → domain primitives at the import boundary.
 */

import {
  displayToMinor,
  MoneyFormatError,
  parseOptionalPercentToBp,
} from '@/domain/money';

import { DISPLAY_ID_PATTERN } from './headers';

/** Unwrap ExcelJS formula / rich-text wrappers to a primitive. */
export function unwrapCellValue(value: unknown): unknown {
  if (value == null) return null;
  if (typeof value === 'object' && value !== null) {
    if ('result' in value) {
      return unwrapCellValue((value as { result: unknown }).result);
    }
    if ('text' in value && typeof (value as { text: unknown }).text === 'string') {
      return (value as { text: string }).text;
    }
    if ('richText' in value && Array.isArray((value as { richText: unknown }).richText)) {
      const parts = (value as { richText: { text?: string }[] }).richText;
      return parts.map((p) => p.text ?? '').join('');
    }
  }
  return value;
}

export function cellToOptionalString(value: unknown): string | null {
  const v = unwrapCellValue(value);
  if (v == null || v === '') return null;
  if (typeof v === 'string') {
    const t = v.trim();
    return t === '' ? null : t;
  }
  if (typeof v === 'number' && Number.isFinite(v)) {
    return String(v);
  }
  if (typeof v === 'boolean') {
    return v ? 'true' : 'false';
  }
  return String(v).trim() || null;
}

export function cellToRequiredString(value: unknown, column: string): string {
  const s = cellToOptionalString(value);
  if (!s) {
    throw new Error(`${column} is required.`);
  }
  return s;
}

/**
 * Strip grouping commas, currency symbols, and spaces so typed
 * `₹1,234.50` can use the existing minor-unit parser.
 * Does not touch numeric cells.
 */
export function normalizeExcelAmountText(raw: string): string {
  return raw
    .trim()
    .replace(/,/g, '')
    .replace(/\p{Sc}/gu, '')
    .replace(/\s+/g, '');
}

/**
 * Money cell → integer minor units (2 dp). Accepts number or decimal text.
 */
export function cellToMinorAmount(value: unknown, column: string): number {
  const v = unwrapCellValue(value);
  if (v == null || v === '') {
    return 0;
  }
  try {
    if (typeof v === 'number') {
      if (!Number.isFinite(v)) {
        throw new MoneyFormatError(`${column} must be a number.`);
      }
      // Reject >2 decimals instead of silently rounding float noise away.
      const rounded = Number(v.toFixed(2));
      const tolerance = Math.max(1e-9, Math.abs(v) * 1e-12);
      if (Math.abs(v - rounded) > tolerance) {
        throw new Error(`${column} must be a number with up to 2 decimals.`);
      }
      // Same 2-dp string path as typed amounts — do not `* 100` a binary float.
      return displayToMinor(v.toFixed(2));
    }
    if (typeof v === 'string') {
      const t = normalizeExcelAmountText(v);
      if (!t) return 0;
      return displayToMinor(t);
    }
  } catch (e) {
    if (e instanceof MoneyFormatError) {
      throw new Error(`${column}: ${e.message}`);
    }
    throw e;
  }
  throw new Error(`${column} must be a number with up to 2 decimals.`);
}

/**
 * Cashback % cell → basis points.
 * Blank → `null` (no rate). `0` / `0%` → `0` (explicit 0%).
 */
export function cellToCashbackBp(value: unknown): number | null {
  const v = unwrapCellValue(value);
  if (v == null || v === '') return null;
  if (typeof v === 'number' && Number.isFinite(v)) {
    // Excel percent format stores 5% as 0.05; drop binary-float noise
    // (0.029 * 100 = 2.9000000000000004) before string parsing.
    const percent = v > 0 && v < 1 ? Number((v * 100).toPrecision(12)) : v;
    return parseOptionalPercentToBp(String(percent));
  }
  if (typeof v === 'string') {
    return parseOptionalPercentToBp(v);
  }
  throw new Error('Cashback Percent must be a number (e.g. 5 or 5.5).');
}

/** Split Tags cell on semicolon or comma. */
export function parseTagNames(raw: string | null): string[] {
  if (!raw) return [];
  return raw
    .split(/[;,]/)
    .map((s) => s.trim())
    .filter(Boolean);
}

export type ParsedLinkedTransactionIds =
  | { ok: true; ids: string[] }
  | { ok: false; invalidToken: string };

/**
 * Split Linked Transaction Id on comma/semicolon (same as Tags).
 * Each non-empty piece must match T-######.
 */
export function parseLinkedTransactionDisplayIds(
  raw: string | null,
): ParsedLinkedTransactionIds {
  if (!raw) return { ok: true, ids: [] };
  const ids: string[] = [];
  for (const piece of raw.split(/[;,]/)) {
    const id = piece.trim();
    if (!id) continue;
    if (!DISPLAY_ID_PATTERN.test(id)) {
      return { ok: false, invalidToken: id };
    }
    ids.push(id);
  }
  return { ok: true, ids };
}
