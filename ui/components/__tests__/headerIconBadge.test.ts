import { headerIconBadgeText } from '../headerIconBadge';

describe('headerIconBadgeText', () => {
  it('hides non-positive counts', () => {
    expect(headerIconBadgeText(0)).toBe('');
    expect(headerIconBadgeText(-1)).toBe('');
  });

  it('caps at the given max', () => {
    expect(headerIconBadgeText(3)).toBe('3');
    expect(headerIconBadgeText(9, 9)).toBe('9');
    expect(headerIconBadgeText(10, 9)).toBe('9+');
    expect(headerIconBadgeText(100)).toBe('99+');
  });
});
