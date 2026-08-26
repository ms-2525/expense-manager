import { space } from '@/ui/theme/tokens';

import { budgetLinkedScrollY } from '../ui/budgetLinkedScroll';

describe('budgetLinkedScrollY', () => {
  it('uses the Subcategories inset (space[8])', () => {
    expect(budgetLinkedScrollY(0, 120, 40)).toBe(120 - 40 - space[8]);
  });

  it('adds the current scroll offset for nested cards', () => {
    expect(budgetLinkedScrollY(200, 80, 40)).toBe(200 + 80 - 40 - space[8]);
  });

  it('does not scroll above 0', () => {
    expect(budgetLinkedScrollY(0, 20, 40)).toBe(0);
  });
});
