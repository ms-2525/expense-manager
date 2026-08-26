import { space } from '@/ui/theme/tokens';

/** Same inset as Settings → Subcategories (`y - space[8]`). */
export function budgetLinkedScrollY(
  contentOffsetY: number,
  cardWindowY: number,
  scrollWindowY: number,
): number {
  return Math.max(0, contentOffsetY + (cardWindowY - scrollWindowY) - space[8]);
}
