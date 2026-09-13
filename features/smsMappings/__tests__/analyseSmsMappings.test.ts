import {
  analyseSmsMappings,
  extractMerchantWord,
  type SmsMapping,
  type SmsMappingSourceRow,
} from '../domain';

function row(
  transactionId: string,
  body: string,
  labels: Partial<
    Pick<SmsMappingSourceRow, 'categoryId' | 'subcategoryId' | 'payeeId'>
  > = {},
): SmsMappingSourceRow {
  return {
    transactionId,
    body,
    categoryId: labels.categoryId ?? null,
    subcategoryId: labels.subcategoryId ?? null,
    payeeId: labels.payeeId ?? null,
  };
}

function mapping(id: string, match: string): SmsMapping {
  return {
    id,
    match,
    categoryId: null,
    subcategoryId: null,
    payeeId: null,
  };
}

/** Dummy SMS-status rows — real Indian bank shapes. */
const ROWS: SmsMappingSourceRow[] = [
  row('t1', 'INR 249 paid to SWIGGY via UPI. Avl Bal INR 12000.', {
    categoryId: 'food',
    subcategoryId: 'delivery',
    payeeId: 'swiggy',
  }),
  row('t2', 'Rs.180 debited to swiggy@ybl via UPI.', {
    categoryId: 'food',
    subcategoryId: 'delivery',
    payeeId: 'swiggy',
  }),
  row('t3', 'INR 99 paid to SWIGGY BANGALORE via UPI.', {
    categoryId: 'food',
    subcategoryId: 'dining',
    payeeId: 'swiggy',
  }),
  row(
    't4',
    'INR 199 spent at NETFLIX on card XX11.\n[SMS Rcvd: 07 Aug 2026 · 09:00]',
    { categoryId: 'subs', subcategoryId: 'ott', payeeId: 'netflix' },
  ),
  row('t5', 'INR 199 spent at NETFLIX on card XX11.', {
    categoryId: 'subs',
    subcategoryId: 'ott',
    payeeId: 'netflix',
  }),
  row('t6', 'INR 420 paid to ZOMATO via UPI.', {
    categoryId: 'food',
    subcategoryId: 'delivery',
    payeeId: 'zomato',
  }),
  row('t7', 'INR 310 paid to ZOMATO via UPI.', {
    categoryId: 'food',
    subcategoryId: 'delivery',
    payeeId: 'zomato',
  }),
  row('t8', 'INR 899 spent at AMAZON on card.', {
    categoryId: 'shopping',
    subcategoryId: 'online',
    payeeId: 'amazon',
  }),
  row('t9', 'INR 450 spent at AMAZON on card.', {
    payeeId: 'amazon',
  }),
  row('t10', 'INR 1540 paid to IRCTC via UPI.', {
    categoryId: 'travel',
    subcategoryId: 'train',
    payeeId: 'irctc',
  }),
  row('t11', 'INR 500 debited from A/c XX1234 on 07-08-26. Avl Bal INR 12000.', {
    categoryId: 'misc',
  }),
];

describe('extractMerchantWord', () => {
  it('reduces a merchant phrase to its first whole word', () => {
    expect(extractMerchantWord('INR 99 paid to SWIGGY BANGALORE via UPI.')).toBe(
      'swiggy',
    );
    expect(extractMerchantWord('INR 199 spent at NETFLIX on card XX11.')).toBe(
      'netflix',
    );
  });

  it('uses the UPI local-part, not the PSP suffix', () => {
    expect(extractMerchantWord('Rs.180 debited to swiggy@ybl via UPI.')).toBe(
      'swiggy',
    );
    expect(extractMerchantWord('Rs.180 debited to swiggy@okicici via UPI.')).toBe(
      'swiggy',
    );
  });

  it('is null for a generic bank debit with no merchant word', () => {
    expect(
      extractMerchantWord('INR 500 debited from A/c XX1234 on 07-08-26.'),
    ).toBeNull();
  });

  it('is null for blank bodies', () => {
    expect(extractMerchantWord(null)).toBeNull();
    expect(extractMerchantWord('   ')).toBeNull();
  });

  it('ignores the stored SMS footer', () => {
    expect(
      extractMerchantWord(
        'INR 199 spent at NETFLIX on card XX11.\n[SMS Rcvd: 07 Aug 2026 · 09:00]',
      ),
    ).toBe('netflix');
  });
});

