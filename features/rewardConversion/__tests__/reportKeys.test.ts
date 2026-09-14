/**
 * By-rate subtitle / matrix sublabel strings + pair equality. `domain/**` never
 * imports these — UI hosts do.
 */

import {
  cashbackByRateSubtitle,
  cashbackRatesCellSublabel,
  sameCashbackRatePair,
} from '../domain/reportKeys';

describe('cashbackByRateSubtitle', () => {
  it('stacks the point value and effective rate', () => {
    expect(cashbackByRateSubtitle(500, 25)).toBe(
      '1 pt = ₹0.25 · effective 1.25%',
    );
    expect(cashbackByRateSubtitle(500, 50)).toBe(
      '1 pt = ₹0.50 · effective 2.5%',
    );
    expect(cashbackByRateSubtitle(175, 25)).toBe(
      '1 pt = ₹0.25 · effective 0.44%',
    );
  });

  it('stays null at neutral ₹1.00, 0%, and no rate', () => {
    expect(cashbackByRateSubtitle(500, 100)).toBeNull();
    expect(cashbackByRateSubtitle(500, null)).toBeNull();
    expect(cashbackByRateSubtitle(500, undefined)).toBeNull();
    expect(cashbackByRateSubtitle(0, 25)).toBeNull();
    expect(cashbackByRateSubtitle(null, 25)).toBeNull();
  });
});

describe('cashbackRatesCellSublabel', () => {
  it('reads value → effective', () => {
    expect(cashbackRatesCellSublabel(500, 25)).toBe('₹0.25 → 1.25%');
    expect(cashbackRatesCellSublabel(500, 50)).toBe('₹0.50 → 2.5%');
  });

  it('stays null at neutral ₹1.00, 0%, and no rate', () => {
    expect(cashbackRatesCellSublabel(500, 100)).toBeNull();
    expect(cashbackRatesCellSublabel(500, null)).toBeNull();
    expect(cashbackRatesCellSublabel(0, 25)).toBeNull();
    expect(cashbackRatesCellSublabel(null, 25)).toBeNull();
  });
});

describe('sameCashbackRatePair', () => {
  it('equals only on the same % + resolved point value', () => {
    expect(
      sameCashbackRatePair(
        { percentBp: 500, rewardPointValuePaise: 25 },
        { percentBp: 500, rewardPointValuePaise: 25 },
      ),
    ).toBe(true);
    expect(
      sameCashbackRatePair(
        { percentBp: 500, rewardPointValuePaise: 25 },
        { percentBp: 500, rewardPointValuePaise: 50 },
      ),
    ).toBe(false);
    expect(
      sameCashbackRatePair(
        { percentBp: 500, rewardPointValuePaise: 25 },
        { percentBp: 100, rewardPointValuePaise: 25 },
      ),
    ).toBe(false);
  });

  it('keeps the no-rate bucket a single key', () => {
    expect(sameCashbackRatePair('none', 'none')).toBe(true);
    expect(
      sameCashbackRatePair(
        { percentBp: 500, rewardPointValuePaise: 25 },
        'none',
      ),
    ).toBe(false);
  });
});
