import { showHubDueSoonWarning } from '@/ui/cards/hubDueSoon';

import type { BillTrackerHubRow } from '../storage/store';
import {
  BILL_TRACKER_HUB_CORNER_RIBBON,
  BILL_TRACKER_HUB_NAME_BADGE,
  BILL_TRACKER_HUB_PICKER_ACCENT,
  billTrackerHubCardPaint,
  billTrackerHubPickerOption,
} from '../ui/hubPaint';

function stubRow(): BillTrackerHubRow {
  return {
    tracker: {
      id: 't1',
      name: 'Amex',
      icon: '💳',
      billingCycleDay: 15,
      paymentGraceDays: 20,
      sortOrder: 0,
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-01T00:00:00.000Z',
    },
    lastClosed: null,
    current: {
      startIso: '2026-07-16',
      closeIso: '2026-08-15',
      dueIso: '2026-09-04',
    },
  };
}

describe('billTrackerHubCardPaint', () => {
  it('marks tracker hub tiles with a BILL corner ribbon', () => {
    const paint = billTrackerHubCardPaint(stubRow(), '2026-08-26');
    expect(paint.cornerRibbon).toBe(BILL_TRACKER_HUB_CORNER_RIBBON);
    expect(paint.cornerRibbon).toBe('BILL');
    expect(paint.hideOutstanding).toBe(true);
    expect(paint.hideLastMoney).toBe(true);
    expect(paint.lastPaidViaLabel).toBeNull();
  });

  it('hides last Due · Paid · Pending when the statement amount is blank', () => {
    const row = stubRow();
    row.lastClosed = {
      id: 'c1',
      trackerId: 't1',
      closeIso: '2026-07-15',
      periodStartIso: '2026-06-16',
      periodEndIso: '2026-07-15',
      dueIso: '2026-08-04',
      statementAmountMinor: null,
      paidTicked: false,
      paidTickedOnIso: null,
      payments: [],
    };
    expect(billTrackerHubCardPaint(row, '2026-08-26').hideLastMoney).toBe(true);
    expect(
      showHubDueSoonWarning(
        billTrackerHubCardPaint(row, '2026-08-26').status.hub,
      ),
    ).toBe(false);
    row.lastClosed.statementAmountMinor = 5_000_00;
    expect(billTrackerHubCardPaint(row, '2026-08-26').hideLastMoney).toBe(
      false,
    );
  });

  it('uses the shared hub due-soon rule (₹1 pending, not overdue, last exists)', () => {
    expect(
      showHubDueSoonWarning(
        billTrackerHubCardPaint(stubRow(), '2026-08-26').status.hub,
      ),
    ).toBe(false);

    const row = stubRow();
    row.lastClosed = {
      id: 'c1',
      trackerId: 't1',
      closeIso: '2026-07-15',
      periodStartIso: '2026-06-16',
      periodEndIso: '2026-07-15',
      dueIso: '2026-09-04',
      statementAmountMinor: 5_000_00,
      paidTicked: false,
      paidTickedOnIso: null,
      payments: [],
    };
    expect(
      showHubDueSoonWarning(
        billTrackerHubCardPaint(row, '2026-08-26').status.hub,
      ),
    ).toBe(true);

    row.lastClosed.dueIso = '2026-08-04';
    expect(
      showHubDueSoonWarning(
        billTrackerHubCardPaint(row, '2026-08-26').status.hub,
      ),
    ).toBe(false);
  });

  it('puts Toggle / Payment / Tog+Pay on the last due chip when paid', () => {
    const row = stubRow();
    row.lastClosed = {
      id: 'c1',
      trackerId: 't1',
      closeIso: '2026-07-15',
      periodStartIso: '2026-06-16',
      periodEndIso: '2026-07-15',
      dueIso: '2026-08-04',
      statementAmountMinor: 5_000_00,
      paidTicked: true,
      paidTickedOnIso: '2026-08-01',
      payments: [
        { id: 'p1', cycleId: 'c1', amountMinor: 5_000_00, paidOnIso: '2026-08-01' },
      ],
    };
    expect(billTrackerHubCardPaint(row, '2026-08-26').lastPaidViaLabel).toBe(
      'Tog+Pay',
    );
    row.lastClosed.paidTicked = false;
    row.lastClosed.paidTickedOnIso = null;
    expect(billTrackerHubCardPaint(row, '2026-08-26').lastPaidViaLabel).toBe(
      'Payment',
    );
    row.lastClosed.payments = [];
    row.lastClosed.paidTicked = true;
    expect(billTrackerHubCardPaint(row, '2026-08-26').lastPaidViaLabel).toBe(
      'Toggle',
    );
    expect(billTrackerHubCardPaint(row, '2026-08-26').lastPaidMinor).toBeNull();
    row.lastClosed.payments = [
      { id: 'p1', cycleId: 'c1', amountMinor: 5_000_00, paidOnIso: '2026-08-01' },
    ];
    expect(billTrackerHubCardPaint(row, '2026-08-26').lastPaidMinor).toBe(
      5_000_00,
    );
  });

  it('paints Select card tracker rows as a full purple well + Bill chip', () => {
    expect(billTrackerHubPickerOption('t1', 'Amex')).toEqual({
      value: 't1',
      label: 'Amex',
      badgeLabel: BILL_TRACKER_HUB_NAME_BADGE,
      badgeTone: 'purple',
      isCreditCard: false,
      rowAccent: BILL_TRACKER_HUB_PICKER_ACCENT,
    });
  });
});
