import { smsKeywordChipPalette } from '../SmsKeywordChips';
import { colors, moneyFlow } from '@/ui/theme/tokens';

describe('smsKeywordChipPalette', () => {
  it('maps expense / income chips to money tokens (no pastel one-offs)', () => {
    expect(smsKeywordChipPalette.expense).toEqual({
      borderColor: moneyFlow.expense.border,
      backgroundColor: moneyFlow.expense.soft,
      textColor: colors.moneyNegative,
      xColor: colors.moneyNegative,
    });
    expect(smsKeywordChipPalette.income).toEqual({
      borderColor: moneyFlow.income.border,
      backgroundColor: moneyFlow.income.soft,
      textColor: colors.moneyPositive,
      xColor: colors.moneyPositive,
    });
  });
});
