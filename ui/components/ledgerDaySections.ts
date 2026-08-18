/**
 * Pure day-section builder for account ledger + Global Transactions list.
 */

import {
  formatIsoForDisplay,
  type DateDisplayFormat,
} from '@/domain/dates';
import {
  emptyLedgerPeriodTotals,
  type LedgerPeriodTotals,
} from '@/domain/money';

export type LedgerDaySectionLine = {
  id: string;
  transactionDate: string;
};

export type LedgerDaySection<T extends LedgerDaySectionLine> = {
  /** Stable SectionList key — ISO date keeps headers mounted when sections merge. */
  key: string;
  title: string;
  dateIso: string;
  totals: LedgerPeriodTotals;
  data: T[];
  /**
   * Optional outer group label (e.g. statement “Cycle charges” / “Paid”).
   * Rendered as center text above the day header on the first day of the group.
   */
  groupLabel?: string;
  /** Signed total for the group-title polarity pill. Set with `groupLabel`. */
  groupAmountMinor?: number;
};

export type LedgerDayLineGroup<T extends LedgerDaySectionLine> = {
  key: string;
  title: string;
  lines: T[];
  /** Signed group total shown next to the title in a polarity pill. */
  totalMinor?: number;
};

/**
 * Day sections for several named groups (order preserved).
 * First day section of each non-empty group gets `groupLabel` (+ amount).
 */
export function buildGroupedDaySections<T extends LedgerDaySectionLine>(
  groups: readonly LedgerDayLineGroup<T>[],
  dayTotals: Map<string, LedgerPeriodTotals>,
  dateDisplayFormat: DateDisplayFormat,
): LedgerDaySection<T>[] {
  const out: LedgerDaySection<T>[] = [];
  for (const g of groups) {
    if (g.lines.length === 0) continue;
    const days = buildDaySections(g.lines, dayTotals, dateDisplayFormat);
    for (let i = 0; i < days.length; i++) {
      const day = days[i]!;
      out.push({
        ...day,
        key: `${g.key}:${day.key}`,
        groupLabel: i === 0 ? g.title : undefined,
        groupAmountMinor: i === 0 ? g.totalMinor : undefined,
      });
    }
  }
  return out;
}

/**
 * Group newest-first lines into day sections (newest days first).
 * Day totals come from the provided map (caller chooses loaded-only vs full history).
 */
export function buildDaySections<T extends LedgerDaySectionLine>(
  linesNewestFirst: T[],
  dayTotals: Map<string, LedgerPeriodTotals>,
  dateDisplayFormat: DateDisplayFormat,
): LedgerDaySection<T>[] {
  const byDate = new Map<string, T[]>();
  for (const line of linesNewestFirst) {
    const list = byDate.get(line.transactionDate) ?? [];
    list.push(line);
    byDate.set(line.transactionDate, list);
  }
  const dates: string[] = [];
  for (const line of linesNewestFirst) {
    if (!dates.includes(line.transactionDate)) {
      dates.push(line.transactionDate);
    }
  }
  return dates.map((dateIso) => {
    const title = formatIsoForDisplay(dateIso, dateDisplayFormat, {
      withWeekday: true,
    });
    return {
      key: dateIso,
      title,
      dateIso,
      totals: dayTotals.get(dateIso) ?? emptyLedgerPeriodTotals(),
      data: byDate.get(dateIso) ?? [],
    };
  });
}
