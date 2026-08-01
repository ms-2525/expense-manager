import { DEFAULT_FY_START_MONTH } from '@/domain/dates';

const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
] as const;

export function fyStartMonthLabel(month: number): string {
  const m = Math.min(
    12,
    Math.max(1, Math.trunc(month) || DEFAULT_FY_START_MONTH),
  );
  return MONTH_NAMES[m - 1] ?? 'April';
}

export function fyStartMonthOptions(): {
  month: number;
  title: string;
}[] {
  return MONTH_NAMES.map((title, index) => ({
    month: index + 1,
    title,
  }));
}
