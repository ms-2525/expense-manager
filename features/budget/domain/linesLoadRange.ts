/**
 * Inclusive ISO span for the Budget tab’s Analysis-line load.
 * Union of every visible grain box plus stored card dates — do not clip
 * to today or future-dated txs in this week/month/FY are missing from Spent
 * while Home/Analysis still count them.
 */

export function budgetAnalysisLinesLoadRange(args: {
  boxes: readonly { startIso: string; endIso: string }[];
  budgetRows: readonly { startIso: string; endIso: string | null }[];
}): { startIso: string; endIso: string } {
  const first = args.boxes[0];
  if (!first) {
    throw new Error('Need at least one budget time box.');
  }
  let startIso = first.startIso;
  let endIso = first.endIso;
  for (const box of args.boxes) {
    if (box.startIso < startIso) startIso = box.startIso;
    if (box.endIso > endIso) endIso = box.endIso;
  }
  for (const row of args.budgetRows) {
    if (row.startIso < startIso) startIso = row.startIso;
    if (row.endIso != null && row.endIso > endIso) endIso = row.endIso;
  }
  return { startIso, endIso };
}
