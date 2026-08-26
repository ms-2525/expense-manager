import { collectBillTrackerPaymentReminders } from '../domain/reminders';
import type { BillTracker, BillTrackerCycle } from '../domain/types';

const tracker: BillTracker = {
  id: 'tr-1',
  name: 'HDFC CC 2',
  icon: null,
  billingCycleDay: 15,
  paymentGraceDays: 20,
  sortOrder: 0,
  createdAt: 't',
  updatedAt: 't',
};

function cycle(
  overrides: Partial<BillTrackerCycle> &
    Pick<BillTrackerCycle, 'paidTicked' | 'statementAmountMinor' | 'payments'>,
): BillTrackerCycle {
  return {
    id: 'cy-1',
    trackerId: tracker.id,
    closeIso: '2026-08-15',
    periodStartIso: '2026-07-16',
    periodEndIso: '2026-08-15',
    dueIso: '2026-09-04',
    paidTickedOnIso: null,
    ...overrides,
  };
}

describe('collectBillTrackerPaymentReminders', () => {
  it('skips paid cycles (tick or maths)', () => {
    expect(
      collectBillTrackerPaymentReminders(
        [
          {
            tracker,
            lastClosed: cycle({
              paidTicked: true,
              statementAmountMinor: null,
              payments: [],
            }),
          },
        ],
        '2026-08-26',
      ),
    ).toEqual([]);
  });

  it('includes unpaid last cycle and flags unknown amount', () => {
    const rows = collectBillTrackerPaymentReminders(
      [
        {
          tracker,
          lastClosed: cycle({
            paidTicked: false,
            statementAmountMinor: null,
            payments: [],
          }),
        },
      ],
      '2026-08-26',
    );
    expect(rows).toHaveLength(1);
    expect(rows[0]?.name).toBe('HDFC CC 2');
    expect(rows[0]?.amountKnown).toBe(false);
    expect(rows[0]?.dueDateIso).toBe('2026-09-04');
  });

  it('skips when there is no last closed cycle', () => {
    expect(
      collectBillTrackerPaymentReminders(
        [{ tracker, lastClosed: null }],
        '2026-08-26',
      ),
    ).toEqual([]);
  });
});
