import { colors, moneyFlow } from '@/ui/theme/tokens';

import {
  buildRecurringListFilterChips,
  filterRecurringTemplates,
  isRecurringListFilterKey,
  recurringListStatusBucket,
  recurringListStatusPaint,
  recurringListStatusPillLabel,
  type RecurringListStatusInput,
} from '../recurringListFilter';

const monthly22 = {
  pattern: 'monthly_once' as const,
  monthDay: 22,
};

function template(
  partial: Partial<RecurringListStatusInput> &
    Pick<RecurringListStatusInput, 'isActive'>,
): RecurringListStatusInput {
  return {
    pattern: 'monthly_once',
    monthDay: 22,
    startDate: '2026-01-22',
    endDate: null,
    ...partial,
  };
}

describe('isRecurringListFilterKey', () => {
  it('accepts All / Active / Ended / Paused only', () => {
    expect(isRecurringListFilterKey('all')).toBe(true);
    expect(isRecurringListFilterKey('active')).toBe(true);
    expect(isRecurringListFilterKey('ended')).toBe(true);
    expect(isRecurringListFilterKey('paused')).toBe(true);
    expect(isRecurringListFilterKey('archived')).toBe(false);
  });
});

describe('recurringListStatusBucket', () => {
  it('maps an active running template to active', () => {
    expect(
      recurringListStatusBucket(
        template({ isActive: true, endDate: '2026-09-25', ...monthly22 }),
        '2026-09-02',
      ),
    ).toBe('active');
  });

  it('maps a paused template to paused even after the last due', () => {
    expect(
      recurringListStatusBucket(
        template({ isActive: false, endDate: '2026-09-20', ...monthly22 }),
        '2026-09-02',
      ),
    ).toBe('paused');
  });

  it('maps ended after the last 22nd when end is the 25th', () => {
    expect(
      recurringListStatusBucket(
        template({ isActive: true, endDate: '2026-09-25', ...monthly22 }),
        '2026-09-23',
      ),
    ).toBe('ended');
  });

  it('maps ended after the previous 22nd when end is the 20th', () => {
    expect(
      recurringListStatusBucket(
        template({ isActive: true, endDate: '2026-09-20', ...monthly22 }),
        '2026-09-02',
      ),
    ).toBe('ended');
  });
});

describe('recurringListStatusPillLabel', () => {
  it('shows Ended / Paused only', () => {
    expect(recurringListStatusPillLabel('active')).toBeNull();
    expect(recurringListStatusPillLabel('ended')).toBe('Ended');
    expect(recurringListStatusPillLabel('paused')).toBe('Paused');
  });
});

describe('recurringListStatusPaint', () => {
  it('uses green / amber / red wells', () => {
    expect(recurringListStatusPaint('active').icon).toBe(moneyFlow.income.solid);
    expect(recurringListStatusPaint('ended').pillLabel).toBe(
      colors.btnWarningLabel,
    );
    expect(recurringListStatusPaint('paused').icon).toBe(
      moneyFlow.expense.solid,
    );
  });
});

describe('filterRecurringTemplates', () => {
  const today = '2026-09-02';
  const list = [
    template({ isActive: true, endDate: '2026-09-25' }),
    template({ isActive: false, endDate: null }),
    template({ isActive: true, endDate: '2026-09-20' }),
  ];

  it('all keeps every template', () => {
    expect(filterRecurringTemplates(list, 'all', today)).toHaveLength(3);
  });

  it('filters by mutually exclusive status', () => {
    expect(
      filterRecurringTemplates(list, 'active', today).map((t) => t.endDate),
    ).toEqual(['2026-09-25']);
    expect(
      filterRecurringTemplates(list, 'ended', today).map((t) => t.endDate),
    ).toEqual(['2026-09-20']);
    expect(
      filterRecurringTemplates(list, 'paused', today).map((t) => t.isActive),
    ).toEqual([false]);
  });
});

describe('buildRecurringListFilterChips', () => {
  it('counts All / Active / Ended / Paused', () => {
    expect(
      buildRecurringListFilterChips(
        [
          template({ isActive: true, endDate: '2026-09-25' }),
          template({ isActive: true, endDate: '2026-09-20' }),
          template({ isActive: false }),
        ],
        '2026-09-02',
      ),
    ).toEqual([
      { key: 'all', label: 'All', count: 3 },
      { key: 'active', label: 'Active', count: 1 },
      { key: 'ended', label: 'Ended', count: 1 },
      { key: 'paused', label: 'Paused', count: 1 },
    ]);
  });

  it('zeros when the list is empty', () => {
    expect(buildRecurringListFilterChips([], '2026-09-02')).toEqual([
      { key: 'all', label: 'All', count: 0 },
      { key: 'active', label: 'Active', count: 0 },
      { key: 'ended', label: 'Ended', count: 0 },
      { key: 'paused', label: 'Paused', count: 0 },
    ]);
  });
});
