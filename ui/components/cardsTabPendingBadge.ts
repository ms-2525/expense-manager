/**
 * Cards tab count chip. Visible text shares `headerIconBadgeText` (99+).
 * Spoken label uses the real count.
 */

import { headerIconBadgeText } from '@/ui/components/headerIconBadge';

export type CardsTabBadgePaint = {
  /** Null hides the circle. */
  text: string | null;
  accessibilityLabel: string;
};

export function cardsTabBadgePaint(
  label: string,
  count: number,
): CardsTabBadgePaint {
  const text = headerIconBadgeText(count);
  return {
    text: text === '' ? null : text,
    accessibilityLabel: cardsTabPendingAccessibilityLabel(label, count),
  };
}

export function cardsTabPendingAccessibilityLabel(
  label: string,
  count: number,
): string {
  if (count <= 0) return label;
  const noun = count === 1 ? 'payment' : 'payments';
  return `${label}, ${count} pending card ${noun}`;
}
