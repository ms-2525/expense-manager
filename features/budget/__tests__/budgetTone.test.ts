import { colors } from '@/ui/theme/tokens';

import {
  barColor,
  budgetCountPaint,
  budgetToneBucket,
} from '../ui/budgetTone';

describe('barColor', () => {
  it('uses money green for on-track and cleared, not action blue', () => {
    expect(barColor('under')).toBe(colors.moneyPositive);
    expect(barColor('cleared')).toBe(colors.moneyPositive);
    expect(barColor('under')).not.toBe(colors.primaryInk);
  });

  it('keeps amber close and red over; over-cap uses darker accent red', () => {
    expect(barColor('close')).toBe(colors.btnWarningLabel);
    expect(barColor('over')).toBe(colors.moneyNegative);
    expect(barColor('behind')).toBe(colors.moneyNegative);
    expect(barColor('exceeded')).toBe(colors.accentRed);
    expect(barColor('exceeded')).not.toBe(colors.moneyNegative);
  });
});

describe('budgetCountPaint', () => {
  it('paints the ok pill with success chrome, not primary blue', () => {
    const paint = budgetCountPaint('ok');
    expect(paint.color).toBe(colors.moneyPositive);
    expect(paint.borderColor).toBe(colors.btnSuccessBorder);
    expect(paint.backgroundColor).toBe(colors.btnSuccessBg);
  });
});

describe('budgetToneBucket', () => {
  it('groups under and cleared as ok', () => {
    expect(budgetToneBucket('under')).toBe('ok');
    expect(budgetToneBucket('cleared')).toBe('ok');
    expect(budgetToneBucket('close')).toBe('warning');
    expect(budgetToneBucket('over')).toBe('red');
    expect(budgetToneBucket('exceeded')).toBe('red');
  });
});
