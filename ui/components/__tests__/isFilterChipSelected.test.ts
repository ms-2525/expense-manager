import { isFilterChipSelected } from '../FilterChipStrip';

describe('isFilterChipSelected', () => {
  it('uses the strip selectedKey when a chip has no own selected flag', () => {
    expect(isFilterChipSelected({ key: 'all' }, 'all')).toBe(true);
    expect(isFilterChipSelected({ key: 'active' }, 'all')).toBe(false);
  });

  it('lets a chip selected flag override the strip key', () => {
    expect(
      isFilterChipSelected({ key: 'date', selected: true }, 'account'),
    ).toBe(true);
    expect(
      isFilterChipSelected({ key: 'account', selected: false }, 'account'),
    ).toBe(false);
  });
});
