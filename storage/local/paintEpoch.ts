/**
 * Generation counter for in-memory paint write-back.
 *
 * Capture with {@link getPaintEpoch} at load start; pass into write helpers.
 * Invalidate / clear-all bump the epoch so a slow revalidate that started
 * before a money write cannot re-poison session paint.
 */

let paintEpoch = 0;

export function getPaintEpoch(): number {
  return paintEpoch;
}

export function bumpPaintEpoch(): void {
  paintEpoch += 1;
}

export function isPaintEpochCurrent(captured: number): boolean {
  return captured === paintEpoch;
}

/** Test helper — reset between suites. */
export function resetPaintEpochForTests(): void {
  paintEpoch = 0;
}
