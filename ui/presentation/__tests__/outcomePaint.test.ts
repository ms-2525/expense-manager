import { colors, moneyFlow } from '@/ui/theme/tokens';

import {
  outcomeTitleColor,
  outcomeWash,
} from '@/ui/presentation/outcomePaint';

describe('outcomePaint', () => {
  it('washes success green and fail red (same tokens as income / expense)', () => {
    expect(outcomeWash('success')).toBe(moneyFlow.income.screenTint);
    expect(outcomeWash('failed')).toBe(moneyFlow.expense.screenTint);
  });

  it('colors the outcome title with the matching polarity', () => {
    expect(outcomeTitleColor('success')).toBe(colors.moneyPositive);
    expect(outcomeTitleColor('failed')).toBe(colors.moneyNegative);
  });
});
