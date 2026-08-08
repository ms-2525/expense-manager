import {
  buildCardPaymentReminderNotification,
  collectCardsNeedingPaymentReminder,
  DEFAULT_CARD_PAYMENT_REMINDER_TIME_HM,
} from '../paymentReminder';
import type { CreditCardStatusResult } from '../types';

function stubStatus(
  overrides: Partial<CreditCardStatusResult> &
    Pick<CreditCardStatusResult, 'hub' | 'cycles'>,
): CreditCardStatusResult {
  return {
    incomplete: false,
    outstandingMinor: 0,
    outstandingDisplayMinor: 0,
    ...overrides,
  };
}

describe('collectCardsNeedingPaymentReminder', () => {
  it('skips archived, incomplete, and settled last statements', () => {
    const settled = stubStatus({
      hub: {
        accountId: 'a1',
        name: 'Settled',
        icon: null,
        archived: false,
        incomplete: false,
        outstandingMinor: 0,
        outstandingDisplayMinor: 0,
        current: null,
        last: {
          periodStartIso: '2026-07-01',
          periodEndIso: '2026-07-31',
          dueMinor: 10000,
          paidMinor: 9950,
          pendingMinor: 50,
          status: { kind: 'paid' },
        },
        limit: null,
      },
      cycles: [
        {
          id: 'open',
          color: 'blue',
          isOpen: true,
          periodStartIso: '2026-08-01',
          periodEndIso: '2026-08-31',
          statementDateIso: '2026-08-31',
          dueDateIso: '2026-09-20',
          cfMinor: 0,
          activityMinor: 0,
          dueMinor: 0,
          paidMinor: null,
          pendingMinor: null,
          balancePositionMinor: 0,
          cashbackMinor: 0,
          lastPaymentDateIso: null,
          fullyPaidDateIso: null,
          paidLate: false,
          lateByDays: null,
          daysPending: null,
          daysPendingKind: null,
          statementDays: 10,
          dueDays: 20,
          coveredByPrior: null,
        },
        {
          id: 'closed',
          color: 'green',
          isOpen: false,
          periodStartIso: '2026-07-01',
          periodEndIso: '2026-07-31',
          statementDateIso: '2026-07-31',
          dueDateIso: '2026-08-20',
          cfMinor: 0,
          activityMinor: 10000,
          dueMinor: 10000,
          paidMinor: 9950,
          pendingMinor: 50,
          balancePositionMinor: null,
          cashbackMinor: 0,
          lastPaymentDateIso: '2026-08-10',
          fullyPaidDateIso: '2026-08-10',
          paidLate: false,
          lateByDays: null,
          daysPending: null,
          daysPendingKind: null,
          statementDays: null,
          dueDays: null,
          coveredByPrior: null,
        },
      ],
    });

    const pending = stubStatus({
      hub: {
        accountId: 'a2',
        name: 'HDFC',
        icon: null,
        archived: false,
        incomplete: false,
        outstandingMinor: 500000,
        outstandingDisplayMinor: -500000,
        current: null,
        last: {
          periodStartIso: '2026-07-01',
          periodEndIso: '2026-07-31',
          dueMinor: 500000,
          paidMinor: 0,
          pendingMinor: 500000,
          status: { kind: 'due_in', days: 5 },
        },
        limit: null,
      },
      cycles: [
        {
          id: 'open',
          color: 'blue',
          isOpen: true,
          periodStartIso: '2026-08-01',
          periodEndIso: '2026-08-31',
          statementDateIso: '2026-08-31',
          dueDateIso: '2026-09-20',
          cfMinor: 0,
          activityMinor: 0,
          dueMinor: 0,
          paidMinor: null,
          pendingMinor: null,
          balancePositionMinor: 0,
          cashbackMinor: 0,
          lastPaymentDateIso: null,
          fullyPaidDateIso: null,
          paidLate: false,
          lateByDays: null,
          daysPending: null,
          daysPendingKind: null,
          statementDays: 10,
          dueDays: 20,
          coveredByPrior: null,
        },
        {
          id: 'closed',
          color: 'red',
          isOpen: false,
          periodStartIso: '2026-07-01',
          periodEndIso: '2026-07-31',
          statementDateIso: '2026-07-31',
          dueDateIso: '2026-08-10',
          cfMinor: 0,
          activityMinor: 500000,
          dueMinor: 500000,
          paidMinor: 0,
          pendingMinor: 500000,
          balancePositionMinor: null,
          cashbackMinor: 0,
          lastPaymentDateIso: null,
          fullyPaidDateIso: null,
          paidLate: false,
          lateByDays: null,
          daysPending: 5,
          daysPendingKind: 'due_in',
          statementDays: null,
          dueDays: null,
          coveredByPrior: null,
        },
      ],
    });

    const rows = collectCardsNeedingPaymentReminder([settled, pending]);
    expect(rows).toHaveLength(1);
    expect(rows[0]?.accountId).toBe('a2');
    expect(rows[0]?.dueDateIso).toBe('2026-08-10');
    expect(rows[0]?.urgencyLabel).toBe('Due in 5 days');
  });

  it('orders by earliest due date', () => {
    const mk = (id: string, due: string) =>
      stubStatus({
        hub: {
          accountId: id,
          name: id,
          icon: null,
          archived: false,
          incomplete: false,
          outstandingMinor: 10000,
          outstandingDisplayMinor: -10000,
          current: null,
          last: {
            periodStartIso: '2026-07-01',
            periodEndIso: '2026-07-31',
            dueMinor: 10000,
            paidMinor: 0,
            pendingMinor: 10000,
            status: { kind: 'overdue', days: 1 },
          },
          limit: null,
        },
        cycles: [
          {
            id: 'open',
            color: 'blue',
            isOpen: true,
            periodStartIso: '2026-08-01',
            periodEndIso: '2026-08-31',
            statementDateIso: '2026-08-31',
            dueDateIso: '2026-09-20',
            cfMinor: 0,
            activityMinor: 0,
            dueMinor: 0,
            paidMinor: null,
            pendingMinor: null,
            balancePositionMinor: 0,
            cashbackMinor: 0,
            lastPaymentDateIso: null,
            fullyPaidDateIso: null,
            paidLate: false,
            lateByDays: null,
            daysPending: null,
            daysPendingKind: null,
            statementDays: 10,
            dueDays: 20,
            coveredByPrior: null,
          },
          {
            id: 'closed',
            color: 'red',
            isOpen: false,
            periodStartIso: '2026-07-01',
            periodEndIso: '2026-07-31',
            statementDateIso: '2026-07-31',
            dueDateIso: due,
            cfMinor: 0,
            activityMinor: 10000,
            dueMinor: 10000,
            paidMinor: 0,
            pendingMinor: 10000,
            balancePositionMinor: null,
            cashbackMinor: 0,
            lastPaymentDateIso: null,
            fullyPaidDateIso: null,
            paidLate: false,
            lateByDays: null,
            daysPending: 1,
            daysPendingKind: 'overdue',
            statementDays: null,
            dueDays: null,
            coveredByPrior: null,
          },
        ],
      });

    const rows = collectCardsNeedingPaymentReminder([
      mk('later', '2026-08-12'),
      mk('earlier', '2026-08-10'),
    ]);
    expect(rows.map((r) => r.accountId)).toEqual(['earlier', 'later']);
  });
});

