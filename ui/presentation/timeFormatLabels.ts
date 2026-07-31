import type { TimeDisplayFormat } from '@/domain/dates/transactionTime';

export const TIME_DISPLAY_FORMAT_LABELS: Record<
  TimeDisplayFormat,
  { title: string; sample: string }
> = {
  '12h': {
    title: '12-hour',
    sample: '2:30 PM',
  },
  '24h': {
    title: '24-hour',
    sample: '14:30',
  },
};
