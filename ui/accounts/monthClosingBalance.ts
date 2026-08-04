/**
 * Resolve a calendar-month closing balance from months-hub summaries.
 * Same figure the months list shows per row — not the account’s live balance.
 */

export type MonthClosingSummary = {
  yearMonth: string;
  closingBalanceMinor: number;
};

export function closingBalanceMinorForMonth(
  monthSummaries: ReadonlyArray<MonthClosingSummary>,
  yearMonth: string,
): number | null {
  for (const m of monthSummaries) {
    if (m.yearMonth === yearMonth) return m.closingBalanceMinor;
  }
  return null;
}
