import { colors } from '@/ui/theme/tokens';

import {
  budgetParentMenuItems,
  budgetShowsLinkedMark,
} from '../ui/budgetParentMenu';

describe('budgetParentMenuItems', () => {
  it('shows the linked mark only when two or more parent cards share the category', () => {
    expect(budgetShowsLinkedMark(0)).toBe(false);
    expect(budgetShowsLinkedMark(1)).toBe(false);
    expect(budgetShowsLinkedMark(2)).toBe(true);
  });

  it('always offers Add sub-category when the parent can add', () => {
    expect(
      budgetParentMenuItems({ showAdd: true, linkedCount: 1 }),
    ).toEqual([
      {
        action: 'add-sub',
        label: 'Add sub-category',
        icon: {
          name: 'add',
          color: colors.primaryInk,
          backgroundColor: colors.primarySoft,
          borderColor: colors.primaryInk,
        },
      },
    ]);
  });

  it('adds Linked only when two or more parent cards share the category', () => {
    expect(
      budgetParentMenuItems({ showAdd: true, linkedCount: 2 }),
    ).toEqual([
      {
        action: 'add-sub',
        label: 'Add sub-category',
        icon: {
          name: 'add',
          color: colors.primaryInk,
          backgroundColor: colors.primarySoft,
          borderColor: colors.primaryInk,
        },
      },
      {
        action: 'linked',
        label: 'Linked (2)',
        icon: {
          name: 'link-outline',
          color: colors.accentOrange,
          backgroundColor: colors.accentOrangeSoft,
          borderColor: colors.accentOrange,
        },
      },
    ]);
  });

  it('hides both rows when there is nothing to do', () => {
    expect(
      budgetParentMenuItems({ showAdd: false, linkedCount: 1 }),
    ).toEqual([]);
  });

  it('never offers Edit — Edit lives on the % sheet and transaction footer', () => {
    const items = budgetParentMenuItems({ showAdd: true, linkedCount: 2 });
    expect(items.map((item) => item.action)).toEqual(['add-sub', 'linked']);
    expect(items.some((item) => /edit/i.test(item.label))).toBe(false);
  });
});
