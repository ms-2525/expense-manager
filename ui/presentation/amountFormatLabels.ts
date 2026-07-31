import type { AmountDisplayFormat } from '@/domain/money/amountFormat';

export const AMOUNT_DISPLAY_FORMAT_LABELS: Record<
  AmountDisplayFormat,
  { title: string; sample: string }
> = {
  indian: {
    title: 'Indian (lakhs)',
    sample: '12,34,567.89',
  },
  western: {
    title: 'USA / International',
    sample: '1,234,567.89',
  },
  integer: {
    title: 'No comma separator',
    sample: '1234567.89',
  },
};
