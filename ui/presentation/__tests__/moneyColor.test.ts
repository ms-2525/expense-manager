import {
  isGlobalTransferAmountNeutral,
  moneyColorRoleForSigned,
  transactionPrimaryAmountColorRole,
} from '../moneyColor';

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

describe('isGlobalTransferAmountNeutral', () => {
  it('only global multi-account transfers are neutral', () => {
    expect(isGlobalTransferAmountNeutral('transfer', 'global')).toBe(true);
    expect(isGlobalTransferAmountNeutral('transfer', 'account')).toBe(false);
    expect(isGlobalTransferAmountNeutral('expense', 'global')).toBe(false);
    expect(isGlobalTransferAmountNeutral('income', 'global')).toBe(false);
  });
});
