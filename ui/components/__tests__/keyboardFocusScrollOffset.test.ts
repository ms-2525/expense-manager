import { keyboardFocusScrollOffset } from '@/ui/components/KeyboardAwareScroll';

describe('keyboardFocusScrollOffset', () => {
  it('sums base offsets with below-input clearance', () => {
    expect(keyboardFocusScrollOffset(75, 120, 0)).toBe(195);
    expect(keyboardFocusScrollOffset(75, 120, 240)).toBe(435);
  });
});
