import type { RecurringTemplateFormValues } from '@/ui/recurring/buildRecurringTemplateInput';
import { isRecurringTemplateFormDirty } from '@/ui/recurring/recurringTemplateFormDirty';

function values(
  override: Partial<RecurringTemplateFormValues> = {},
): RecurringTemplateFormValues {
  return {
    name: 'Rent',
    type: 'expense',
    accountId: 'acc-1',
    transferToAccountId: null,
    categoryId: 'cat-1',
    subcategoryId: null,
    amount: '5000',
    paymentModeId: null,
    payeeId: null,
    remarks: '',
    cashbackPercent: '',
    pattern: 'monthly_once',
    weeklyWeekday: null,
    weeklyDaysMask: 0,
    monthDay: 1,
    annualMonth: null,
    annualDay: null,
    startDate: '2026-08-01',
    transactionTime: null,
    endDate: null,
    isActive: true,
    tagIds: [],
    ...override,
  };
}

describe('isRecurringTemplateFormDirty', () => {
  it('is clean when values and end-date toggle match baseline', () => {
    const v = values();
    expect(
      isRecurringTemplateFormDirty(
        { values: v, hasEndDate: false },
        { values: v, hasEndDate: false },
      ),
    ).toBe(false);
  });

  it('is dirty when a field changes', () => {
    const baseline = values();
    expect(
      isRecurringTemplateFormDirty(
        { values: values({ name: 'Salary' }), hasEndDate: false },
        { values: baseline, hasEndDate: false },
      ),
    ).toBe(true);
  });

  it('is dirty when the end-date toggle changes', () => {
    const v = values();
    expect(
      isRecurringTemplateFormDirty(
        { values: v, hasEndDate: true },
        { values: v, hasEndDate: false },
      ),
    ).toBe(true);
  });
});
