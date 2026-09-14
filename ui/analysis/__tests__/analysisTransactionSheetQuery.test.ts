import type { AnalysisLine } from '@/domain/analysis';

import {
  analysisHubSheetSubtitle,
  analysisLinesForSheetQuery,
  analysisMatrixSheetSubtitle,
  analysisSheetPaintFromQuery,
  type AnalysisTransactionSheetLineCtx,
  type AnalysisTransactionSheetQuery,
} from '../analysisTransactionSheetQuery';

function line(overrides: Partial<AnalysisLine> = {}): AnalysisLine {
  return {
    transactionId: 'tx1',
    transactionDate: '2026-08-10',
    type: 'expense',
    amountMinor: 1000,
    accountId: 'a1',
    accountName: 'HDFC',
    accountIcon: null,
    accountType: 'Bank',
    accountArchived: false,
    counterAccountId: null,
    counterAccountName: null,
    counterAccountIcon: null,
    counterAccountType: null,
    counterAccountArchived: false,
    categoryId: 'c1',
    categoryName: 'Food',
    categoryIcon: '🍽',
    categoryIsInvestment: false,
    subcategoryId: 's1',
    subcategoryName: 'Lunch',
    subcategoryIcon: null,
    paymentModeId: null,
    paymentModeName: null,
    payeeId: null,
    payeeName: null,
    tagIds: [],
    tagNames: [],
    remarks: null,
    isLinked: false,
    isReconciled: false,
    cashbackPercentBp: 0,
    rewardPointValuePaise: 100,
    status: 'manual',
    hasAttachment: false,
    ...overrides,
  };
}

const categoryQuery: AnalysisTransactionSheetQuery = {
  kind: 'category-period',
  title: 'Food · Lunch',
  subtitle: 'expense · Aug · HDFC · by amount',
  categoryId: 'c1',
  subcategoryId: 's1',
  startIso: '2026-08-01',
  endIso: '2026-08-31',
  flow: 'expense',
  lineSource: 'scoped',
};

function ctx(
  lines: AnalysisLine[],
  extra?: Partial<AnalysisTransactionSheetLineCtx>,
): AnalysisTransactionSheetLineCtx {
  return {
    scopedLines: lines,
    allLines: lines,
    calendarLines: lines,
    focusAccountId: null,
    accountId: null,
    ...extra,
  };
}

