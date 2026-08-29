import { formatMoneyMinor, type AmountDisplayFormat } from '@/domain/money';

import type { BudgetConstraintError } from '../domain/assertWrite';

export function budgetWriteNotice(
  error: BudgetConstraintError,
  categoryName: string,
  currencySymbol: string,
  amountFormat: AmountDisplayFormat,
): { title: string; message: string } {
  const leftover =
    error.leftoverMinor != null
      ? formatMoneyMinor(error.leftoverMinor, currencySymbol, amountFormat).text
      : null;
  switch (error.code) {
    case 'amount_not_positive':
      return {
        title: 'Check the amount',
        message: 'Enter an amount greater than zero.',
      };
    case 'end_before_start':
      return {
        title: 'Check the dates',
        message: 'End date cannot be before the start date.',
      };
    case 'overlap_open_ended':
      return {
        title: 'This budget never ends',
        message: `“${categoryName}” already has a budget with no end date for this time box. Set an end date on that card first.`,
      };
    case 'overlap_range':
      return {
        title: 'Dates overlap',
        message: `“${categoryName}” already has a budget for this time box on some of these days.`,
      };
    case 'sub_without_parent':
      return {
        title: 'Need a category budget first',
        message: `Add a “${categoryName}” budget before a sub-category slice.`,
      };
    case 'sub_blank':
      return {
        title: 'Pick a sub-category',
        message: 'Pick a sub-category.',
      };
    case 'sub_dates_outside_parent':
      return {
        title: 'Check the dates',
        message: `Sub-category dates must stay inside the “${categoryName}” start and end.`,
      };
    case 'sub_sum_exceeds_parent':
      return {
        title: 'Not enough leftover',
        message: leftover
          ? `“${categoryName}” has ${leftover} left to allocate.`
          : `This slice is more than “${categoryName}” has left.`,
      };
    case 'parent_below_sub_sum':
      return {
        title: 'Amount is below the slices',
        message: leftover
          ? `“${categoryName}” slices already add up to ${leftover}. Lower a slice first.`
          : `Lower the sub-category amounts before reducing “${categoryName}”.`,
      };
  }
}
