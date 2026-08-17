import {
  buildCardPaymentReminderNotification,
  buildCardStatementGeneratedNotification,
  collectCardsNeedingPaymentReminder,
  collectStatementGeneratedReminders,
  DEFAULT_CARD_PAYMENT_REMINDER_TIME_HM,
  planCardPaymentReminderTriggers,
  shouldRefreshStatementGeneratedHorizon,
  STATEMENT_GENERATED_DELAY_SECONDS,
  STATEMENT_GENERATED_HORIZON_MONTHS,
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
          statementDateIso: '2026-07-31',
          statementDays: -10,
          dueDateIso: '2026-08-20',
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
          statementDateIso: '2026-07-31',
          statementDays: -10,
          dueDateIso: '2026-08-20',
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
            statementDateIso: '2026-07-31',
            statementDays: -10,
            dueDateIso: '2026-08-10',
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

  it('does not treat the still-open close-day cycle as last-closed owing', () => {
    const closingToday = stubStatus({
      hub: {
        accountId: 'cc-13',
        name: 'HDFC',
        icon: null,
        archived: false,
        incomplete: false,
        outstandingMinor: 250000,
        outstandingDisplayMinor: -250000,
        current: {
          periodStartIso: '2026-07-14',
          periodEndIso: '2026-08-13',
          statementDateIso: '2026-08-13',
          statementDays: 0,
          dueDateIso: '2026-09-02',
          dueDays: 20,
        },
        last: {
          periodStartIso: '2026-06-14',
          periodEndIso: '2026-07-13',
          statementDateIso: '2026-07-13',
          statementDays: -31,
          dueDateIso: '2026-08-02',
          dueMinor: 100000,
          paidMinor: 100000,
          pendingMinor: 0,
          status: { kind: 'paid' },
        },
        limit: null,
      },
      cycles: [
        {
          id: 'open:2026-08-13',
          color: 'blue',
          isOpen: true,
          periodStartIso: '2026-07-14',
          periodEndIso: '2026-08-13',
          statementDateIso: '2026-08-13',
          dueDateIso: '2026-09-02',
          cfMinor: 0,
          activityMinor: 250000,
          dueMinor: 250000,
          paidMinor: null,
          pendingMinor: null,
          balancePositionMinor: 250000,
          cashbackMinor: 0,
          lastPaymentDateIso: null,
          fullyPaidDateIso: null,
          paidLate: false,
          lateByDays: null,
          daysPending: null,
          daysPendingKind: null,
          statementDays: 0,
          dueDays: 20,
          coveredByPrior: null,
        },
        {
          id: 'closed:2026-07-13',
          color: 'green',
          isOpen: false,
          periodStartIso: '2026-06-14',
          periodEndIso: '2026-07-13',
          statementDateIso: '2026-07-13',
          dueDateIso: '2026-08-02',
          cfMinor: 0,
          activityMinor: 100000,
          dueMinor: 100000,
          paidMinor: 100000,
          pendingMinor: 0,
          balancePositionMinor: null,
          cashbackMinor: 0,
          lastPaymentDateIso: '2026-07-20',
          fullyPaidDateIso: '2026-07-20',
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

    expect(collectCardsNeedingPaymentReminder([closingToday])).toEqual([]);
  });

  it('includes a card when an older closed cycle is still unpaid (red)', () => {
    const mixed = stubStatus({
      hub: {
        accountId: 'cc-old',
        name: 'Axis',
        icon: null,
        archived: false,
        incomplete: false,
        outstandingMinor: 100000,
        outstandingDisplayMinor: -100000,
        current: null,
        last: {
          periodStartIso: '2026-07-14',
          periodEndIso: '2026-08-13',
          statementDateIso: '2026-08-13',
          statementDays: -1,
          dueDateIso: '2026-09-02',
          dueMinor: 100000,
          paidMinor: 100000,
          pendingMinor: 0,
          status: { kind: 'paid' },
        },
        limit: null,
      },
      cycles: [
        {
          id: 'open',
          color: 'blue',
          isOpen: true,
          periodStartIso: '2026-08-14',
          periodEndIso: '2026-09-13',
          statementDateIso: '2026-09-13',
          dueDateIso: '2026-10-03',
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
          statementDays: 20,
          dueDays: 40,
          coveredByPrior: null,
        },
        {
          id: 'closed-new',
          color: 'green',
          isOpen: false,
          periodStartIso: '2026-07-14',
          periodEndIso: '2026-08-13',
          statementDateIso: '2026-08-13',
          dueDateIso: '2026-09-02',
          cfMinor: 80000,
          activityMinor: 20000,
          dueMinor: 100000,
          paidMinor: 100000,
          pendingMinor: 0,
          balancePositionMinor: null,
          cashbackMinor: 0,
          lastPaymentDateIso: '2026-08-20',
          fullyPaidDateIso: '2026-08-20',
          paidLate: false,
          lateByDays: null,
          daysPending: null,
          daysPendingKind: null,
          statementDays: null,
          dueDays: null,
          coveredByPrior: null,
        },
        {
          id: 'closed-old',
          color: 'red',
          isOpen: false,
          periodStartIso: '2026-06-14',
          periodEndIso: '2026-07-13',
          statementDateIso: '2026-07-13',
          dueDateIso: '2026-08-02',
          cfMinor: 0,
          activityMinor: 80000,
          dueMinor: 80000,
          paidMinor: 0,
          pendingMinor: 80000,
          balancePositionMinor: null,
          cashbackMinor: 0,
          lastPaymentDateIso: null,
          fullyPaidDateIso: null,
          paidLate: false,
          lateByDays: null,
          daysPending: 13,
          daysPendingKind: 'overdue',
          statementDays: null,
          dueDays: null,
          coveredByPrior: null,
        },
      ],
    });

    const rows = collectCardsNeedingPaymentReminder([mixed]);
    expect(rows).toHaveLength(1);
    expect(rows[0]?.accountId).toBe('cc-old');
    expect(rows[0]?.pendingMinor).toBe(80000);
    expect(rows[0]?.urgencyLabel).toBe('Overdue 13 days');
  });
});

describe('collectStatementGeneratedReminders', () => {
  const card = {
    accountId: 'cc-17',
    name: 'HDFC',
    billingCycleDay: 17,
    archived: false,
    incomplete: false,
  };

  it('books morning-after close dates for the next 6 months, even with no spend', () => {
    const shots = collectStatementGeneratedReminders([card], '2026-08-15');
    expect(shots.map((s) => s.fireIso)).toEqual([
      '2026-08-18',
      '2026-09-18',
      '2026-10-18',
      '2026-11-18',
      '2026-12-18',
      '2027-01-18',
    ]);
    expect(shots.every((s) => s.closeIso.endsWith('-17'))).toBe(true);
    expect(STATEMENT_GENERATED_HORIZON_MONTHS).toBe(6);
  });

  it('skips archived and incomplete cards', () => {
    expect(
      collectStatementGeneratedReminders(
        [
          { ...card, archived: true },
          { ...card, accountId: 'inc', incomplete: true },
        ],
        '2026-08-15',
      ),
    ).toEqual([]);
  });

  it('on close day still books the next morning', () => {
    const shots = collectStatementGeneratedReminders(
      [{ ...card, billingCycleDay: 13 }],
      '2026-08-13',
    );
    expect(shots[0]?.fireIso).toBe('2026-08-14');
  });
});

describe('shouldRefreshStatementGeneratedHorizon', () => {
  it('refreshes once per civil day', () => {
    expect(shouldRefreshStatementGeneratedHorizon(null, '2026-08-15')).toBe(
      true,
    );
    expect(
      shouldRefreshStatementGeneratedHorizon('2026-08-15', '2026-08-15'),
    ).toBe(false);
    expect(
      shouldRefreshStatementGeneratedHorizon('2026-08-15', '2026-08-16'),
    ).toBe(true);
  });
});

describe('planCardPaymentReminderTriggers', () => {
  it('does not schedule daily when nobody owes on a closed statement', () => {
    expect(
      planCardPaymentReminderTriggers({
        owingRows: [],
      }),
    ).toEqual({ kind: 'none' });
  });

  it('uses daily when any closed statement still owes', () => {
    expect(
      planCardPaymentReminderTriggers({
        owingRows: [
          {
            accountId: 'cc-13',
            name: 'HDFC',
            pendingMinor: 250000,
            dueDateIso: '2026-09-02',
            urgencyLabel: 'Due in 20 days',
          },
        ],
      }),
    ).toEqual({ kind: 'daily' });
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
      'You have 2 credit cards with payments still due on a closed statement.',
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

describe('buildCardStatementGeneratedNotification', () => {
  it('names the card and close date with no amount', () => {
    const content = buildCardStatementGeneratedNotification({
      name: 'HDFC Platinum',
      closeIso: '2026-08-17',
      dateDisplayFormat: 'DD-MM-YYYY',
    });
    expect(content.title).toBe('Statement generated');
    expect(content.body).toContain('HDFC Platinum');
    expect(content.body).toContain('17-08-2026');
    expect(content.body).not.toMatch(/₹|pending/i);
  });
});

describe('DEFAULT_CARD_PAYMENT_REMINDER_TIME_HM', () => {
  it('is 09:00 and statement delay is 5 seconds', () => {
    expect(DEFAULT_CARD_PAYMENT_REMINDER_TIME_HM).toBe('09:00');
    expect(STATEMENT_GENERATED_DELAY_SECONDS).toBe(5);
  });
});