describe('analyseSmsMappings — partition', () => {
  it('counts scanned rows and rows with no merchant word', () => {
    const analysis = analyseSmsMappings({ rows: ROWS, mappings: [], minCount: 2 });
    expect(analysis.scanned).toBe(11);
    expect(analysis.noMerchantWord).toBe(1);
  });

  it('groups rows by word across UPI and phrase shapes', () => {
    const analysis = analyseSmsMappings({ rows: ROWS, mappings: [], minCount: 2 });
    const words = analysis.suggestions.map((w) => w.word);
    expect(words).toEqual(['amazon', 'netflix', 'swiggy', 'zomato']);
  });

  it('sorts new suggestions A–Z, not by count', () => {
    const analysis = analyseSmsMappings({ rows: ROWS, mappings: [], minCount: 2 });
    expect(analysis.suggestions.map((w) => w.word)).toEqual([
      'amazon',
      'netflix',
      'swiggy',
      'zomato',
    ]);
    expect(analysis.suggestions[0].count).toBe(2);
    expect(analysis.suggestions[2].count).toBe(3);
  });

  it('keeps words below the min out of new suggestions', () => {
    const analysis = analyseSmsMappings({ rows: ROWS, mappings: [], minCount: 2 });
    expect(analysis.belowMinCount.map((w) => w.word)).toEqual(['irctc']);
    expect(analysis.suggestions).toHaveLength(4);
  });

  it('builds the match text a suggestion would save', () => {
    const analysis = analyseSmsMappings({ rows: ROWS, mappings: [], minCount: 2 });
    const netflix = analysis.suggestions.find((w) => w.word === 'netflix')!;
    expect(netflix.match).toBe('(netflix)');
    expect(netflix.rows.map((r) => r.transactionId)).toEqual(['t4', 't5']);
  });
});

describe('analyseSmsMappings — already mapped', () => {
  it('a word covered by a live mapping is already mapped, never new', () => {
    const analysis = analyseSmsMappings({
      rows: ROWS,
      mappings: [mapping('m1', '(swiggy+upi)')],
      minCount: 2,
    });
    const mapped = analysis.alreadyMapped.find(
      (entry) => entry.word.word === 'swiggy',
    )!;
    expect(mapped.mappings.map((m) => m.id)).toEqual(['m1']);
    expect(analysis.mappedRuleCount).toBe(1);
    expect(analysis.suggestions.map((w) => w.word)).not.toContain('swiggy');
  });

  it('a tighter group of the same word already covers the lone word', () => {
    const analysis = analyseSmsMappings({
      rows: ROWS,
      mappings: [mapping('m1', '(swiggy+neft)')],
      minCount: 2,
    });
    expect(analysis.alreadyMapped.map((entry) => entry.word.word)).toEqual([
      'swiggy',
    ]);
    expect(analysis.suggestions.map((w) => w.word)).not.toContain('swiggy');
  });

  it('a unique group of another word does not cover it', () => {
    const analysis = analyseSmsMappings({
      rows: ROWS,
      mappings: [mapping('m1', '(swiggy+neft)')],
      minCount: 2,
    });
    expect(analysis.suggestions.map((w) => w.word)).toContain('zomato');
  });

  it('already-mapped words appear even below the min count', () => {
    const analysis = analyseSmsMappings({
      rows: ROWS,
      mappings: [mapping('m1', '(irctc)')],
      minCount: 4,
    });
    expect(analysis.alreadyMapped.map((entry) => entry.word.word)).toEqual([
      'irctc',
    ]);
    expect(analysis.belowMinCount.map((w) => w.word)).toEqual([
      'amazon',
      'netflix',
      'swiggy',
      'zomato',
    ]);
    expect(analysis.suggestions).toHaveLength(0);
  });

  it('counts every distinct rule once', () => {
    const analysis = analyseSmsMappings({
      rows: ROWS,
      mappings: [mapping('m1', '(swiggy+upi)'), mapping('m2', '(netflix)')],
      minCount: 2,
    });
    expect(analysis.mappedRuleCount).toBe(2);
    expect(analysis.alreadyMapped.map((entry) => entry.word.word)).toEqual([
      'netflix',
      'swiggy',
    ]);
  });
});

