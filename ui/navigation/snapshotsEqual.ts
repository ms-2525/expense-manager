/**
 * Stable deep equality for form/editor snapshots (dirty detection).
 * Object keys are sorted; array order is preserved.
 */

export function normalizeSnapshot(value: unknown): unknown {
  if (value === null || typeof value !== 'object') {
    return value;
  }
  if (Array.isArray(value)) {
    return value.map(normalizeSnapshot);
  }
  const obj = value as Record<string, unknown>;
  const out: Record<string, unknown> = {};
  for (const key of Object.keys(obj).sort()) {
    out[key] = normalizeSnapshot(obj[key]);
  }
  return out;
}

export function snapshotsEqual(a: unknown, b: unknown): boolean {
  return JSON.stringify(normalizeSnapshot(a)) === JSON.stringify(normalizeSnapshot(b));
}
