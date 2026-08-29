import { colors } from '@/ui/theme/tokens';

import {
  barColor,
  budgetCountPaint,
  budgetGrainCountPaint,
  budgetToneBucket,
} from '../ui/budgetTone';

describe('barColor', () => {
  it('uses money green for on-track and cleared, not action blue', () => {
    expect(barColor('under')).toBe(colors.moneyPositive);
    expect(barColor('cleared')).toBe(colors.moneyPositive);
    expect(barColor('under')).not.toBe(colors.primaryInk);
  });

  it('keeps amber close; dark pink for 91–100%; over-cap uses accent red', () => {
    expect(barColor('close')).toBe(colors.btnWarningLabel);
    expect(barColor('over')).toBe(colors.budgetOverPink);
    expect(barColor('behind')).toBe(colors.budgetOverPink);
    expect(barColor('exceeded')).toBe(colors.accentRed);
    expect(barColor('over')).not.toBe(colors.moneyNegative);
    expect(barColor('exceeded')).not.toBe(colors.budgetOverPink);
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
    expect(budgetToneBucket('exceeded')).toBe('exceeded');
  });
});

describe('budgetCountPaint red', () => {
  it('uses light pink label and border like green ok pills', () => {
    const paint = budgetCountPaint('red');
    expect(paint.color).toBe(colors.budgetOverPinkLight);
    expect(paint.borderColor).toBe(colors.btnBudgetOverPinkBorder);
    expect(paint.backgroundColor).toBe(colors.btnBudgetOverPinkBg);
  });
});

describe('budgetGrainCountPaint', () => {
  it('matches budgetCountPaint on time-box counts', () => {
    expect(budgetGrainCountPaint('red')).toEqual(budgetCountPaint('red'));
    expect(budgetGrainCountPaint('exceeded')).toEqual(
      budgetCountPaint('exceeded'),
    );
  });
});

describe('budgetCountPaint exceeded', () => {
  it('uses light red label and border like green ok pills', () => {
    const paint = budgetCountPaint('exceeded');
    expect(paint.color).toBe(colors.budgetExceededLight);
    expect(paint.borderColor).toBe(colors.btnBudgetExceededBorder);
    expect(paint.backgroundColor).toBe(colors.btnBudgetExceededBg);
  });
});
