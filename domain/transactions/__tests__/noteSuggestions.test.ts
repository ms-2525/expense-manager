import {
  filterNoteSuggestions,
  NOTE_SUGGESTION_LIST_LIMIT,
} from '../noteSuggestions';

describe('filterNoteSuggestions', () => {
  const past = [
    'Ice Cream [bigbasket]',
    'Ice Cream For Mummy And Papa',
    'Groceries weekly',
    'ice cream',
  ];

  it('returns empty until minChars', () => {
    expect(filterNoteSuggestions('', past, 1)).toEqual([]);
    expect(filterNoteSuggestions('I', past, 2)).toEqual([]);
  });

  it('fuzzy-matches like search and dedupes case-insensitively', () => {
    const hits = filterNoteSuggestions('I', past, 1);
    expect(hits[0]).toBe('Ice Cream [bigbasket]');
    expect(hits.some((h) => h.toLowerCase() === 'ice cream')).toBe(true);
    expect(hits.filter((h) => h.toLowerCase() === 'ice cream')).toHaveLength(1);
  });

  it('respects list limit', () => {
    const many = Array.from({ length: 20 }, (_, i) => `Ice item ${i}`);
    expect(filterNoteSuggestions('Ice', many, 1)).toHaveLength(
      NOTE_SUGGESTION_LIST_LIMIT,
    );
  });
});
