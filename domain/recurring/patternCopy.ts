/**
 * Human recurring-pattern copy. Shared by Settings list and Excel export.
 * Keep labels in sync with the form options.
 */

import {
  prdWeekdayLabel,
  weekdaysFromMask,
  type RecurringPattern,
} from './patterns';

const MONTH_NAMES = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
] as const;

export function recurringPatternTitle(pattern: RecurringPattern): string {
  switch (pattern) {
    case 'daily':
      return 'Daily';
    case 'weekly_once':
      return 'Weekly (one day)';
    case 'weekly_multi':
      return 'Weekly (multiple days)';
    case 'monthly_once':
      return 'Monthly';
    case 'annually_once':
      return 'Annually';
  }
}

export function recurringPatternSummary(args: {
  pattern: RecurringPattern;
  weeklyWeekday?: number | null;
  weeklyDaysMask?: number | null;
  monthDay?: number | null;
  annualMonth?: number | null;
  annualDay?: number | null;
}): string {
  switch (args.pattern) {
    case 'daily':
      return 'Every day';
    case 'weekly_once': {
      const d = args.weeklyWeekday;
      if (d == null) return 'Weekly';
      return `Every ${prdWeekdayLabel(d)}`;
    }
    case 'weekly_multi': {
      const days = weekdaysFromMask(args.weeklyDaysMask ?? 0);
      if (days.length === 0) return 'Weekly (days)';
      return days.map(prdWeekdayLabel).join(', ');
    }
    case 'monthly_once': {
      const day = args.monthDay;
      if (day == null) return 'Monthly';
      return `Monthly on day ${day}`;
    }
    case 'annually_once': {
      const m = args.annualMonth;
      const d = args.annualDay;
      if (m == null || d == null) return 'Annually';
      const mon = MONTH_NAMES[m - 1] ?? String(m);
      return `Every ${mon} ${d}`;
    }
    default:
      return 'Recurring';
  }
}
