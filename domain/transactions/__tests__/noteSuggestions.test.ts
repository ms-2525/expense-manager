import {
  filterNoteSuggestions,
  noteSuggestionMatchRank,
  noteSuggestionsForAboveInputPanel,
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

  it('token-matches like search and dedupes case-insensitively', () => {
    const hits = filterNoteSuggestions('I', past, 1);
    expect(hits.some((h) => h.toLowerCase() === 'ice cream')).toBe(true);
    expect(hits.filter((h) => h.toLowerCase() === 'ice cream')).toHaveLength(1);
    expect(hits.some((h) => h.startsWith('Ice Cream'))).toBe(true);
  });

  it('matches multi-word tokens in any order', () => {
    const hits = filterNoteSuggestions('daily 150', ['150times daily', 'weekly rent'], 1);
    expect(hits).toEqual(['150times daily']);
    expect(filterNoteSuggestions('dia 150', ['150times daily'], 1)).toEqual([]);
  });

  it('trims lead/trail space and collapses spaced variants to one option', () => {
    const notes = [
      'ice cream',
      ' ice cream',
      'ice cream ',
      '   ice cream    ',
      '\tice cream\n',
      'Ice Cream',
      'Natural Ice Cream',
    ];
    const hits = filterNoteSuggestions('ice cream', notes, 1);
    const exact = hits.filter((h) => h.toLowerCase() === 'ice cream');
    expect(exact).toHaveLength(1);
    expect(exact[0]).toBe('ice cream'); // trimmed, first-seen casing among exact keys
    expect(hits).toContain('Natural Ice Cream');
  });

  it('ranks exact and prefix matches before mid-string matches', () => {
    // Order as loaded (newest-first) — deliberately not ranked.
    const notes = [
      'Natural Ice Cream',
      'Corner House Ice Cream',
      'Ice Cream for Mummy Papa',
      'Ice Cream',
      'Natural Ice Cream will Mummy Papa',
      'Ice Cream for Rikij Bhaiya and Habhi',
      'Natural Ice Cream for Ankit Ji and Ritiji',
    ];
    const hits = filterNoteSuggestions('ice cream', notes, 1);

    expect(hits[0]).toBe('Ice Cream');
    expect(hits.slice(0, 3)).toEqual([
      'Ice Cream',
      'Ice Cream for Mummy Papa',
      'Ice Cream for Rikij Bhaiya and Habhi',
    ]);
    // Phrase matches still appear, after prefixes.
    expect(hits).toContain('Natural Ice Cream');
    expect(hits.indexOf('Ice Cream for Mummy Papa')).toBeLessThan(
      hits.indexOf('Natural Ice Cream'),
    );
  });

  it('within the same tier, keeps pastNotes order (recency)', () => {
    const notes = [
      'Ice Cream for A',
      'Ice Cream for B',
      'Natural Ice Cream',
    ];
    const hits = filterNoteSuggestions('ice cream', notes, 1);
    expect(hits.slice(0, 2)).toEqual(['Ice Cream for A', 'Ice Cream for B']);
  });

  it('respects list limit', () => {
    const many = Array.from({ length: 20 }, (_, i) => `Ice item ${i}`);
    expect(filterNoteSuggestions('Ice', many, 1)).toHaveLength(
      NOTE_SUGGESTION_LIST_LIMIT,
    );
  });

  it('limit keeps best matches, not only the first N by recency', () => {
    // Many mid-string matches first (would fill a recency-only list), exact last.
    const many = [
      ...Array.from({ length: 15 }, (_, i) => `Natural Ice Cream ${i}`),
      'Ice Cream',
    ];
    const hits = filterNoteSuggestions('ice cream', many, 1, 10);
    expect(hits[0]).toBe('Ice Cream');
    expect(hits).toHaveLength(10);
  });

  it('default list limit is 10', () => {
    expect(NOTE_SUGGESTION_LIST_LIMIT).toBe(10);
  });
});

describe('noteSuggestionsForAboveInputPanel', () => {
  it('reverses ranked list so best match sits nearest the input', () => {
    const ranked = ['Ice Cream', 'Ice Cream for Mummy', 'Natural Ice Cream'];
    expect(noteSuggestionsForAboveInputPanel(ranked)).toEqual([
      'Natural Ice Cream',
      'Ice Cream for Mummy',
      'Ice Cream',
    ]);
  });

  it('returns empty for empty input', () => {
    expect(noteSuggestionsForAboveInputPanel([])).toEqual([]);
  });
});

describe('noteSuggestionMatchRank', () => {
  it('scores exact > prefix > word-boundary > any-order tokens', () => {
    const q = 'ice cream';
    const exact = noteSuggestionMatchRank(q, 'Ice Cream');
    const prefix = noteSuggestionMatchRank(q, 'Ice Cream for Mummy');
    const word = noteSuggestionMatchRank(q, 'Natural Ice Cream');
    const anyOrder = noteSuggestionMatchRank('cream ice', 'Ice Cream');
    expect(exact).toBeGreaterThan(prefix);
    expect(prefix).toBeGreaterThan(word);
    expect(word).toBeGreaterThan(anyOrder);
    expect(anyOrder).toBeGreaterThan(0);
  });

  it('rejects letter-gap fuzzy that is not a continuous chunk', () => {
    expect(noteSuggestionMatchRank('icecrm', 'Ice Cream')).toBe(0);
  });

  it('returns 0 when no match', () => {
    expect(noteSuggestionMatchRank('pizza', 'Ice Cream')).toBe(0);
  });
});
