import {
  MATCH_FORMAT_ERROR,
  applyMappingsToBody,
  bodyHasTerm,
  findOverlappingMapping,
  formatMatchExpression,
  matchExpressionsOverlap,
  matchGroupsOverlap,
  matchingGroupSize,
  overlapErrorMessage,
  parseMatchExpression,
  pickWinningMapping,
  type SmsMapping,
} from '../domain';

function mapping(
  id: string,
  match: string,
  labels?: Partial<
    Pick<SmsMapping, 'categoryId' | 'subcategoryId' | 'payeeId'>
  >,
): SmsMapping {
  return {
    id,
    match,
    categoryId: labels?.categoryId ?? null,
    subcategoryId: labels?.subcategoryId ?? null,
    payeeId: labels?.payeeId ?? null,
  };
}

describe('parseMatchExpression', () => {
  it('parses groups, plus for AND, comma for OR', () => {
    const parsed = parseMatchExpression('(swiggy+upi), (zomato)');
    expect(parsed.ok).toBe(true);
    expect(parsed.groups).toEqual([['swiggy', 'upi'], ['zomato']]);
  });

  it('lowercases terms so capitals do not matter', () => {
    const parsed = parseMatchExpression('(SWIGGY+UPI)');
    expect(parsed.ok).toBe(true);
    expect(parsed.groups).toEqual([['swiggy', 'upi']]);
  });

  it('allows dots, dashes, underscores and @ inside a term', () => {
    const parsed = parseMatchExpression('(swiggy.instamart-blr_v2@ybl)');
    expect(parsed.ok).toBe(true);
    expect(parsed.groups).toEqual([['swiggy.instamart-blr_v2@ybl']]);
  });

  it('keeps a single token like the prototype (trimmed)', () => {
    const parsed = parseMatchExpression('  (swiggy)  ');
    expect(parsed.ok).toBe(true);
    expect(parsed.groups).toEqual([['swiggy']]);
  });

  it.each([
    ['missing brackets', 'swiggy+upi'],
    ['empty text', ''],
    ['empty group', '()'],
    ['dangling plus', '(swiggy+)'],
    ['leading junk', 'word (swiggy)'],
    ['trailing junk', '(swiggy), junk'],
    ['two groups without an explicit comma', '(swiggy) (zomato)'],
    ['space inside a term', '(swiggy+upi tag)'],
    ['unclosed group', '(swiggy+upi), (zomato'],
  ])('fails with the format error: %s', (_label, raw) => {
    const parsed = parseMatchExpression(raw);
    expect(parsed.ok).toBe(false);
    expect(parsed.error).toBe(MATCH_FORMAT_ERROR);
    expect(parsed.groups).toEqual([]);
  });

  it('formats back to match text', () => {
    expect(formatMatchExpression([['swiggy', 'upi'], ['zomato']])).toBe(
      '(swiggy+upi), (zomato)',
    );
  });
});

describe('whole-token matching', () => {
  it('AND: (swiggy+upi) needs every term', () => {
    expect(
      matchingGroupSize(
        parseMatchExpression('(swiggy+upi)'),
        'INR 249 paid to SWIGGY via UPI. Avl Bal INR 9000.',
      ),
    ).toBe(2);
    expect(
      matchingGroupSize(
        parseMatchExpression('(swiggy+upi)'),
        'INR 1500 NEFT to SWIGGY INSTAMART.',
      ),
    ).toBe(0);
  });

  it('OR: any group is enough', () => {
    const parsed = parseMatchExpression('(swiggy+upi), (zomato)');
    expect(matchingGroupSize(parsed, 'INR 420 paid to ZOMATO via UPI.')).toBe(1);
    expect(
      matchingGroupSize(parsed, 'INR 249 paid to SWIGGY via UPI. Avl Bal INR 9.'),
    ).toBe(2);
    expect(matchingGroupSize(parsed, 'INR 500 debited from A/c XX12.')).toBe(0);
  });

  it('ignores capitals and matches whole tokens anywhere in the body', () => {
    expect(bodyHasTerm('INR 99 paid to SWIGGY BANGALORE via UPI.', 'swiggy')).toBe(
      true,
    );
    expect(bodyHasTerm('Rs.180 debited to swiggy@ybl via UPI.', 'swiggy')).toBe(
      true,
    );
  });

  it('does not match inside a longer token', () => {
    expect(bodyHasTerm('INR 99 paid to SWIGGYBANGALORE.', 'swiggy')).toBe(false);
    expect(bodyHasTerm('INR 99 paid to MYSWIGGY.', 'swiggy')).toBe(false);
  });

  it('ignores invalid parse results', () => {
    expect(matchingGroupSize(parseMatchExpression('swiggy'), 'SWIGGY')).toBe(0);
  });
});

