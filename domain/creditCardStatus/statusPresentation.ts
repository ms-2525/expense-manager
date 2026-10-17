/**
 * Status-only helpers for Cards (CF / Due / Paid / Pending maths unchanged).
 *
 * - Settled when pending &lt; ₹1 (strict; not ≤ ₹1).
 * - Fully-paid date: truncate due to whole rupees (100.44 → 100), then first
 *   date cumulative payments (after close) reach that trunc amount — including
 *   later payments that cleared an older cycle (late paid).
 * - No overdue pill when settled (pending &lt; ₹1 or trunc residual cleared).
 * - Not paid-late if, by due date, only &lt; ₹1 was left on trunc due.
 */

/** ₹1 in minor units — settlement band is strictly below this. */
export const ONE_RUPEE_MINOR = 100;

/** Truncate positive due to whole rupees (100.44 → 100.00). */
export function truncDueMinor(dueMinor: number): number {
  if (dueMinor <= 0) return 0;
  return Math.trunc(dueMinor / ONE_RUPEE_MINOR) * ONE_RUPEE_MINOR;
}

/** Settled for colour / pills: exact, credit, or paise-only residual. */
export function isSettledForStatus(pendingMinor: number): boolean {
  return pendingMinor < ONE_RUPEE_MINOR;
}

export type PaymentEvent = {
  date: string;
  amountMinor: number;
  id: string;
};

export type CycleStatusInput = {
  closeIso: string;
  dueIso: string;
  dueMinor: number;
  pendingMinor: number;
  lastPaymentDateIso: string | null;
};

export type CycleStatusOutput = {
  color: 'red' | 'green';
  fullyPaidDateIso: string | null;
  paidLate: boolean;
  lateByDays: number | null;
  daysPending: number | null;
  daysPendingKind: 'due_in' | 'overdue' | null;
};

function calendarDaysBetween(fromIso: string, toIso: string): number {
  const [fy, fm, fd] = fromIso.split('-').map(Number) as [
    number,
    number,
    number,
  ];
  const [ty, tm, td] = toIso.split('-').map(Number) as [
    number,
    number,
    number,
  ];
  const a = Date.UTC(fy, fm - 1, fd);
  const b = Date.UTC(ty, tm - 1, td);
  return Math.round((b - a) / 86_400_000);
}

/**
 * Status presentation for closed cycles.
 * @param cycles oldest → newest
 * @param payments all card payments (any date)
 */
export function applyClosedCycleStatusPresentation(
  cycles: readonly CycleStatusInput[],
  payments: readonly PaymentEvent[],
  todayIso: string,
): CycleStatusOutput[] {
  const sortedPays = [...payments].sort((a, b) => {
    if (a.date < b.date) return -1;
    if (a.date > b.date) return 1;
    return a.id.localeCompare(b.id);
  });

  type Work = {
    closeIso: string;
    dueIso: string;
    truncDue: number;
    /** Trunc-due left to clear (status only). */
    need: number;
    fullyPaidDateIso: string | null;
    pendingMinor: number;
  };

  const work: Work[] = cycles.map((c) => {
    const truncDue = truncDueMinor(c.dueMinor);
    // Dust / credit / exact: nothing left for status.
    if (isSettledForStatus(c.pendingMinor)) {
      return {
        closeIso: c.closeIso,
        dueIso: c.dueIso,
        truncDue,
        need: 0,
        fullyPaidDateIso: null as string | null,
        pendingMinor: c.pendingMinor,
      };
    }
    // Still owe ≥ ₹1: clear trunc due via payments after close (FIFO below).
    const need = truncDue > 0 ? truncDue : Math.max(0, c.pendingMinor);
    return {
      closeIso: c.closeIso,
      dueIso: c.dueIso,
      truncDue,
      need,
      fullyPaidDateIso: null as string | null,
      pendingMinor: c.pendingMinor,
    };
  });

  // Each payment once → oldest cycle still needing trunc clearance.
  for (const p of sortedPays) {
    let left = p.amountMinor;
    for (const w of work) {
      if (left <= 0) break;
      if (w.need <= 0) continue;
      if (p.date <= w.closeIso) continue;
      const take = Math.min(left, w.need);
      w.need -= take;
      left -= take;
      if (w.need === 0) {
        w.fullyPaidDateIso = p.date;
      }
    }
  }

  // Cycles already settled by pending dust / credit: date when trunc was met.
  for (let i = 0; i < work.length; i++) {
    const w = work[i]!;
    const c = cycles[i]!;
    if (w.fullyPaidDateIso != null) continue;
    if (!isSettledForStatus(c.pendingMinor)) continue;

    if (w.truncDue <= 0) {
      w.fullyPaidDateIso = c.closeIso;
      continue;
    }
    let cum = 0;
    for (const p of sortedPays) {
      if (p.date <= w.closeIso) continue;
      cum += p.amountMinor;
      if (cum >= w.truncDue) {
        w.fullyPaidDateIso = p.date;
        break;
      }
    }
    w.fullyPaidDateIso =
      w.fullyPaidDateIso ?? c.lastPaymentDateIso ?? c.closeIso;
  }

  return work.map((w, i) => {
    const c = cycles[i]!;
    const settled =
      w.need === 0 || isSettledForStatus(c.pendingMinor);
    const color: 'red' | 'green' = settled ? 'green' : 'red';

    // By due date: only &lt; ₹1 left on trunc → not late.
    let cumByDue = 0;
    for (const p of sortedPays) {
      if (p.date <= w.closeIso) continue;
      if (p.date > w.dueIso) break;
      cumByDue += p.amountMinor;
    }
    const leftByDue = Math.max(0, w.truncDue - cumByDue);
    const settledByDue =
      w.truncDue <= 0 || isSettledForStatus(leftByDue);

    let paidLate = false;
    let lateByDays: number | null = null;
    if (
      settled &&
      w.fullyPaidDateIso != null &&
      w.fullyPaidDateIso > w.dueIso &&
      !settledByDue
    ) {
      paidLate = true;
      lateByDays = calendarDaysBetween(w.dueIso, w.fullyPaidDateIso);
    }

    let daysPending: number | null = null;
    let daysPendingKind: 'due_in' | 'overdue' | null = null;
    if (!settled) {
      // due − today
      const delta = calendarDaysBetween(todayIso, w.dueIso);
      if (delta < 0) {
        daysPending = -delta;
        daysPendingKind = 'overdue';
      } else {
        daysPending = delta;
        daysPendingKind = 'due_in';
      }
    }

    return {
      color,
      fullyPaidDateIso: settled ? w.fullyPaidDateIso : null,
      paidLate,
      lateByDays,
      daysPending,
      daysPendingKind,
    };
  });
}
