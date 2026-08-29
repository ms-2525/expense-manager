import { emptyTransactionSearchFilters } from '@/domain/transactions';
import {
  buildActiveFilterChips,
  categorySearchFlowGroup,
  groupFilterChipsByFlow,
} from '@/ui/presentation/transactionSearchLabels';

const lookups = {
  accountById: new Map(),
  categoryById: new Map(),
  subcategoryById: new Map(),
  payeeById: new Map(),
  modeById: new Map(),
  tagById: new Map(),
  currencySymbol: '₹',
  amountDisplayFormat: 'indian' as const,
  dateDisplayFormat: 'DD-MM-YYYY' as const,
};

describe('buildActiveFilterChips date range', () => {
  it('omits weekday so chips match ledger Recent range', () => {
    const chips = buildActiveFilterChips(
      {
        ...emptyTransactionSearchFilters(),
        startDateIso: '2026-08-01',
        endDateIso: '2026-08-07',
      },
      lookups,
    );
    expect(chips).toEqual([
      {
        key: 'dates',
        label: '01-08-2026 to 07-08-2026',
        group: 'dates',
      },
    ]);
    expect(chips[0]!.label).not.toMatch(/Sat|Fri/);
  });

  it('labels an open start as From and an open end as Until', () => {
    expect(
      buildActiveFilterChips(
        {
          ...emptyTransactionSearchFilters(),
          startDateIso: '2026-08-01',
        },
        lookups,
      ),
    ).toEqual([
      {
        key: 'dates',
        label: 'From 01-08-2026',
        group: 'dates',
      },
    ]);
    expect(
      buildActiveFilterChips(
        {
          ...emptyTransactionSearchFilters(),
          endDateIso: '2026-08-07',
        },
        lookups,
      ),
    ).toEqual([
      {
        key: 'dates',
        label: 'Until 07-08-2026',
        group: 'dates',
      },
    ]);
  });

  it('adds a Hide archived accounts chip', () => {
    const chips = buildActiveFilterChips(
      {
        ...emptyTransactionSearchFilters(),
        hideArchivedAccounts: true,
      },
      lookups,
    );
    expect(chips).toEqual([
      {
        key: 'hide-archived',
        label: 'Hide archived accounts',
        group: 'archived',
      },
    ]);
  });

  it('adds a No cashback % chip', () => {
    const chips = buildActiveFilterChips(
      {
        ...emptyTransactionSearchFilters(),
        cashback: { kind: 'none' },
      },
      lookups,
    );
    expect(chips).toEqual([
      {
        key: 'cb',
        label: 'No cashback %',
        group: 'cashback',
      },
    ]);
  });
});

describe('categorySearchFlowGroup', () => {
  it('splits expense vs investment vs income', () => {
    expect(categorySearchFlowGroup('expense', false)).toBe('expense');
    expect(categorySearchFlowGroup('expense', true)).toBe('investment');
    expect(categorySearchFlowGroup('income', false)).toBe('income');
    expect(categorySearchFlowGroup('income', true)).toBe('income');
  });
});

describe('groupFilterChipsByFlow', () => {
  it('keeps Expense · Investment · Income order and drops empty groups', () => {
    const sections = groupFilterChipsByFlow([
      { id: 'inc', label: 'Salary', flowGroup: 'income' as const },
      { id: 'food', label: 'Food', flowGroup: 'expense' as const },
      { id: 'mf', label: 'Mutual funds', flowGroup: 'investment' as const },
      { id: 'rent', label: 'Rent', flowGroup: 'expense' as const },
    ]);
    expect(sections.map((s) => s.id)).toEqual([
      'expense',
      'investment',
      'income',
    ]);
    expect(sections.map((s) => s.label)).toEqual([
      'Expense',
      'Investment',
      'Income',
    ]);
    expect(sections[0]!.chips.map((c) => c.id)).toEqual(['food', 'rent']);
    expect(sections[1]!.chips.map((c) => c.id)).toEqual(['mf']);
    expect(sections[2]!.chips.map((c) => c.id)).toEqual(['inc']);
  });

  it('omits a subsection when that flow has no chips', () => {
    const sections = groupFilterChipsByFlow([
      { id: 'inc', label: 'Salary', flowGroup: 'income' as const },
    ]);
    expect(sections).toEqual([
      {
        id: 'income',
        label: 'Income',
        chips: [{ id: 'inc', label: 'Salary', flowGroup: 'income' }],
      },
    ]);
  });
});
