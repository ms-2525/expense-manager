import {
  applyClosedCycleStatusPresentation,
  isSettledForStatus,
  truncDueMinor,
  ONE_RUPEE_MINOR,
} from '../statusPresentation';

describe('truncDueMinor / isSettledForStatus', () => {
  it('truncates to whole rupees', () => {
    expect(truncDueMinor(100_44)).toBe(100_00);
    expect(truncDueMinor(100_98)).toBe(100_00);
    expect(truncDueMinor(100_00)).toBe(100_00);
    expect(truncDueMinor(0)).toBe(0);
    expect(truncDueMinor(-50)).toBe(0);
  });

  it('settled only when pending < ₹1 (not ≤)', () => {
    expect(isSettledForStatus(0)).toBe(true);
    expect(isSettledForStatus(-1_545_75)).toBe(true);
    expect(isSettledForStatus(99)).toBe(true);
    expect(isSettledForStatus(ONE_RUPEE_MINOR - 1)).toBe(true);
    expect(isSettledForStatus(ONE_RUPEE_MINOR)).toBe(false);
    expect(isSettledForStatus(100_00)).toBe(false);
  });
});

describe('applyClosedCycleStatusPresentation', () => {
  it('marks fully paid on date when trunc due is cleared (not last payment label case)', () => {
    // Due 100.44 → trunc 100; pay 100 on Nov 10 after due Nov 1
    const out = applyClosedCycleStatusPresentation(
      [
        {
          closeIso: '2025-10-13',
          dueIso: '2025-11-01',
          dueMinor: 100_44,
          pendingMinor: 44, // paid trunc, paise left
          lastPaymentDateIso: '2025-11-10',
        },
      ],
      [{ date: '2025-11-10', amountMinor: 100_00, id: 'p1' }],
      '2025-11-20',
    );
    expect(out[0]!.color).toBe('green');
    expect(out[0]!.fullyPaidDateIso).toBe('2025-11-10');
    expect(out[0]!.daysPending).toBeNull(); // no overdue pill when settled
  });

  it('not paid-late if only < ₹1 left by due date', () => {
    const out = applyClosedCycleStatusPresentation(
      [
        {
          closeIso: '2025-10-13',
          dueIso: '2025-11-01',
          dueMinor: 100_44,
          pendingMinor: 44,
          lastPaymentDateIso: '2025-10-20',
        },
      ],
      [{ date: '2025-10-20', amountMinor: 100_00, id: 'p1' }],
      '2025-11-20',
    );
    expect(out[0]!.color).toBe('green');
    expect(out[0]!.paidLate).toBe(false);
  });

  it('late paid when trunc cleared after due; later cycle payment clears prior', () => {
    // Cycle A: due 100, pending 100 (unpaid in window)
    // Payment on Nov 10 after due Nov 1
    const out = applyClosedCycleStatusPresentation(
      [
        {
          closeIso: '2025-10-13',
          dueIso: '2025-11-01',
          dueMinor: 100_00,
          pendingMinor: 100_00,
          lastPaymentDateIso: null,
        },
      ],
      [{ date: '2025-11-10', amountMinor: 100_00, id: 'p1' }],
      '2025-12-01',
    );
    expect(out[0]!.color).toBe('green');
    expect(out[0]!.fullyPaidDateIso).toBe('2025-11-10');
    expect(out[0]!.paidLate).toBe(true);
    expect(out[0]!.lateByDays).toBe(9);
    expect(out[0]!.daysPending).toBeNull();
  });

  it('older cycle late-paid when next cycle payment clears FIFO', () => {
    const out = applyClosedCycleStatusPresentation(
      [
        {
          closeIso: '2025-10-13',
          dueIso: '2025-11-01',
          dueMinor: 100_00,
          pendingMinor: 100_00,
          lastPaymentDateIso: null,
        },
        {
          closeIso: '2025-11-13',
          dueIso: '2025-12-03',
          dueMinor: 100_00, // CF 100 rolled; no new charges for simplicity
          pendingMinor: 0,
          lastPaymentDateIso: '2025-11-20',
        },
      ],
      // Payment after second close would be B's window; after A close:
      [{ date: '2025-11-20', amountMinor: 100_00, id: 'p1' }],
      '2025-12-10',
    );
    // FIFO: first clears A
    expect(out[0]!.color).toBe('green');
    expect(out[0]!.fullyPaidDateIso).toBe('2025-11-20');
    expect(out[0]!.paidLate).toBe(true);
    expect(out[1]!.color).toBe('green');
  });

  it('still red with overdue days when trunc unpaid', () => {
    const out = applyClosedCycleStatusPresentation(
      [
        {
          closeIso: '2025-10-13',
          dueIso: '2025-11-01',
          dueMinor: 100_00,
          pendingMinor: 100_00,
          lastPaymentDateIso: null,
        },
      ],
      [],
      '2025-11-20',
    );
    expect(out[0]!.color).toBe('red');
    expect(out[0]!.daysPendingKind).toBe('overdue');
    expect(out[0]!.fullyPaidDateIso).toBeNull();
  });
});
