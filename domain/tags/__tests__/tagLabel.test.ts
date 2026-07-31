import { formatTagLabel, tagNameForStorage } from '../tagLabel';

describe('tagNameForStorage', () => {
  it('trims and strips leading hashes', () => {
    expect(tagNameForStorage('  Personal  ')).toBe('Personal');
    expect(tagNameForStorage('#Work')).toBe('Work');
    expect(tagNameForStorage('##Home')).toBe('Home');
    expect(tagNameForStorage('')).toBe('');
  });
});

describe('formatTagLabel', () => {
  it('prefixes a single hash for display', () => {
    expect(formatTagLabel('Personal')).toBe('#Personal');
    expect(formatTagLabel('#Work')).toBe('#Work');
    expect(formatTagLabel('')).toBe('#');
  });
});
