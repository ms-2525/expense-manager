import { colors } from '@/ui/theme/tokens';

import { budgetParentMenuItems } from '../ui/budgetParentMenu';

describe('budgetParentMenuItems', () => {
  it('always offers Add sub-category when the parent can add', () => {
    expect(
      budgetParentMenuItems({ showAdd: true, linkedCount: 1 }),
    ).toEqual([
      {
        action: 'add-sub',
        label: 'Add sub-category',
        icon: {
          name: 'add',
          color: colors.primaryBright,
          backgroundColor: colors.primarySoft,
          borderColor: colors.primaryBright,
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
          color: colors.primaryBright,
          backgroundColor: colors.primarySoft,
          borderColor: colors.primaryBright,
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
});
