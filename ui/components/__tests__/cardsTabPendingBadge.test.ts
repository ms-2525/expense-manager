import {
  cardsTabBadgePaint,
  cardsTabPendingAccessibilityLabel,
} from '../cardsTabPendingBadge';

describe('cardsTabBadgePaint', () => {
  it.each([
    [0, null, 'Cards'],
    [-1, null, 'Cards'],
    [1, '1', 'Cards, 1 pending card payment'],
    [12, '12', 'Cards, 12 pending card payments'],
    [99, '99', 'Cards, 99 pending card payments'],
    [100, '99+', 'Cards, 100 pending card payments'],
  ] as const)('count %i → text %s', (count, text, accessibilityLabel) => {
    expect(cardsTabBadgePaint('Cards', count)).toEqual({
      text,
      accessibilityLabel,
    });
  });
});

describe('cardsTabPendingAccessibilityLabel', () => {
  it('keeps the tab name when nothing is pending', () => {
    expect(cardsTabPendingAccessibilityLabel('Cards', 0)).toBe('Cards');
  });
});