describe('analysisLinesForSheetQuery', () => {
  it('returns [] when there is no tap', () => {
    expect(analysisLinesForSheetQuery(null, ctx([]))).toEqual([]);
  });

  it('rebuilds with the new amount after an edit', () => {
    const before = [line({ amountMinor: 1000 })];
    const after = [line({ amountMinor: 2500 })];
    expect(
      analysisLinesForSheetQuery(categoryQuery, ctx(before))[0]?.amountMinor,
    ).toBe(1000);
    expect(
      analysisLinesForSheetQuery(categoryQuery, ctx(after))[0]?.amountMinor,
    ).toBe(2500);
  });

  it('drops a row whose date left the period', () => {
    const after = [line({ transactionDate: '2026-07-15' })];
    expect(analysisLinesForSheetQuery(categoryQuery, ctx(after))).toEqual([]);
  });

  it('drops a row whose category no longer matches', () => {
    const after = [line({ categoryId: 'c-other' })];
    expect(analysisLinesForSheetQuery(categoryQuery, ctx(after))).toEqual([]);
  });

  it('drops a deleted row', () => {
    const before = [
      line({ transactionId: 'keep', amountMinor: 800 }),
      line({ transactionId: 'gone', amountMinor: 400 }),
    ];
    const after = [line({ transactionId: 'keep', amountMinor: 800 })];
    expect(
      analysisLinesForSheetQuery(categoryQuery, ctx(before)).map(
        (l) => l.transactionId,
      ),
    ).toEqual(['keep', 'gone']);
    expect(
      analysisLinesForSheetQuery(categoryQuery, ctx(after)).map(
        (l) => l.transactionId,
      ),
    ).toEqual(['keep']);
  });

  it('scoped source does not pick extra rows from allLines', () => {
    const inScope = line({ transactionId: 'in', amountMinor: 900 });
    const onlyInAll = line({ transactionId: 'out', amountMinor: 5000 });
    const ids = analysisLinesForSheetQuery(
      categoryQuery,
      ctx([inScope], { allLines: [inScope, onlyInAll] }),
    ).map((l) => l.transactionId);
    expect(ids).toEqual(['in']);
  });

  it('focus-account source ignores other accounts', () => {
    const query: AnalysisTransactionSheetQuery = {
      ...categoryQuery,
      lineSource: 'focus-account',
    };
    const lines = [
      line({ transactionId: 'mine', accountId: 'focus' }),
      line({ transactionId: 'other', accountId: 'other' }),
    ];
    const ids = analysisLinesForSheetQuery(
      query,
      ctx(lines, { focusAccountId: 'focus', allLines: lines }),
    ).map((l) => l.transactionId);
    expect(ids).toEqual(['mine']);
  });

  it('calendar day drops a row moved to another day', () => {
    const query: AnalysisTransactionSheetQuery = {
      kind: 'calendar-day',
      title: '2026-08-10',
      subtitle: '',
      titleDateIso: '2026-08-10',
      iso: '2026-08-10',
    };
    const after = [line({ transactionDate: '2026-08-11', amountMinor: 900 })];
    expect(analysisLinesForSheetQuery(query, ctx(after))).toEqual([]);
  });

  it('calendar day drops portfolio transfers (zero cash-flow)', () => {
    const query: AnalysisTransactionSheetQuery = {
      kind: 'calendar-day',
      title: '2026-08-10',
      subtitle: '',
      titleDateIso: '2026-08-10',
      iso: '2026-08-10',
    };
    const transfer = line({
      type: 'transfer',
      amountMinor: 5000,
      counterAccountId: 'a2',
      counterAccountName: 'Cash',
    });
    expect(
      analysisLinesForSheetQuery(query, ctx([transfer], { accountId: null })),
    ).toEqual([]);
  });

  it('calendar summary rebuild drops a row that no longer matches the chip', () => {
    const query: AnalysisTransactionSheetQuery = {
      kind: 'calendar-summary',
      title: 'Income',
      subtitle: 'August 2026 · All accounts',
      key: 'income',
      year: 2026,
      month: 8,
    };
    const after = [line({ type: 'expense', amountMinor: 700 })];
    expect(analysisLinesForSheetQuery(query, ctx(after))).toEqual([]);
  });

  it('cashback-rate tap keeps matching account + % + category', () => {
    const query: AnalysisTransactionSheetQuery = {
      kind: 'cashback-rate',
      title: 'Dining · 5%',
      subtitle: 'HDFC Millennia · 1 to 31 Aug 2026',
      accountIds: ['a1'],
      percentBp: 500,
      categoryId: 'c1',
      subcategoryId: null,
      payeeId: null,
      paymentModeId: null,
      startIso: '2026-08-01',
      endIso: '2026-08-31',
    };
    const hit = line({
      transactionId: 'hit',
      cashbackPercentBp: 500,
      transactionDate: '2026-08-10',
    });
    const missPct = line({
      transactionId: 'miss',
      cashbackPercentBp: 100,
      transactionDate: '2026-08-10',
    });
    const rows = analysisLinesForSheetQuery(query, ctx([hit, missPct]));
    expect(rows.map((l) => l.transactionId)).toEqual(['hit']);
  });

  it('cashback-rate pair tap keeps only that point value', () => {
    const query: AnalysisTransactionSheetQuery = {
      kind: 'cashback-rate',
      title: 'Dining · 5%',
      subtitle: 'HDFC Millennia · 5%*0.25 · 1 to 31 Aug 2026',
      accountIds: ['a1'],
      percentBp: 500,
      rewardPointValuePaise: 25,
      categoryId: 'c1',
      subcategoryId: null,
      payeeId: null,
      paymentModeId: null,
      startIso: '2026-08-01',
      endIso: '2026-08-31',
    };
    const hit = line({
      transactionId: 'hit',
      cashbackPercentBp: 500,
      rewardPointValuePaise: 25,
      transactionDate: '2026-08-10',
    });
    const otherValue = line({
      transactionId: 'other-value',
      cashbackPercentBp: 500,
      rewardPointValuePaise: 50,
      transactionDate: '2026-08-10',
    });
    const rows = analysisLinesForSheetQuery(query, ctx([hit, otherValue]));
    expect(rows.map((l) => l.transactionId)).toEqual(['hit']);
  });

  it('cashback-rate noRateOnly lists blank % spends only', () => {
    const query: AnalysisTransactionSheetQuery = {
      kind: 'cashback-rate',
      title: 'Dining',
      subtitle: 'HDFC · No Cashback Rate',
      accountIds: ['a1'],
      percentBp: null,
      noRateOnly: true,
      categoryId: 'c1',
      subcategoryId: null,
      payeeId: null,
      paymentModeId: null,
      startIso: '2026-08-01',
      endIso: '2026-08-31',
    };
    const blank = line({
      transactionId: 'blank',
      cashbackPercentBp: null,
      transactionDate: '2026-08-10',
    });
    const zero = line({
      transactionId: 'zero',
      cashbackPercentBp: 0,
      transactionDate: '2026-08-10',
    });
    const rows = analysisLinesForSheetQuery(query, ctx([blank, zero]));
    expect(rows.map((l) => l.transactionId)).toEqual(['blank']);
  });

  it('cashback-rate row tap (no %) keeps 0% spends on listed accounts', () => {
    const query: AnalysisTransactionSheetQuery = {
      kind: 'cashback-rate',
      title: 'Food · Lunch',
      subtitle: '2 accounts · 1 to 31 Aug 2026',
      accountIds: ['a1', 'a2'],
      percentBp: null,
      categoryId: 'c1',
      subcategoryId: 's1',
      payeeId: null,
      paymentModeId: null,
      startIso: '2026-08-01',
      endIso: '2026-08-31',
    };
    const hitZero = line({
      transactionId: 'zero',
      accountId: 'a1',
      cashbackPercentBp: 0,
    });
    const hitOther = line({
      transactionId: 'other',
      accountId: 'a2',
      cashbackPercentBp: 400,
    });
    const missAccount = line({
      transactionId: 'miss-acc',
      accountId: 'a3',
      cashbackPercentBp: 500,
    });
    const blank = line({
      transactionId: 'blank',
      accountId: 'a1',
      cashbackPercentBp: null,
    });
    const rows = analysisLinesForSheetQuery(
      query,
      ctx([hitZero, hitOther, missAccount, blank]),
    );
    expect(rows.map((l) => l.transactionId).sort()).toEqual(['other', 'zero']);
  });
});

