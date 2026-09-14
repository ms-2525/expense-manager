import { isDescendantResult } from '../KeyboardAwareScroll';

describe('isDescendantResult', () => {
  it('accepts the legacy bridge boolean', () => {
    expect(isDescendantResult(true)).toBe(true);
    expect(isDescendantResult(false)).toBe(false);
  });

  it('unwraps the Fabric [boolean] callback (an array would always be truthy)', () => {
    expect(isDescendantResult([true])).toBe(true);
    expect(isDescendantResult([false])).toBe(false);
    expect(isDescendantResult([])).toBe(false);
  });
});
