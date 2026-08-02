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
};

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
