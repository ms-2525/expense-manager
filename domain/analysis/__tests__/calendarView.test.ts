import type { CalendarDayCell } from '../aggregation';
import {
  calendarCellHasActivity,
  calendarCellLines,
  calendarCellNetMinor,
  calendarMetricKindPhrase,
  DEFAULT_CALENDAR_METRIC_VIEW,
  filterCalendarLinesForSummary,
  formatCalendarCellAmount,
  monthHasCalendarActivity,
  sumCalendarMonth,
  sumCalendarTypeKpis,
} from '../calendarView';
import type { AnalysisLine } from '../lines';

function cell(overrides: Partial<CalendarDayCell> = {}): CalendarDayCell {
  return {
    day: 6,
    isEmpty: false,
    isToday: false,
    netMinor: 0,
    inflowMinor: 0,
    outflowMinor: 0,
    incomeMinor: 0,
    expenseMinor: 0,
    investmentMinor: 0,
    ...overrides,
  };
}

describe('calendar metric view', () => {
  it('defaults to type (income / expense / investment)', () => {
    expect(DEFAULT_CALENDAR_METRIC_VIEW).toBe('type');
    expect(calendarMetricKindPhrase('type')).toBe(
      'income, expense or investment',
    );
    expect(calendarMetricKindPhrase('cashflow')).toBe('cash flow');
  });

  it('type view emits up to three signed lines', () => {
    const lines = calendarCellLines(
      cell({
        incomeMinor: 1_16_41_400,
        expenseMinor: -5_84_358,
        investmentMinor: -15_000,
        inflowMinor: 1_16_41_400,
        outflowMinor: 5_99_358,
        netMinor: 1_16_41_400 - 5_99_358,
      }),
      'type',
    );
    expect(lines.map((l) => l.key)).toEqual([
      'income',
      'expense',
      'investment',
    ]);
    expect(lines.map((l) => l.signedMinor)).toEqual([
      1_16_41_400,
      -5_84_358,
      -15_000,
    ]);
  });

  it('cash-flow view emits inflow / outflow only', () => {
    const lines = calendarCellLines(
      cell({
        incomeMinor: 100,
        expenseMinor: -50,
        investmentMinor: -10,
        inflowMinor: 100,
        outflowMinor: 60,
        netMinor: 40,
      }),
      'cashflow',
    );
    expect(lines).toEqual([
      { key: 'inflow', signedMinor: 100 },
      { key: 'outflow', signedMinor: -60 },
    ]);
  });

  it('type net ignores transfers sitting only in cash-flow fields', () => {
    const transferOnly = cell({
      netMinor: -20_000,
      inflowMinor: 0,
      outflowMinor: 20_000,
    });
    expect(calendarCellHasActivity(transferOnly, 'type')).toBe(false);
    expect(calendarCellHasActivity(transferOnly, 'cashflow')).toBe(true);
    expect(calendarCellNetMinor(transferOnly, 'type')).toBe(0);
    expect(calendarCellNetMinor(transferOnly, 'cashflow')).toBe(-20_000);
  });

  it('sums the month for the active view', () => {
    const totals = sumCalendarMonth(
      [
        cell({
          day: 1,
          incomeMinor: 100,
          expenseMinor: -40,
          investmentMinor: -10,
          inflowMinor: 100,
          outflowMinor: 50,
          netMinor: 50,
        }),
        cell({ day: 2 }),
        cell({ day: 0, isEmpty: true, incomeMinor: 999 }),
      ],
      'type',
    );
    expect(totals.activeDays).toBe(1);
    expect(totals.incomeMinor).toBe(100);
    expect(totals.expenseMinor).toBe(-40);
    expect(totals.investmentMinor).toBe(-10);
    expect(monthHasCalendarActivity(totals)).toBe(true);
  });

  it('portrait cells drop grouping; landscape keeps settings commas', () => {
    expect(
      formatCalendarCellAmount(1_16_41_400, {
        grouping: false,
        amountDisplayFormat: 'indian',
      }),
    ).toBe('+116414');
    expect(
      formatCalendarCellAmount(-1_12_80_200, {
        grouping: true,
        amountDisplayFormat: 'indian',
      }),
    ).toBe('-1,12,802');
  });
});

function line(overrides: Partial<AnalysisLine> = {}): AnalysisLine {
  return {
    transactionId: 'tx1',
    transactionDate: '2026-08-10',
    type: 'expense',
    amountMinor: 1000,
    accountId: 'a1',
    accountName: 'HDFC',
    accountIcon: null,
    accountType: 'Bank',
    accountArchived: false,
    counterAccountId: null,
    counterAccountName: null,
    counterAccountIcon: null,
    counterAccountType: null,
    counterAccountArchived: false,
    categoryId: 'c1',
    categoryName: 'Food',
    categoryIcon: '🍽',
    categoryIsInvestment: false,
    subcategoryId: null,
    subcategoryName: null,
    subcategoryIcon: null,
    paymentModeId: null,
    paymentModeName: null,
    payeeId: null,
    payeeName: null,
    tagIds: [],
    tagNames: [],
    remarks: null,
    isLinked: false,
    isReconciled: false,
    cashbackPercentBp: 0,
    rewardPointValuePaise: 100,
    status: 'manual',
    hasAttachment: false,
    ...overrides,
  };
}

