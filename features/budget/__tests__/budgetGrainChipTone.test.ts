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

  it('maps over / behind / exceeded to red', () => {
    expect(budgetGrainChipTone('over')).toBe('red');
    expect(budgetGrainChipTone('behind')).toBe('red');
    expect(budgetGrainChipTone('exceeded')).toBe('red');
  });
});

describe('worstBudgetChipTone', () => {
  it('uses red when any time bucket is over, even if another is green', () => {
    expect(worstBudgetChipTone(['under', 'exceeded'])).toBe('red');
    expect(worstBudgetChipTone(['close', 'over'])).toBe('red');
  });

  it('uses amber when the hottest bucket is close', () => {
    expect(worstBudgetChipTone(['under', 'close', null])).toBe('amber');
  });

  it('stays green when every bucket is on track', () => {
    expect(worstBudgetChipTone(['under', 'cleared'])).toBe('green');
    expect(worstBudgetChipTone([])).toBe('green');
  });
});
