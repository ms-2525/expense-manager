import {
  cashbackApplyConfirmCopy,
  cashbackApplyDockHint,
  cashbackApplySaveLabel,
  cashbackApplySelectedCountLabel,
} from '../cashbackApplyConfirmCopy';

describe('cashbackApplyConfirmCopy', () => {
  it('names the rate and count', () => {
    const copy = cashbackApplyConfirmCopy({
      percentLabel: '5%',
      selectedCount: 3,
      overwriteCount: 0,
    });
    expect(copy.title).toBe('Apply 5% cashback?');
    expect(copy.details).toEqual([
      { label: 'Rate', value: '5%' },
      { label: 'Transactions', value: '3 spends' },
    ]);
    expect(copy.footnote).toMatch(/Earn/);
  });

  it('warns when some rows already have a different %', () => {
    const copy = cashbackApplyConfirmCopy({
      percentLabel: '5%',
      selectedCount: 1,
      overwriteCount: 1,
    });
    expect(copy.details[1]!.value).toBe('1 spend');
    expect(copy.footnote).toMatch(/already have a different %/);
  });
});

describe('cashbackApplySelectedCountLabel', () => {
  it('names how many spends are ticked', () => {
    expect(cashbackApplySelectedCountLabel(0)).toBe('None selected');
    expect(cashbackApplySelectedCountLabel(1)).toBe('1 selected');
    expect(cashbackApplySelectedCountLabel(3)).toBe('3 selected');
  });
});

describe('cashbackApplySaveLabel', () => {
  it('puts the tick count on Apply', () => {
    expect(cashbackApplySaveLabel(0)).toBe('Apply');
    expect(cashbackApplySaveLabel(1)).toBe('Apply · 1');
    expect(cashbackApplySaveLabel(3)).toBe('Apply · 3');
  });
});

describe('cashbackApplyDockHint', () => {
  it('asks for one account when rates are Account-wise', () => {
    expect(cashbackApplyDockHint('no_account')).toMatch(/Pick one account/);
    expect(cashbackApplyDockHint('no_rates')).toMatch(/no cashback rates/);
    expect(cashbackApplyDockHint('no_selection')).toBeNull();
  });
});
