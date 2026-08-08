import {
  assertInvestmentCategoryWrite,
  normalizeCategoryInvestmentFlag,
} from '../investmentCategory';
import { SYSTEM_CATEGORY_NAME } from '../systemCategory';

describe('normalizeCategoryInvestmentFlag', () => {
  it('allows investment only on expense', () => {
    expect(normalizeCategoryInvestmentFlag('expense', true)).toBe(true);
    expect(normalizeCategoryInvestmentFlag('expense', false)).toBe(false);
    expect(normalizeCategoryInvestmentFlag('expense', undefined)).toBe(false);
    expect(normalizeCategoryInvestmentFlag('income', true)).toBe(false);
    expect(normalizeCategoryInvestmentFlag('income', false)).toBe(false);
  });
});

describe('assertInvestmentCategoryWrite', () => {
  it('allows expense + investment', () => {
    expect(() =>
      assertInvestmentCategoryWrite({
        kind: 'expense',
        isInvestment: true,
        name: 'SIP',
        isSystem: false,
      }),
    ).not.toThrow();
  });

  it('blocks income + investment (K2 / expense-only)', () => {
    expect(() =>
      assertInvestmentCategoryWrite({
        kind: 'income',
        isInvestment: true,
        name: 'Salary',
        isSystem: false,
      }),
    ).toThrow(/expense|Investment|Income/i);
  });

  it('blocks system Others as investment (O1)', () => {
    expect(() =>
      assertInvestmentCategoryWrite({
        kind: 'expense',
        isInvestment: true,
        name: SYSTEM_CATEGORY_NAME,
        isSystem: true,
      }),
    ).toThrow(/Others/i);
  });

  it('allows non-Others system false', () => {
    expect(() =>
      assertInvestmentCategoryWrite({
        kind: 'expense',
        isInvestment: true,
        name: 'Food',
        isSystem: false,
      }),
    ).not.toThrow();
  });
});