describe('overlap', () => {
  it('a lone group overlaps a tighter group both ways', () => {
    const lone = ['swiggy'];
    const tight = ['swiggy', 'upi'];
    expect(matchGroupsOverlap(lone, tight)).toBe(true);
    expect(matchGroupsOverlap(tight, lone)).toBe(true);
    expect(
      matchExpressionsOverlap(
        parseMatchExpression('(swiggy)'),
        parseMatchExpression('(swiggy+upi)'),
      ),
    ).toBe(true);
    expect(
      matchExpressionsOverlap(
        parseMatchExpression('(swiggy+upi)'),
        parseMatchExpression('(swiggy)'),
      ),
    ).toBe(true);
  });

  it('identical groups overlap', () => {
    expect(
      matchExpressionsOverlap(
        parseMatchExpression('(swiggy)'),
        parseMatchExpression('(swiggy)'),
      ),
    ).toBe(true);
  });

  it('unique groups of the same word do not overlap', () => {
    expect(
      matchExpressionsOverlap(
        parseMatchExpression('(swiggy+upi)'),
        parseMatchExpression('(swiggy+neft)'),
      ),
    ).toBe(false);
  });

  it('overlap checks every group pair', () => {
    expect(
      matchExpressionsOverlap(
        parseMatchExpression('(swiggy), (zomato)'),
        parseMatchExpression('(zomato+upi)'),
      ),
    ).toBe(true);
  });

  it('an invalid expression never overlaps', () => {
    expect(
      matchExpressionsOverlap(
        parseMatchExpression('swiggy'),
        parseMatchExpression('(swiggy)'),
      ),
    ).toBe(false);
  });
});

describe('findOverlappingMapping', () => {
  const live = [
    mapping('m1', '(swiggy+upi)'),
    mapping('m2', '(zomato)'),
  ];

  it('returns the conflicting live mapping', () => {
    expect(findOverlappingMapping('(swiggy)', live)?.id).toBe('m1');
    expect(findOverlappingMapping('(zomato+upi)', live)?.id).toBe('m2');
  });

  it('does not conflict with an unrelated group', () => {
    expect(findOverlappingMapping('(swiggy+neft)', live)).toBeNull();
  });

  it('does not conflict with itself while editing', () => {
    expect(findOverlappingMapping('(zomato)', live, 'm2')).toBeNull();
    expect(findOverlappingMapping('(swiggy+upi)', live, 'm1')).toBeNull();
  });

  it('is null for invalid match text', () => {
    expect(findOverlappingMapping('swiggy', live)).toBeNull();
  });

  it('builds a short error that names the live mapping', () => {
    const conflict = findOverlappingMapping('(swiggy)', live)!;
    const message = overlapErrorMessage(conflict);
    expect(message).toContain('(swiggy+upi)');
    expect(message).toContain('(swiggy+neft)');
  });
});

describe('pickWinningMapping / applyMappingsToBody', () => {
  it('the matching group with the most terms wins', () => {
    const mappings = [
      mapping('broad', '(swiggy)', { categoryId: 'food' }),
      mapping('tight', '(swiggy+upi)', { categoryId: 'food-upi' }),
    ];
    const body = 'INR 249 paid to SWIGGY via UPI. Avl Bal INR 9000.';
    expect(pickWinningMapping(mappings, body)?.id).toBe('tight');
    expect(applyMappingsToBody(mappings, body).fill.categoryId).toBe('food-upi');
  });

  it('unique groups of the same word each win their own body', () => {
    const mappings = [
      mapping('upi', '(swiggy+upi)', { categoryId: 'upi-cat' }),
      mapping('neft', '(swiggy+neft)', { categoryId: 'neft-cat' }),
    ];
    expect(pickWinningMapping(mappings, 'NEFT to SWIGGY INSTAMART')?.id).toBe(
      'neft',
    );
    expect(pickWinningMapping(mappings, 'paid to SWIGGY via UPI')?.id).toBe('upi');
  });

  it('no match gives an empty fill', () => {
    const result = applyMappingsToBody(
      [mapping('m1', '(swiggy+upi)', { categoryId: 'food' })],
      'INR 500 debited from A/c XX12.',
    );
    expect(result.mapping).toBeNull();
    expect(result.fill).toEqual({
      categoryId: null,
      subcategoryId: null,
      payeeId: null,
    });
  });

  it('fills only the fields set on the winning mapping', () => {
    const result = applyMappingsToBody(
      [mapping('m1', '(zomato)', { payeeId: 'zomato' })],
      'INR 420 paid to ZOMATO via UPI.',
    );
    expect(result.mapping?.id).toBe('m1');
    expect(result.fill).toEqual({
      categoryId: null,
      subcategoryId: null,
      payeeId: 'zomato',
    });
  });

  it('fills category, subcategory and payee together when all are set', () => {
    const result = applyMappingsToBody(
      [
        mapping('m1', '(netflix)', {
          categoryId: 'subs',
          subcategoryId: 'ott',
          payeeId: 'netflix',
        }),
      ],
      'INR 199 spent at NETFLIX on card XX11.',
    );
    expect(result.fill).toEqual({
      categoryId: 'subs',
      subcategoryId: 'ott',
      payeeId: 'netflix',
    });
  });

  it('never fills a dangling subcategory without a category', () => {
    const result = applyMappingsToBody(
      [mapping('m1', '(netflix)', { subcategoryId: 'ott' })],
      'INR 199 spent at NETFLIX on card XX11.',
    );
    expect(result.fill.subcategoryId).toBeNull();
  });

  it('transfers stay unfilled even when a mapping matches', () => {
    const result = applyMappingsToBody(
      [mapping('m1', '(swiggy+upi)', { categoryId: 'food' })],
      'INR 249 paid to SWIGGY via UPI.',
      { isTransfer: true },
    );
    expect(result.mapping).toBeNull();
    expect(result.fill).toEqual({
      categoryId: null,
      subcategoryId: null,
      payeeId: null,
    });
  });
});
