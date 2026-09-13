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

  it('maps date chips to the ledger-dates purple (not currency blue)', () => {
    expect(smsKeywordChipPalette.date).toEqual({
      borderColor: colors.purpleA40,
      backgroundColor: colors.accentPurpleSoft,
      textColor: colors.accentPurple,
      xColor: colors.accentPurple,
    });
  });
});
