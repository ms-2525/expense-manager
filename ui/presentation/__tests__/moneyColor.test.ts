import {
  cashbackCaptionColor,
  cashbackValueAccent,
  isGlobalTransferAmountNeutral,
  moneyColor,
  moneyColorRoleForSigned,
  transactionPrimaryAmountColorRole,
} from '../moneyColor';
import { colors } from '@/ui/theme/tokens';

describe('transactionPrimaryAmountColorRole', () => {
  it('expense: spend red, refund green', () => {
    expect(transactionPrimaryAmountColorRole('expense', 62_900)).toBe(
      'negative',
    );
    expect(transactionPrimaryAmountColorRole('expense', -62_900)).toBe(
      'positive',
    );
  });

  it('income: credit green, negative red', () => {
    expect(transactionPrimaryAmountColorRole('income', 10_000)).toBe(
      'positive',
    );
    expect(transactionPrimaryAmountColorRole('income', -10_000)).toBe(
      'negative',
    );
  });

  it('transfer and zero stay neutral', () => {
    expect(transactionPrimaryAmountColorRole('transfer', 5_000)).toBe('zero');
    expect(transactionPrimaryAmountColorRole('expense', 0)).toBe('zero');
  });
});

describe('moneyColorRoleForSigned', () => {
  it('maps sign only', () => {
    expect(moneyColorRoleForSigned(1)).toBe('positive');
    expect(moneyColorRoleForSigned(-1)).toBe('negative');
    expect(moneyColorRoleForSigned(0)).toBe('zero');
  });
});

describe('moneyColor', () => {
  it('maps roles to tokens', () => {
    expect(moneyColor('positive')).toBe(colors.moneyPositive);
    expect(moneyColor('negative')).toBe(colors.moneyNegative);
    expect(moneyColor('zero')).toBe(colors.textPrimary);
  });
});

describe('cashbackCaptionColor', () => {
  it('mutes ₹0 and uses polarity for the rest', () => {
    expect(cashbackCaptionColor(0)).toBe(colors.textMuted);
    expect(cashbackCaptionColor(500)).toBe(colors.moneyPositive);
    expect(cashbackCaptionColor(-500)).toBe(colors.moneyNegative);
  });

  it('builds the SelectField accent from a caption', () => {
    expect(cashbackValueAccent(null)).toBeUndefined();
    expect(cashbackValueAccent({ text: '+₹0.00', minor: 0 })).toEqual({
      text: '+₹0.00',
      color: colors.textMuted,
    });
  });
});

describe('isGlobalTransferAmountNeutral', () => {
  it('only global multi-account transfers are neutral', () => {
    expect(isGlobalTransferAmountNeutral('transfer', 'global')).toBe(true);
    expect(isGlobalTransferAmountNeutral('transfer', 'account')).toBe(false);
    expect(isGlobalTransferAmountNeutral('expense', 'global')).toBe(false);
    expect(isGlobalTransferAmountNeutral('income', 'global')).toBe(false);
  });
});