describe('filterCalendarLinesForSummary', () => {
  const month = {
    year: 2026,
    month: 8,
    accountId: null as string | null,
  };

  const income = line({
    transactionId: 'inc',
    type: 'income',
    amountMinor: 5000,
  });
  const expense = line({
    transactionId: 'exp',
    type: 'expense',
    categoryIsInvestment: false,
    amountMinor: 2000,
  });
  const investment = line({
    transactionId: 'inv',
    type: 'expense',
    categoryIsInvestment: true,
    categoryName: 'MF',
    amountMinor: 3000,
  });
  const transfer = line({
    transactionId: 'trf',
    type: 'transfer',
    amountMinor: 4000,
    counterAccountId: 'a2',
  });
  const otherMonth = line({
    transactionId: 'old',
    type: 'income',
    transactionDate: '2026-07-31',
    amountMinor: 9000,
  });

  const all = [income, expense, investment, transfer, otherMonth];

  it('type chips keep only that reporting flow in the calendar month', () => {
    expect(
      filterCalendarLinesForSummary(all, { ...month, key: 'income' }).map(
        (l) => l.transactionId,
      ),
    ).toEqual(['inc']);
    expect(
      filterCalendarLinesForSummary(all, { ...month, key: 'expense' }).map(
        (l) => l.transactionId,
      ),
    ).toEqual(['exp']);
    expect(
      filterCalendarLinesForSummary(all, { ...month, key: 'investment' }).map(
        (l) => l.transactionId,
      ),
    ).toEqual(['inv']);
  });

  it('cash-flow chips use signed cash-flow; portfolio net skips transfers', () => {
    expect(
      filterCalendarLinesForSummary(all, { ...month, key: 'inflow' }).map(
        (l) => l.transactionId,
      ),
    ).toEqual(['inc']);
    expect(
      filterCalendarLinesForSummary(all, { ...month, key: 'outflow' }).map(
        (l) => l.transactionId,
      ),
    ).toEqual(['exp', 'inv']);
    expect(
      filterCalendarLinesForSummary(all, { ...month, key: 'net' }).map(
        (l) => l.transactionId,
      ),
    ).toEqual(['inc', 'exp', 'inv']);
  });

  it('single-account cash-flow includes that account’s transfer sign', () => {
    const out = filterCalendarLinesForSummary(all, {
      ...month,
      accountId: 'a1',
      key: 'outflow',
    }).map((l) => l.transactionId);
    expect(out).toEqual(['exp', 'inv', 'trf']);
  });
});

describe('sumCalendarTypeKpis', () => {
  const month = { year: 2026, month: 8 };

  it('splits each type into inflow / outflow / net with counts', () => {
    const kpis = sumCalendarTypeKpis(
      [
        line({
          transactionId: 'inc1',
          type: 'income',
          amountMinor: 5000,
        }),
        line({
          transactionId: 'inc2',
          type: 'income',
          amountMinor: 1500,
        }),
        line({
          transactionId: 'exp',
          type: 'expense',
          amountMinor: 2000,
        }),
        line({
          transactionId: 'exp-refund',
          type: 'expense',
          amountMinor: -400,
        }),
        line({
          transactionId: 'inv-buy',
          type: 'expense',
          categoryIsInvestment: true,
          amountMinor: 3000,
        }),
        line({
          transactionId: 'inv-sell',
          type: 'expense',
          categoryIsInvestment: true,
          amountMinor: -800,
        }),
        line({
          transactionId: 'trf',
          type: 'transfer',
          amountMinor: 9000,
        }),
      ],
      month,
    );

    expect(kpis.income).toMatchObject({
      inflowMinor: 6500,
      outflowMinor: 0,
      netMinor: 6500,
      count: 2,
      inflowCount: 2,
      outflowCount: 0,
    });
    expect(kpis.expense).toMatchObject({
      inflowMinor: 400,
      outflowMinor: 2000,
      netMinor: -1600,
      count: 2,
      inflowCount: 1,
      outflowCount: 1,
    });
    expect(kpis.investment).toMatchObject({
      inflowMinor: 800,
      outflowMinor: 3000,
      netMinor: -2200,
      count: 2,
      inflowCount: 1,
      outflowCount: 1,
    });
  });
});
