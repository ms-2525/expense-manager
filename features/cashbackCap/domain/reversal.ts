/**
 * Auto reversal from cap rule; optional user override.
 */

export function autoReversalMinor(rawMinor: number, capMinor: number): number {
  if (!Number.isFinite(rawMinor) || !Number.isFinite(capMinor)) return 0;
  return Math.max(0, Math.trunc(rawMinor) - Math.trunc(capMinor));
}

export function effectiveReversalMinor(
  rawMinor: number,
  capMinor: number,
  reversalOverrideMinor: number | null | undefined,
): number {
  if (reversalOverrideMinor != null) {
    return Math.max(0, Math.trunc(reversalOverrideMinor));
  }
  return autoReversalMinor(rawMinor, capMinor);
}

export function netCashbackMinor(
  rawMinor: number,
  reversalMinor: number,
): number {
  return Math.trunc(rawMinor) - Math.max(0, Math.trunc(reversalMinor));
}

/**
 * How much of `periodNet` belongs to this filter window (FIFO).
 * Earlier dates in the cap period keep the cap first; later windows get
 * whatever is left. Not per-txn proportional allocation.
 */
export function fifoWindowNetMinor(
  rawBeforeMinor: number,
  rawWindowMinor: number,
  periodNetMinor: number,
): number {
  const before = Math.trunc(rawBeforeMinor);
  const windowRaw = Math.trunc(rawWindowMinor);
  const keep = Math.trunc(periodNetMinor);
  return Math.min(before + windowRaw, keep) - Math.min(before, keep);
}
