/**
 * Human labels for recurring patterns (Settings + form).
 */

import {
  prdWeekdayLabel,
  recurringPatternSummary,
  recurringPatternTitle,
  RECURRING_PATTERNS,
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
}[] = RECURRING_PATTERNS.map((value) => ({
  value,
  label: recurringPatternTitle(value),
}));

export const patternSummary = recurringPatternSummary;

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