describe('buildCardPaymentReminderNotification', () => {
  it('builds multi-card body without next-due summary line', () => {
    const content = buildCardPaymentReminderNotification({
      rows: [
        {
          accountId: 'a1',
          name: 'HDFC Platinum',
          pendingMinor: 450000,
          dueDateIso: '2026-08-10',
          urgencyLabel: 'Due in 5 days',
        },
        {
          accountId: 'a2',
          name: 'SBI Card',
          pendingMinor: 320000,
          dueDateIso: '2026-08-12',
          urgencyLabel: 'Due in 7 days',
        },
      ],
      currencySymbol: '₹',
      dateDisplayFormat: 'DD-MM-YYYY',
      amountDisplayFormat: 'indian',
    });
    expect(content?.title).toBe('2 card payments pending');
    expect(content?.body).toContain(
      'You have 2 credit cards with payments still due on the last statement.',
    );
    expect(content?.body).not.toMatch(/next due date/i);
    expect(content?.body).toContain('HDFC Platinum');
    expect(content?.body).toContain('SBI Card');
    expect(content?.body).toContain('Due in 5 days');
    expect(content?.body).toContain('Due in 7 days');
  });

  it('builds single-card title without count intro', () => {
    const content = buildCardPaymentReminderNotification({
      rows: [
        {
          accountId: 'a1',
          name: 'HDFC Platinum',
          pendingMinor: 450000,
          dueDateIso: '2026-08-10',
          urgencyLabel: 'Overdue 3 days',
        },
      ],
      currencySymbol: '₹',
      dateDisplayFormat: 'DD-MM-YYYY',
      amountDisplayFormat: 'indian',
    });
    expect(content?.title).toBe('Card payment pending');
    expect(content?.body).not.toContain('You have');
    expect(content?.body).toContain('Overdue 3 days');
  });
});

describe('DEFAULT_CARD_PAYMENT_REMINDER_TIME_HM', () => {
  it('is 09:00', () => {
    expect(DEFAULT_CARD_PAYMENT_REMINDER_TIME_HM).toBe('09:00');
  });
});
