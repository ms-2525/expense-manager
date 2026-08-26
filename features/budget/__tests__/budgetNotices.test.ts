import { BudgetConstraintError } from '../domain/assertWrite';
import { budgetWriteNotice } from '../ui/budgetNotices';

describe('budgetWriteNotice', () => {
  it('names leftover rupees for sub cap', () => {
    const copy = budgetWriteNotice(
      new BudgetConstraintError({
        code: 'sub_sum_exceeds_parent',
        leftoverMinor: 300_000,
        parentAmountMinor: 1_500_000,
      }),
      'Groceries',
      '₹',
      'indian',
    );
    expect(copy.message).toContain('Groceries');
    expect(copy.message).toContain('₹');
  });

  it('explains a slice that sits outside the category dates', () => {
    const copy = budgetWriteNotice(
      new BudgetConstraintError({ code: 'sub_dates_outside_parent' }),
      'Groceries',
      '₹',
      'indian',
    );
    expect(copy.title).toMatch(/dates/i);
    expect(copy.message).toContain('Groceries');
  });

  it('explains open-ended overlap without jargon', () => {
    const copy = budgetWriteNotice(
      new BudgetConstraintError({ code: 'overlap_open_ended' }),
      'Groceries',
      '₹',
      'indian',
    );
    expect(copy.message).toMatch(/no end date/i);
  });
});
