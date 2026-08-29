import {
  budgetGrainChipTone,
  worstBudgetChipTone,
} from '../ui/budgetGrainChipTone';

describe('budgetGrainChipTone', () => {
  it('maps on-track and cleared to green', () => {
    expect(budgetGrainChipTone('under')).toBe('green');
    expect(budgetGrainChipTone('cleared')).toBe('green');
    expect(budgetGrainChipTone(null)).toBe('green');
  });

  it('maps close to amber', () => {
    expect(budgetGrainChipTone('close')).toBe('amber');
  });

  it('maps over / behind to dark pink; exceeded to hot red', () => {
    expect(budgetGrainChipTone('over')).toBe('pink');
    expect(budgetGrainChipTone('behind')).toBe('pink');
    expect(budgetGrainChipTone('exceeded')).toBe('hotRed');
  });
});

describe('worstBudgetChipTone', () => {
  it('uses hot red when any time bucket is over cap', () => {
    expect(worstBudgetChipTone(['under', 'exceeded'])).toBe('hotRed');
    expect(worstBudgetChipTone(['close', 'over'])).toBe('pink');
  });

  it('uses dark pink when the hottest bucket is 91–100%', () => {
    expect(worstBudgetChipTone(['under', 'over'])).toBe('pink');
  });

  it('uses amber when the hottest bucket is close', () => {
    expect(worstBudgetChipTone(['under', 'close', null])).toBe('amber');
  });

  it('stays green when every bucket is on track', () => {
    expect(worstBudgetChipTone(['under', 'cleared'])).toBe('green');
    expect(worstBudgetChipTone([])).toBe('green');
  });
});
