import {
  analyseSmsMappings,
  type SmsMapping,
  type SmsMappingSourceRow,
} from '../domain';
import {
  buildSmsSuggestionsModel,
  mixedSelectOptions,
  smsFieldView,
  type SmsNameLookup,
} from '../ui/smsSuggestionsModel';

const NAMES: Record<string, string> = {
  food: 'Food',
  delivery: 'Delivery',
  dining: 'Dining',
  subs: 'Subscriptions',
  ott: 'OTT',
  swiggy: 'Swiggy',
  netflix: 'Netflix',
  zomato: 'Zomato',
  irctc: 'IRCTC',
};

const resolveName: SmsNameLookup = (id) => NAMES[id] ?? id;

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

const ROWS: SmsMappingSourceRow[] = [
  row('t1', 'INR 249 paid to SWIGGY via UPI.', {
    categoryId: 'food',
    subcategoryId: 'delivery',
    payeeId: 'swiggy',
  }),
  row('t2', 'Rs.180 debited to swiggy@ybl via UPI.', {
    categoryId: 'food',
    subcategoryId: 'dining',
    payeeId: 'swiggy',
  }),
  row('t3', 'INR 199 spent at NETFLIX on card XX11.', {
    categoryId: 'subs',
    subcategoryId: 'ott',
    payeeId: 'netflix',
  }),
  row('t4', 'INR 199 spent at NETFLIX on card XX11.', {
    categoryId: 'subs',
    subcategoryId: 'ott',
    payeeId: 'netflix',
  }),
  row('t5', 'INR 420 paid to ZOMATO via UPI.', {
    categoryId: 'food',
    subcategoryId: 'delivery',
    payeeId: 'zomato',
  }),
  row('t6', 'INR 310 paid to ZOMATO via UPI.', {
    categoryId: 'food',
    subcategoryId: 'delivery',
    payeeId: 'zomato',
  }),
  row('t7', 'INR 1540 paid to IRCTC via UPI.', {
    categoryId: 'subs',
    payeeId: 'irctc',
  }),
];

function mapping(id: string, match: string): SmsMapping {
  return {
    id,
    match,
    categoryId: null,
    subcategoryId: null,
    payeeId: null,
  };
}

describe('buildSmsSuggestionsModel', () => {
  it('keeps already-mapped words out of the A–Z suggestion list', () => {
    const analysis = analyseSmsMappings({
      rows: ROWS,
      mappings: [mapping('m1', '(swiggy+upi)')],
      minCount: 2,
    });
    const model = buildSmsSuggestionsModel(analysis, resolveName);

    expect(model.mapped.map((entry) => entry.view.word.word)).toContain(
      'swiggy',
    );
    expect(model.suggestions.map((view) => view.word.word)).not.toContain(
      'swiggy',
    );
    expect(model.suggestions.map((view) => view.word.word)).toEqual([
      'netflix',
      'zomato',
    ]);

    const suggested = new Set(
      model.suggestions.map((view) => view.word.word),
    );
    for (const entry of model.mapped) {
      expect(suggested.has(entry.view.word.word)).toBe(false);
    }
  });

  it('reports the summary numbers and below-min words with labels', () => {
    const analysis = analyseSmsMappings({
      rows: ROWS,
      mappings: [],
      minCount: 2,
    });
    const model = buildSmsSuggestionsModel(analysis, resolveName);
    expect(model.scanned).toBe(7);
    expect(model.noMerchantWord).toBe(0);
    expect(model.belowMinCount.map((view) => view.word.word)).toEqual(['irctc']);
    expect(model.belowMinCount[0]?.payee.valueLabel).toBe('IRCTC');
  });

  it('resolves always values for a new suggestion', () => {
    const analysis = analyseSmsMappings({
      rows: [
        ...ROWS,
        row('t8', 'INR 899 spent at AMAZON on card.', {
          categoryId: 'food',
          payeeId: 'zomato',
        }),
        row('t9', 'INR 450 spent at AMAZON on card.', {
          categoryId: 'food',
          payeeId: 'zomato',
        }),
      ],
      mappings: [],
      minCount: 2,
    });
    const model = buildSmsSuggestionsModel(analysis, resolveName);
    const amazon = model.suggestions.find(
      (view) => view.word.word === 'amazon',
    )!;
    expect(amazon.category.status).toBe('always');
    expect(amazon.category.valueLabel).toBe('Food');
    expect(amazon.wouldFill.category).toBe('Food');
    expect(amazon.wouldFill.payee).toBe('Zomato');
  });
});

describe('smsFieldView', () => {
  it('lists mixed entries most-used first and appends the blank bucket', () => {
    const view = smsFieldView(
      {
        status: 'mixed',
        value: null,
        filled: 2,
        blank: 1,
        total: 3,
        entries: [{ value: 'food', count: 2 }],
      },
      resolveName,
    );
    expect(view.mix).toEqual([
      { id: 'food', label: 'Food', count: 2 },
      { id: null, label: '(blank)', count: 1 },
    ]);
  });
});

describe('mixedSelectOptions', () => {
  it('puts analyse values first with counts and never offers blank', () => {
    const view = smsFieldView(
      {
        status: 'mixed',
        value: null,
        filled: 2,
        blank: 1,
        total: 3,
        entries: [{ value: 'food', count: 2 }],
      },
      resolveName,
    );
    const options = mixedSelectOptions(view, [
      { value: 'food', label: '🍔 Food' },
      { value: 'misc', label: 'Misc' },
    ]);
    expect(options).toEqual([
      { value: 'food', label: '🍔 Food (2)' },
      { value: 'misc', label: 'Misc' },
    ]);
  });

  it('returns the plain list when the field is not mixed', () => {
    const options = [{ value: 'food', label: 'Food' }];
    expect(mixedSelectOptions(undefined, options)).toEqual(options);
    expect(
      mixedSelectOptions(
        smsFieldView(
          {
            status: 'always',
            value: 'food',
            filled: 2,
            blank: 0,
            total: 2,
            entries: [{ value: 'food', count: 2 }],
          },
          resolveName,
        ),
        options,
      ),
    ).toEqual(options);
  });
});
