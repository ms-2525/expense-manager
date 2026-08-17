import { moneyPolarityPillTone } from '@/ui/components/MoneyPolarityPill';
import { colors, moneyFlow } from '@/ui/theme/tokens';

describe('moneyPolarityPillTone', () => {
  it('maps plus / minus / zero to income / expense / muted wash', () => {
    expect(moneyPolarityPillTone('positive')).toEqual({
      backgroundColor: moneyFlow.income.soft,
      borderColor: moneyFlow.income.border,
      color: colors.moneyPositive,
    });
    expect(moneyPolarityPillTone('negative')).toEqual({
      backgroundColor: moneyFlow.expense.soft,
      borderColor: moneyFlow.expense.border,
      color: colors.moneyNegative,
    });
    expect(moneyPolarityPillTone('zero')).toEqual({
      backgroundColor: colors.surface,
      borderColor: colors.strokeStrong,
      color: colors.textSoft,
    });
  });
});
