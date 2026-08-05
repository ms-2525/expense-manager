import { shouldMountManageSortable } from '@/ui/components/shouldMountManageSortable';

describe('shouldMountManageSortable', () => {
  it('mounts Sortable when there are enough rows (warm handles like other masters)', () => {
    expect(
      shouldMountManageSortable({ itemCount: 2, reorderMinItems: 2 }),
    ).toBe(true);
    expect(
      shouldMountManageSortable({ itemCount: 5, reorderMinItems: 2 }),
    ).toBe(true);
  });

  it('stays static when fewer than reorderMinItems (no cold single-item grids)', () => {
    expect(
      shouldMountManageSortable({ itemCount: 0, reorderMinItems: 2 }),
    ).toBe(false);
    expect(
      shouldMountManageSortable({ itemCount: 1, reorderMinItems: 2 }),
    ).toBe(false);
  });

  it('can detach Sortable on blur so multi-group screens stay cheap on back', () => {
    expect(
      shouldMountManageSortable({
        itemCount: 4,
        reorderMinItems: 2,
        enabled: false,
      }),
    ).toBe(false);
  });
});
