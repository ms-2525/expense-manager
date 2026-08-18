import type {
  CalendarMonthTotals,
  CalendarTypeKpi,
  CalendarTypeKpiKey,
} from '@/domain/analysis';
import { colors, moneyFlow } from '@/ui/theme/tokens';

import {
  buildCalendarSummaryItems,
  calendarTypeKpiMatrixFromItems,
  CALENDAR_INFLOW_SOFT,
  CALENDAR_INVEST_SOFT,
  CALENDAR_LINE_COLOR,
  CALENDAR_NEUTRAL_SOFT,
  CALENDAR_OUTFLOW_SOFT,
} from '../calendarChrome';

function totals(
  overrides: Partial<CalendarMonthTotals> = {},
): CalendarMonthTotals {
  return {
    view: 'type',
    activeDays: 0,
    incomeMinor: 0,
    expenseMinor: 0,
    investmentMinor: 0,
    inflowMinor: 0,
    outflowMinor: 0,
    netMinor: 0,
    ...overrides,
  };
}

describe('buildCalendarSummaryItems', () => {
  it('type view lists signed income / expense / investment and hides zeros', () => {
    const items = buildCalendarSummaryItems(
      'type',
      totals({
        incomeMinor: 10_000,
        expenseMinor: -4_000,
        investmentMinor: -2_000,
      }),
      '₹',
      'indian',
    );
    expect(items.map((i) => i.key)).toEqual([
      'income',
      'expense',
      'investment',
    ]);
    expect(items[0]).toMatchObject({
      label: 'Income',
      solid: CALENDAR_LINE_COLOR.income,
      soft: CALENDAR_INFLOW_SOFT,
      text: '₹100.00',
    });
    expect(items[1]).toMatchObject({
      label: 'Expense',
      solid: CALENDAR_LINE_COLOR.expense,
      soft: CALENDAR_OUTFLOW_SOFT,
      text: '-₹40.00',
    });
    expect(items[2]).toMatchObject({
      label: 'Investment',
      solid: colors.accentOrange,
      soft: CALENDAR_INVEST_SOFT,
      text: '-₹20.00',
    });
    expect(CALENDAR_INVEST_SOFT).not.toBe(colors.accentOrangeSoft);
    expect(CALENDAR_NEUTRAL_SOFT).toBe(moneyFlow.transfer.soft);
  });

  it('cash-flow view lists inflow / outflow / net and hides zeros', () => {
    const items = buildCalendarSummaryItems(
      'cashflow',
      totals({
        view: 'cashflow',
        inflowMinor: 10_000,
        outflowMinor: 4_000,
        netMinor: 6_000,
      }),
      '₹',
      'indian',
    );
    expect(items.map((i) => i.key)).toEqual(['inflow', 'outflow', 'net']);
    expect(items[0]).toMatchObject({
      label: 'Inflow',
      solid: moneyFlow.income.solid,
      text: '₹100.00',
    });
    expect(items[2]).toMatchObject({
      label: 'Net',
      solid: CALENDAR_LINE_COLOR.inflow,
      soft: CALENDAR_INFLOW_SOFT,
      text: '₹60.00',
    });
  });

  it('cash-flow net uses outflow colour when the month is negative', () => {
    const items = buildCalendarSummaryItems(
      'cashflow',
      totals({
        view: 'cashflow',
        inflowMinor: 1_000,
        outflowMinor: 4_000,
        netMinor: -3_000,
      }),
      '₹',
      'indian',
    );
    const net = items.find((i) => i.key === 'net');
    expect(net).toMatchObject({
      solid: CALENDAR_LINE_COLOR.outflow,
      soft: CALENDAR_OUTFLOW_SOFT,
      text: '-₹30.00',
    });
  });

  function typeKpi(
    key: CalendarTypeKpiKey,
    overrides: Partial<CalendarTypeKpi> = {},
  ): CalendarTypeKpi {
    return {
      key,
      inflowMinor: 0,
      outflowMinor: 0,
      netMinor: 0,
      count: 0,
      inflowCount: 0,
      outflowCount: 0,
      ...overrides,
    };
  }

  it('type view with kpis shows inflow / outflow / net and (count)', () => {
    const items = buildCalendarSummaryItems(
      'type',
      totals({
        incomeMinor: 10_000,
        expenseMinor: -3_600,
        investmentMinor: -2_200,
      }),
      '₹',
      'indian',
      {
        income: typeKpi('income', {
          inflowMinor: 10_000,
          netMinor: 10_000,
          count: 2,
          inflowCount: 2,
        }),
        expense: typeKpi('expense', {
          inflowMinor: 400,
          outflowMinor: 4_000,
          netMinor: -3_600,
          count: 2,
          inflowCount: 1,
          outflowCount: 1,
        }),
        investment: typeKpi('investment', {
          outflowMinor: 2_200,
          netMinor: -2_200,
          count: 1,
          outflowCount: 1,
        }),
      },
    );
    expect(items.map((i) => i.key)).toEqual([
      'income',
      'expense',
      'investment',
    ]);
    expect(items[0].detailLines?.map((l) => l.text)).toEqual([
      '₹100.00 (2)',
      '₹0.00 (0)',
      '₹100.00 (2)',
    ]);
    expect(items[1].detailLines?.map((l) => `${l.label} ${l.text}`)).toEqual([
      'Inflow ₹4.00 (1)',
      'Outflow ₹40.00 (1)',
      'Net -₹36.00 (2)',
    ]);
    expect(items[2].detailLines?.[2]).toMatchObject({
      label: 'Net',
      text: '-₹22.00 (1)',
      amountText: '-₹22.00',
      count: 1,
    });

    const matrix = calendarTypeKpiMatrixFromItems(items);
    expect(matrix?.columns.map((c) => c.label)).toEqual([
      'Income',
      'Expense',
      'Investment',
    ]);
    expect(matrix?.rows.map((r) => r.label)).toEqual([
      'Inflow',
      'Outflow',
      'Net',
    ]);
    expect(matrix?.rows[0]?.cells.map((c) => c.amountText)).toEqual([
      '₹100.00',
      '₹4.00',
      '₹0.00',
    ]);
    expect(matrix?.rows[2]?.cells.map((c) => c.text)).toEqual([
      '₹100.00 (2)',
      '-₹36.00 (2)',
      '-₹22.00 (1)',
    ]);
  });

  it('does not build a type matrix from cash-flow chips', () => {
    const items = buildCalendarSummaryItems(
      'cashflow',
      totals({
        view: 'cashflow',
        inflowMinor: 10_000,
        outflowMinor: 4_000,
        netMinor: 6_000,
      }),
      '₹',
      'indian',
    );
    expect(calendarTypeKpiMatrixFromItems(items)).toBeNull();
  });

  it('returns no chips when the month is empty', () => {
    expect(
      buildCalendarSummaryItems('type', totals(), '₹', 'indian'),
    ).toEqual([]);
    expect(
      buildCalendarSummaryItems(
        'cashflow',
        totals({ view: 'cashflow' }),
        '₹',
        'indian',
      ),
    ).toEqual([]);
  });
});
