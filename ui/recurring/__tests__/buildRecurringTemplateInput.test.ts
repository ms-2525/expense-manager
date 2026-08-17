import { buildRecurringTemplateInput } from '@/ui/recurring/buildRecurringTemplateInput';
import type { RecurringTemplateFormValues } from '@/ui/recurring/buildRecurringTemplateInput';

function expenseValues(
  override: Partial<RecurringTemplateFormValues> = {},
): RecurringTemplateFormValues {
  return {
    name: 'Rent',
    type: 'expense',
    accountId: 'acc-1',
    transferToAccountId: null,
    categoryId: 'cat-1',
    subcategoryId: null,
    amount: '15000',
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

describe('buildRecurringTemplateInput tags', () => {
  it('defaults to no tags', () => {
    const input = buildRecurringTemplateInput(expenseValues(), [], 'DD-MM-YYYY', 'indian');
    expect(input.tagIds).toEqual([]);
  });

  it('passes unique tag ids onto the save payload', () => {
    const input = buildRecurringTemplateInput(
      expenseValues({ tagIds: ['tag-a', 'tag-b', 'tag-a'] }),
      [],
      'DD-MM-YYYY',
      'indian',
    );
    expect(input.tagIds).toEqual(['tag-a', 'tag-b']);
  });
});
