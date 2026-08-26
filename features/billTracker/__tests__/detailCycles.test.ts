import {
  buildTrackerDetailCycles,
  fullyPaidTickHint,
  trackerFullyPaidDateIso,
  trackerPaymentsCoveredOnIso,
} from '../domain/detailCycles';
import type { BillTrackerCycle, BillTrackerPayment } from '../domain/types';

function pay(
  id: string,
  amountMinor: number,
  paidOnIso: string,
): BillTrackerPayment {
  return { id, cycleId: 'c1', amountMinor, paidOnIso };
}

function cycle(
  patch: Partial<BillTrackerCycle> &
    Pick<BillTrackerCycle, 'statementAmountMinor' | 'paidTicked' | 'payments'>,
): BillTrackerCycle {
  return {
    id: 'c1',
    trackerId: 't1',
    closeIso: '2026-07-15',
    periodStartIso: '2026-06-16',
    periodEndIso: '2026-07-15',
    dueIso: '2026-08-04',
    paidTickedOnIso: null,
    ...patch,
  };
}

describe('trackerPaymentsCoveredOnIso', () => {
  it('is the first day running payments cover the statement', () => {
    expect(
      trackerPaymentsCoveredOnIso({
        statementAmountMinor: 10_000_00,
        payments: [
          pay('a', 4_000_00, '2026-07-20'),
          pay('b', 6_000_00, '2026-07-28'),
        ],
      }),
    ).toBe('2026-07-28');
  });

  it('uses the earlier payment when one already covers', () => {
    expect(
      trackerPaymentsCoveredOnIso({
        statementAmountMinor: 10_000_00,
        payments: [pay('a', 10_000_00, '2026-07-18')],
      }),
    ).toBe('2026-07-18');
  });
});

describe('trackerFullyPaidDateIso', () => {
  it('uses the covering payment date even when the tick is off', () => {
    const row = cycle({
      statementAmountMinor: 10_000_00,
      paidTicked: false,
      paidTickedOnIso: '2026-08-10',
      payments: [pay('a', 10_000_00, '2026-07-28')],
    });
    expect(trackerFullyPaidDateIso(row)).toBe('2026-07-28');
  });

  it('uses the tick date when maths do not cover', () => {
    const row = cycle({
      statementAmountMinor: 10_000_00,
      paidTicked: true,
      paidTickedOnIso: '2026-08-01',
      payments: [pay('a', 2_000_00, '2026-07-20')],
    });
    expect(trackerFullyPaidDateIso(row)).toBe('2026-08-01');
  });

  it('prefers the maths date over the tick date when both apply', () => {
    const row = cycle({
      statementAmountMinor: 10_000_00,
      paidTicked: true,
      paidTickedOnIso: '2026-08-10',
      payments: [pay('a', 10_000_00, '2026-07-22')],
    });
    expect(trackerFullyPaidDateIso(row)).toBe('2026-07-22');
  });

  it('is null when unpaid', () => {
    const row = cycle({
      statementAmountMinor: 10_000_00,
      paidTicked: false,
      payments: [pay('a', 2_000_00, '2026-07-20')],
    });
    expect(trackerFullyPaidDateIso(row)).toBeNull();
  });
});

describe('buildTrackerDetailCycles', () => {
  const current = {
    startIso: '2026-07-16',
    closeIso: '2026-08-15',
    dueIso: '2026-09-04',
  };

  it('puts the open cycle first, then closed; maths-off tick stays Paid', () => {
    const closed = cycle({
      statementAmountMinor: 5_000_00,
      paidTicked: false,
      payments: [pay('a', 5_000_00, '2026-08-10')],
    });
    const paint = buildTrackerDetailCycles(current, [closed], '2026-08-26');
    expect(paint[0]?.snapshot.isOpen).toBe(true);
    expect(paint[0]?.snapshot.color).toBe('blue');
    expect(paint[0]?.closeIso).toBeNull();
    expect(paint[1]?.snapshot.color).toBe('green');
    expect(paint[1]?.snapshot.fullyPaidDateIso).toBe('2026-08-10');
    expect(paint[1]?.snapshot.paidLate).toBe(true);
    expect(paint[1]?.unspecifiedDue).toBe(false);
    expect(paint[1]?.closeIso).toBe('2026-07-15');
    expect(paint[0]?.paidVia).toBe('unpaid');
    expect(paint[1]?.paidVia).toBe('maths');
  });

  it('is on time when the covering payment is on or before due', () => {
    const closed = cycle({
      statementAmountMinor: 5_000_00,
      paidTicked: false,
      payments: [pay('a', 5_000_00, '2026-08-04')],
    });
    const paint = buildTrackerDetailCycles(current, [closed], '2026-08-26');
    expect(paint[1]?.snapshot.paidLate).toBe(false);
    expect(paint[1]?.snapshot.fullyPaidDateIso).toBe('2026-08-04');
  });

  it('marks a blank statement as unspecified due and red until ticked', () => {
    const closed = cycle({
      statementAmountMinor: null,
      paidTicked: false,
      payments: [],
    });
    const paint = buildTrackerDetailCycles(current, [closed], '2026-08-26');
    expect(paint[1]?.unspecifiedDue).toBe(true);
    expect(paint[1]?.snapshot.color).toBe('red');
    expect(paint[1]?.snapshot.fullyPaidDateIso).toBeNull();
    expect(paint[1]?.paidVia).toBe('unpaid');
  });

  it('marks toggle-only and both on closed cycles', () => {
    const ticked = cycle({
      statementAmountMinor: 5_000_00,
      paidTicked: true,
      payments: [],
    });
    const both = cycle({
      id: 'c2',
      statementAmountMinor: 5_000_00,
      paidTicked: true,
      payments: [pay('a', 5_000_00, '2026-08-04')],
    });
    const paint = buildTrackerDetailCycles(
      current,
      [ticked, both],
      '2026-08-26',
    );
    expect(paint[1]?.paidVia).toBe('toggle');
    expect(paint[1]?.snapshot.paidMinor).toBeNull();
    expect(paint[2]?.paidVia).toBe('both');
    expect(paint[2]?.snapshot.paidMinor).toBe(5_000_00);
  });
});

describe('fullyPaidTickHint', () => {
  it('says maths keep it Paid when the tick is off', () => {
    expect(fullyPaidTickHint({ mathsCovers: true, ticked: false })).toMatch(
      /tick off still leaves this Paid/i,
    );
  });

  it('says only the toggle pays when the statement is blank', () => {
    expect(
      fullyPaidTickHint({
        mathsCovers: false,
        ticked: false,
        statementBlank: true,
      }),
    ).toMatch(/only this toggle marks the cycle paid/i);
  });
});