describe('analyseSmsMappings — always vs mixed', () => {
  it('always means 100% the same non-blank value', () => {
    const analysis = analyseSmsMappings({ rows: ROWS, mappings: [], minCount: 2 });
    const netflix = analysis.suggestions.find((w) => w.word === 'netflix')!;
    expect(netflix.category.status).toBe('always');
    expect(netflix.category.value).toBe('subs');
    expect(netflix.wouldFill).toEqual({
      categoryId: 'subs',
      subcategoryId: 'ott',
      payeeId: 'netflix',
    });
  });

  it('a blank breaks always for that field', () => {
    const analysis = analyseSmsMappings({ rows: ROWS, mappings: [], minCount: 2 });
    const amazon = analysis.suggestions.find((w) => w.word === 'amazon')!;
    expect(amazon.category.status).toBe('mixed');
    expect(amazon.category.entries).toEqual([
      { value: 'shopping', count: 1 },
    ]);
    expect(amazon.category.blank).toBe(1);
    expect(amazon.wouldFill.categoryId).toBeNull();
    expect(amazon.wouldFill.payeeId).toBe('amazon');
  });

  it('subcategory is only always when category is also always', () => {
    const analysis = analyseSmsMappings({ rows: ROWS, mappings: [], minCount: 2 });
    const amazon = analysis.suggestions.find((w) => w.word === 'amazon')!;
    expect(amazon.subcategory.status).toBe('mixed');
    expect(amazon.wouldFill.subcategoryId).toBeNull();
  });

  it('does not mark subcategory always when category is mixed', () => {
    const rows = [
      row('a', 'INR 99 paid to SWIGGY via UPI.', {
        categoryId: 'food',
        subcategoryId: 'delivery',
      }),
      row('b', 'INR 99 paid to SWIGGY via UPI.', {
        categoryId: 'misc',
        subcategoryId: 'delivery',
      }),
    ];
    const analysis = analyseSmsMappings({ rows, mappings: [], minCount: 2 });
    const swiggy = analysis.suggestions[0]!;
    expect(swiggy.category.status).toBe('mixed');
    expect(swiggy.subcategory.status).toBe('mixed');
    expect(swiggy.subcategory.value).toBeNull();
    expect(swiggy.subcategory.entries).toEqual([
      { value: 'delivery', count: 2 },
    ]);
    expect(swiggy.wouldFill.subcategoryId).toBeNull();
  });

  it('reports mixed entries most-used first', () => {
    const rows = [
      row('a', 'INR 99 paid to SWIGGY via UPI.', { categoryId: 'food' }),
      row('b', 'INR 99 paid to SWIGGY via UPI.', { categoryId: 'food' }),
      row('c', 'INR 99 paid to SWIGGY via UPI.', { categoryId: 'misc' }),
    ];
    const analysis = analyseSmsMappings({ rows, mappings: [], minCount: 2 });
    expect(analysis.suggestions[0].category.entries).toEqual([
      { value: 'food', count: 2 },
      { value: 'misc', count: 1 },
    ]);
  });
});
