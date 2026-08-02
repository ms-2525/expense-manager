/**
 * Human labels for recurring patterns (Settings + form).
 */

import {
  prdWeekdayLabel,
  weekdaysFromMask,
  type RecurringPattern,
} from '@/domain/recurring';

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

export const RECURRING_PATTERN_OPTIONS: {
  value: RecurringPattern;
  label: string;
}[] = [
  { value: 'daily', label: 'Daily' },
  { value: 'weekly_once', label: 'Weekly (one day)' },
  { value: 'weekly_multi', label: 'Weekly (multiple days)' },
  { value: 'monthly_once', label: 'Monthly' },
  { value: 'annually_once', label: 'Annually' },
];

export function patternSummary(args: {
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

export const WEEKDAY_OPTIONS = [0, 1, 2, 3, 4, 5, 6].map((d) => ({
  value: String(d),
  label: prdWeekdayLabel(d),
}));

export const MONTH_DAY_OPTIONS = Array.from({ length: 31 }, (_, i) => ({
  value: String(i + 1),
  label: String(i + 1),
}));

export const MONTH_OPTIONS = MONTH_NAMES.map((label, i) => ({
  value: String(i + 1),
  label,
}));