describe('breakdown-field query', () => {
  const query: AnalysisTransactionSheetQuery = {
    kind: 'breakdown-field',
    title: 'Cafe',
    subtitle: 'expense · Aug 26 · All accounts · by amount',
    dimension: 'payees',
    name: 'Cafe',
    flow: 'expense',
    startIso: '2026-08-01',
    endIso: '2026-08-31',
  };

  it('rebuild keeps the payee bucket in the window', () => {
    const hit = line({
      transactionId: 'hit',
      payeeName: 'Cafe',
      transactionDate: '2026-08-10',
    });
    const other = line({
      transactionId: 'other',
      payeeName: 'Amazon',
      transactionDate: '2026-08-10',
    });
    expect(
      analysisLinesForSheetQuery(query, ctx([hit, other])).map(
        (l) => l.transactionId,
      ),
    ).toEqual(['hit']);
  });

  it('drops a row whose payee changed after an edit', () => {
    const after = [line({ payeeName: 'Amazon' })];
    expect(analysisLinesForSheetQuery(query, ctx(after))).toEqual([]);
  });

  it('No tags row lists untagged lines only', () => {
    const noTags: AnalysisTransactionSheetQuery = {
      ...query,
      title: 'No tags',
      dimension: 'tags',
      name: 'No tags',
    };
    const untagged = line({ transactionId: 'untagged', tagNames: [] });
    const tagged = line({ transactionId: 'tagged', tagNames: ['food'] });
    expect(
      analysisLinesForSheetQuery(noTags, ctx([untagged, tagged])).map(
        (l) => l.transactionId,
      ),
    ).toEqual(['untagged']);
  });

  it('mode row matches the payment mode name', () => {
    const modeQuery: AnalysisTransactionSheetQuery = {
      ...query,
      title: 'UPI',
      dimension: 'modes',
      name: 'UPI',
    };
    const upi = line({ transactionId: 'upi', paymentModeName: 'UPI' });
    const card = line({ transactionId: 'card', paymentModeName: 'Card' });
    expect(
      analysisLinesForSheetQuery(modeQuery, ctx([upi, card])).map(
        (l) => l.transactionId,
      ),
    ).toEqual(['upi']);
  });
});

describe('analysisSheetPaintFromQuery', () => {
  it('keeps the tap title and empty-paints when nothing matches', () => {
    const paint = analysisSheetPaintFromQuery(
      categoryQuery,
      ctx([line({ categoryId: 'nope' })]),
    );
    expect(paint.title).toBe('Food · Lunch');
    expect(paint.subtitle).toBe('expense · Aug · HDFC · by amount');
    expect(paint.transactions).toEqual([]);
  });

  it('empty query paints the empty sheet', () => {
    const paint = analysisSheetPaintFromQuery(null, ctx([]));
    expect(paint).toEqual({
      title: '',
      subtitle: '',
      titleDateIso: null,
      transactions: [],
    });
  });
});

describe('sheet subtitle helpers', () => {
  it('hub subtitle names all accounts and by amount', () => {
    expect(analysisHubSheetSubtitle('expense', 'Aug 2026', null)).toBe(
      'expense · Aug 2026 · All accounts · by amount',
    );
  });

  it('matrix subtitle omits by amount', () => {
    expect(analysisMatrixSheetSubtitle('income', 'Aug 2026', 'HDFC')).toBe(
      'income · Aug 2026 · HDFC',
    );
  });
});
