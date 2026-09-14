import { buildAnalysisWindow } from '../periods';
import {
  ANALYSIS_NONE_SUBCATEGORY_ID,
  type AnalysisLine,
} from '../lines';
import {
  ANALYSIS_NONE_PAYEE_ID,
  ANALYSIS_NONE_PAYMENT_MODE_ID,
  buildCashbackRatesReport,
  cashbackRatesReportForAccount,
  cashbackRatesRowTxnCounts,
  filterAnalysisLinesForCashbackRate,
} from '../cashbackRatesReport';

const today = new Date();
today.setHours(12, 0, 0, 0);
const iso = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const daysAgo = (n: number) => {
  const d = new Date(today);
  d.setDate(d.getDate() - n);
  return iso(d);
};

function line(overrides: Partial<AnalysisLine> = {}): AnalysisLine {
  return {
    transactionId: 'tx1',
    transactionDate: daysAgo(0),
    type: 'expense',
    amountMinor: 10_000,
    accountId: 'hdfc',
    accountName: 'HDFC Millennia',
    accountIcon: '💳',
    accountType: 'Card',
    accountArchived: false,
    counterAccountId: null,
    counterAccountName: null,
    counterAccountIcon: null,
    counterAccountType: null,
    counterAccountArchived: false,
    categoryId: 'dining',
    categoryName: 'Dining',
    categoryIcon: '🍽',
    categoryIsInvestment: false,
    subcategoryId: 'swiggy',
    subcategoryName: 'Swiggy',
    subcategoryIcon: '🛵',
    paymentModeId: null,
    paymentModeName: null,
    payeeId: 'pay-swiggy',
    payeeName: 'Swiggy',
    tagIds: [],
    tagNames: [],
    remarks: null,
    isLinked: false,
    isReconciled: false,
    cashbackPercentBp: 500,
    rewardPointValuePaise: 100,
    status: 'manual',
    hasAttachment: false,
    ...overrides,
  };
}

const ACCOUNTS = [
  { id: 'hdfc', name: 'HDFC Millennia', icon: '💳' },
  { id: 'sbi', name: 'SBI Cashback', icon: null },
  { id: 'icici', name: 'ICICI Savings', icon: null },
] as const;

describe('buildCashbackRatesReport', () => {
  it('columns are only accounts that used a cashback % in the window, in account-list order', () => {
    const window = buildAnalysisWindow('month', 4, 1, 0);
    const day = window.periods[0]!.startIso;
    const report = buildCashbackRatesReport(
      [
        line({ transactionId: 'sbi-1', accountId: 'sbi', transactionDate: day }),
        line({ transactionId: 'hdfc-1', accountId: 'hdfc', transactionDate: day }),
        line({
          transactionId: 'icici-none',
          accountId: 'icici',
          cashbackPercentBp: null,
          transactionDate: day,
        }),
      ],
      window,
      ACCOUNTS,
    );
    expect(report.columns.map((c) => c.accountId)).toEqual(['hdfc', 'sbi']);
    expect(report.columns[0]!.accountName).toBe('HDFC Millennia');
  });

  it('skips transfers, blank %, dates outside the window, and lines with no account', () => {
    const window = buildAnalysisWindow('month', 4, 1, 0);
    const day = window.periods[0]!.startIso;
    const report = buildCashbackRatesReport(
      [
        line({ transactionId: 'ok', transactionDate: day }),
        line({
          transactionId: 'xfer',
          type: 'transfer',
          cashbackPercentBp: 500,
          transactionDate: day,
        }),
        line({
          transactionId: 'blank',
          cashbackPercentBp: null,
          transactionDate: day,
        }),
        line({
          transactionId: 'old',
          transactionDate: '2001-01-01',
        }),
        line({
          transactionId: 'no-acc',
          accountId: null,
          transactionDate: day,
        }),
      ],
      window,
      ACCOUNTS,
    );
    expect(report.categoryRows).toHaveLength(1);
    const hdfc = report.categoryRows[0]!.cells.find((c) => c.accountId === 'hdfc');
    expect(hdfc?.rates).toEqual([
      { percentBp: 500, rewardPointValuePaise: 100, txnCount: 1 },
    ]);
  });

  it('treats explicit 0% as a rate (count 1, not omitted)', () => {
    const window = buildAnalysisWindow('month', 4, 1, 0);
    const day = window.periods[0]!.startIso;
    const report = buildCashbackRatesReport(
      [
        line({
          transactionId: 'zero',
          cashbackPercentBp: 0,
          transactionDate: day,
        }),
      ],
      window,
      ACCOUNTS,
    );
    const hdfc = report.categoryRows[0]!.cells.find((c) => c.accountId === 'hdfc');
    expect(hdfc?.rates).toEqual([
      { percentBp: 0, rewardPointValuePaise: 100, txnCount: 1 },
    ]);
  });

  it('merges the same % across subcategories on the parent, and keeps distinct % as extra cell lines', () => {
    const window = buildAnalysisWindow('month', 4, 1, 0);
    const day = window.periods[0]!.startIso;
    const report = buildCashbackRatesReport(
      [
        line({
          transactionId: 'sw1',
          subcategoryId: 'swiggy',
          subcategoryName: 'Swiggy',
          cashbackPercentBp: 500,
          transactionDate: day,
        }),
        line({
          transactionId: 'zo1',
          subcategoryId: 'zomato',
          subcategoryName: 'Zomato',
          cashbackPercentBp: 500,
          transactionDate: day,
        }),
        line({
          transactionId: 'none1',
          subcategoryId: null,
          subcategoryName: null,
          cashbackPercentBp: 100,
          transactionDate: day,
        }),
      ],
      window,
      ACCOUNTS,
    );
    const dining = report.categoryRows.find((r) => r.categoryId === 'dining');
    expect(dining).toBeDefined();
    expect(dining!.cells[0]!.rates).toEqual([
      { percentBp: 500, rewardPointValuePaise: 100, txnCount: 2 },
      { percentBp: 100, rewardPointValuePaise: 100, txnCount: 1 },
    ]);
    const subNames = dining!.subRows.map((s) => s.subcategoryName);
    expect(subNames).toEqual(['Swiggy', 'Zomato', 'No subcategory']);
    const none = dining!.subRows.find(
      (s) => s.subcategoryId === ANALYSIS_NONE_SUBCATEGORY_ID,
    );
    expect(none!.cells[0]!.rates).toEqual([
      { percentBp: 100, rewardPointValuePaise: 100, txnCount: 1 },
    ]);
  });

  it('keeps two conversions of one % as separate pair entries; highest effective first', () => {
    const window = buildAnalysisWindow('month', 4, 1, 0);
    const day = window.periods[0]!.startIso;
    const report = buildCashbackRatesReport(
      [
        line({
          transactionId: 'p25',
          cashbackPercentBp: 500,
          rewardPointValuePaise: 25,
          transactionDate: day,
        }),
        line({
          transactionId: 'p50',
          cashbackPercentBp: 500,
          rewardPointValuePaise: 50,
          transactionDate: day,
        }),
      ],
      window,
      ACCOUNTS,
      { rewardConversionSort: true },
    );
    const hdfc = report.categoryRows[0]!.cells.find(
      (c) => c.accountId === 'hdfc',
    );
    expect(hdfc?.rates).toEqual([
      { percentBp: 500, rewardPointValuePaise: 50, txnCount: 1 },
      { percentBp: 500, rewardPointValuePaise: 25, txnCount: 1 },
    ]);
  });

  it('flag-off matrix sort is % then count; flag-on puts higher effective first', () => {
    const window = buildAnalysisWindow('month', 4, 1, 0);
    const day = window.periods[0]!.startIso;
    const lines = [
      line({
        transactionId: 'p25a',
        cashbackPercentBp: 500,
        rewardPointValuePaise: 25,
        transactionDate: day,
      }),
      line({
        transactionId: 'p25b',
        cashbackPercentBp: 500,
        rewardPointValuePaise: 25,
        transactionDate: day,
      }),
      line({
        transactionId: 'p50',
        cashbackPercentBp: 500,
        rewardPointValuePaise: 50,
        transactionDate: day,
      }),
    ];
    const ratesOf = (opts?: { rewardConversionSort?: boolean }) =>
      buildCashbackRatesReport(lines, window, ACCOUNTS, opts)
        .categoryRows[0]!.cells.find((c) => c.accountId === 'hdfc')!.rates;

    // Same %: omitted option is count desc (₹0.25 has 2 txns).
    expect(ratesOf()).toEqual([
      { percentBp: 500, rewardPointValuePaise: 25, txnCount: 2 },
      { percentBp: 500, rewardPointValuePaise: 50, txnCount: 1 },
    ]);
    // Flag on: effective desc (₹0.50 = 2.50%) even with fewer txns.
    expect(ratesOf({ rewardConversionSort: true })).toEqual([
      { percentBp: 500, rewardPointValuePaise: 50, txnCount: 1 },
      { percentBp: 500, rewardPointValuePaise: 25, txnCount: 2 },
    ]);
  });

  it('merges the same % across payment modes on the parent payee, and keeps distinct % as extra cell lines', () => {
    const window = buildAnalysisWindow('month', 4, 1, 0);
    const day = window.periods[0]!.startIso;
    const report = buildCashbackRatesReport(
      [
        line({
          transactionId: 'upi1',
          paymentModeId: 'mode-upi',
          paymentModeName: 'UPI',
          cashbackPercentBp: 500,
          transactionDate: day,
        }),
        line({
          transactionId: 'card1',
          paymentModeId: 'mode-card',
          paymentModeName: 'Card',
          cashbackPercentBp: 500,
          transactionDate: day,
        }),
        line({
          transactionId: 'none1',
          paymentModeId: null,
          paymentModeName: null,
          cashbackPercentBp: 100,
          transactionDate: day,
        }),
      ],
      window,
      ACCOUNTS,
    );
    const payee = report.payeeRows.find((r) => r.payeeId === 'pay-swiggy');
    expect(payee).toBeDefined();
    expect(payee!.cells[0]!.rates).toEqual([
      { percentBp: 500, rewardPointValuePaise: 100, txnCount: 2 },
      { percentBp: 100, rewardPointValuePaise: 100, txnCount: 1 },
    ]);
    const modeNames = payee!.modeRows.map((m) => m.paymentModeName);
    expect(modeNames).toEqual(['Card', 'UPI', 'No payment mode']);
    const none = payee!.modeRows.find(
      (m) => m.paymentModeId === ANALYSIS_NONE_PAYMENT_MODE_ID,
    );
    expect(none!.cells[0]!.rates).toEqual([
      { percentBp: 100, rewardPointValuePaise: 100, txnCount: 1 },
    ]);
  });

  it('buckets missing payee as No payee and does not invent an ICICI column', () => {
    const window = buildAnalysisWindow('month', 4, 1, 0);
    const day = window.periods[0]!.startIso;
    const report = buildCashbackRatesReport(
      [
        line({
          transactionId: 'p1',
          payeeId: null,
          payeeName: null,
          transactionDate: day,
        }),
      ],
      window,
      ACCOUNTS,
    );
    expect(report.columns.map((c) => c.accountId)).toEqual(['hdfc']);
    expect(report.payeeRows).toHaveLength(1);
    expect(report.payeeRows[0]!.payeeId).toBe(ANALYSIS_NONE_PAYEE_ID);
    expect(report.payeeRows[0]!.payeeName).toBe('No payee');
  });

  it('keeps account-wise category ids as separate rows', () => {
    const window = buildAnalysisWindow('month', 4, 1, 0);
    const day = window.periods[0]!.startIso;
    const report = buildCashbackRatesReport(
      [
        line({
          transactionId: 'h',
          accountId: 'hdfc',
          categoryId: 'dining-hdfc',
          categoryName: 'Dining',
          transactionDate: day,
        }),
        line({
          transactionId: 's',
          accountId: 'sbi',
          categoryId: 'food-sbi',
          categoryName: 'Food & dining',
          subcategoryId: null,
          transactionDate: day,
        }),
      ],
      window,
      ACCOUNTS,
    );
    expect(report.categoryRows.map((r) => r.categoryId).sort()).toEqual([
      'dining-hdfc',
      'food-sbi',
    ]);
  });

  it('dedupes the same transaction id so dual-line loads do not double-count', () => {
    const window = buildAnalysisWindow('month', 4, 1, 0);
    const day = window.periods[0]!.startIso;
    const twin = line({ transactionId: 'same', transactionDate: day });
    const report = buildCashbackRatesReport([twin, { ...twin }], window, ACCOUNTS);
    expect(report.categoryRows[0]!.cells[0]!.rates[0]!.txnCount).toBe(1);
  });

  it('counts cashback txns of all window spends on column accounts only', () => {
    const window = buildAnalysisWindow('month', 4, 1, 0);
    const day = window.periods[0]!.startIso;
    const report = buildCashbackRatesReport(
      [
        line({
          transactionId: 'hdfc-cb',
          accountId: 'hdfc',
          cashbackPercentBp: 500,
          transactionDate: day,
        }),
        line({
          transactionId: 'hdfc-none',
          accountId: 'hdfc',
          cashbackPercentBp: null,
          transactionDate: day,
        }),
        line({
          transactionId: 'sbi-cb',
          accountId: 'sbi',
          cashbackPercentBp: 400,
          transactionDate: day,
        }),
        line({
          transactionId: 'icici-none',
          accountId: 'icici',
          cashbackPercentBp: null,
          transactionDate: day,
        }),
      ],
      window,
      ACCOUNTS,
    );
    expect(report.columns.map((c) => c.accountId)).toEqual(['hdfc', 'sbi']);
    const dining = report.categoryRows[0]!;
    const hdfc = dining.cells.find((c) => c.accountId === 'hdfc');
    const sbi = dining.cells.find((c) => c.accountId === 'sbi');
    expect(hdfc?.totalTxnCount).toBe(2);
    expect(sbi?.totalTxnCount).toBe(1);
    expect(cashbackRatesRowTxnCounts(dining.cells)).toEqual({
      cashbackTxnCount: 2,
      totalTxnCount: 3,
    });
    const swiggy = dining.subRows.find((s) => s.subcategoryId === 'swiggy');
    expect(cashbackRatesRowTxnCounts(swiggy!.cells)).toEqual({
      cashbackTxnCount: 2,
      totalTxnCount: 3,
    });
    const payee = report.payeeRows.find((p) => p.payeeId === 'pay-swiggy');
    expect(cashbackRatesRowTxnCounts(payee!.cells)).toEqual({
      cashbackTxnCount: 2,
      totalTxnCount: 3,
    });
  });
});

describe('cashbackRatesReportForAccount', () => {
  it('narrows columns and drops rows with no rates on that account', () => {
    const window = buildAnalysisWindow('month', 4, 1, 0);
    const day = window.periods[0]!.startIso;
    const full = buildCashbackRatesReport(
      [
        line({
          transactionId: 'h',
          accountId: 'hdfc',
          categoryId: 'dining',
          transactionDate: day,
        }),
        line({
          transactionId: 's',
          accountId: 'sbi',
          categoryId: 'food-sbi',
          categoryName: 'Food & dining',
          subcategoryId: null,
          transactionDate: day,
        }),
      ],
      window,
      ACCOUNTS,
    );
    const hdfcOnly = cashbackRatesReportForAccount(full, 'hdfc');
    expect(hdfcOnly.columns.map((c) => c.accountId)).toEqual(['hdfc']);
    expect(hdfcOnly.categoryRows.map((r) => r.categoryId)).toEqual(['dining']);
    expect(hdfcOnly.payeeRows).toHaveLength(1);
  });

  it('sliced counts follow the remaining account column', () => {
    const window = buildAnalysisWindow('month', 4, 1, 0);
    const day = window.periods[0]!.startIso;
    const full = buildCashbackRatesReport(
      [
        line({
          transactionId: 'h-cb',
          accountId: 'hdfc',
          cashbackPercentBp: 500,
          transactionDate: day,
        }),
        line({
          transactionId: 'h-none',
          accountId: 'hdfc',
          cashbackPercentBp: null,
          transactionDate: day,
        }),
        line({
          transactionId: 's-cb',
          accountId: 'sbi',
          cashbackPercentBp: 400,
          transactionDate: day,
        }),
      ],
      window,
      ACCOUNTS,
    );
    expect(cashbackRatesRowTxnCounts(full.categoryRows[0]!.cells)).toEqual({
      cashbackTxnCount: 2,
      totalTxnCount: 3,
    });
    const hdfcOnly = cashbackRatesReportForAccount(full, 'hdfc');
    expect(cashbackRatesRowTxnCounts(hdfcOnly.categoryRows[0]!.cells)).toEqual({
      cashbackTxnCount: 1,
      totalTxnCount: 2,
    });
  });
});

describe('filterAnalysisLinesForCashbackRate', () => {
  it('keeps the matching account + % + category/sub (No subcategory = unsubbed)', () => {
    const window = buildAnalysisWindow('month', 4, 1, 0);
    const day = window.periods[0]!.startIso;
    const lines = [
      line({
        transactionId: 'hit',
        subcategoryId: null,
        cashbackPercentBp: 100,
        transactionDate: day,
      }),
      line({
        transactionId: 'wrong-pct',
        subcategoryId: null,
        cashbackPercentBp: 500,
        transactionDate: day,
      }),
      line({
        transactionId: 'has-sub',
        cashbackPercentBp: 100,
        transactionDate: day,
      }),
    ];
    const hit = filterAnalysisLinesForCashbackRate(lines, {
      accountIds: ['hdfc'],
      percentBp: 100,
      categoryId: 'dining',
      subcategoryId: ANALYSIS_NONE_SUBCATEGORY_ID,
      startIso: window.periods[window.periods.length - 1]!.startIso,
      endIso: window.periods[0]!.endIso,
    });
    expect(hit.map((l) => l.transactionId)).toEqual(['hit']);
  });

  it('pair tap matches % + point value; a nominal tap keeps every conversion', () => {
    const window = buildAnalysisWindow('month', 4, 1, 0);
    const day = window.periods[0]!.startIso;
    const lines = [
      line({
        transactionId: 'p25',
        cashbackPercentBp: 500,
        rewardPointValuePaise: 25,
        transactionDate: day,
      }),
      line({
        transactionId: 'p50',
        cashbackPercentBp: 500,
        rewardPointValuePaise: 50,
        transactionDate: day,
      }),
    ];
    const base = {
      accountIds: ['hdfc'],
      percentBp: 500,
      startIso: window.periods[window.periods.length - 1]!.startIso,
      endIso: window.periods[0]!.endIso,
    };
    const pair = filterAnalysisLinesForCashbackRate(lines, {
      ...base,
      rewardPointValuePaise: 25,
    });
    expect(pair.map((l) => l.transactionId)).toEqual(['p25']);
    const nominal = filterAnalysisLinesForCashbackRate(lines, base);
    expect(nominal.map((l) => l.transactionId).sort()).toEqual(['p25', 'p50']);
  });

  it('filters payee taps including No payee and payment mode', () => {
    const window = buildAnalysisWindow('month', 4, 1, 0);
    const day = window.periods[0]!.startIso;
    const lines = [
      line({
        transactionId: 'none',
        payeeId: null,
        payeeName: null,
        transactionDate: day,
      }),
      line({ transactionId: 'named', transactionDate: day }),
      line({
        transactionId: 'upi',
        paymentModeId: 'mode-upi',
        paymentModeName: 'UPI',
        transactionDate: day,
      }),
    ];
    const nonePayee = filterAnalysisLinesForCashbackRate(lines, {
      accountIds: ['hdfc'],
      percentBp: 500,
      payeeId: ANALYSIS_NONE_PAYEE_ID,
      startIso: window.periods[window.periods.length - 1]!.startIso,
      endIso: window.periods[0]!.endIso,
    });
    expect(nonePayee.map((l) => l.transactionId)).toEqual(['none']);

    const upiMode = filterAnalysisLinesForCashbackRate(lines, {
      accountIds: ['hdfc'],
      percentBp: 500,
      payeeId: 'pay-swiggy',
      paymentModeId: 'mode-upi',
      startIso: window.periods[window.periods.length - 1]!.startIso,
      endIso: window.periods[0]!.endIso,
    });
    expect(upiMode.map((l) => l.transactionId)).toEqual(['upi']);

    const noMode = filterAnalysisLinesForCashbackRate(lines, {
      accountIds: ['hdfc'],
      percentBp: 500,
      payeeId: 'pay-swiggy',
      paymentModeId: ANALYSIS_NONE_PAYMENT_MODE_ID,
      startIso: window.periods[window.periods.length - 1]!.startIso,
      endIso: window.periods[0]!.endIso,
    });
    expect(noMode.map((l) => l.transactionId)).toEqual(['named']);
  });

  it('row tap (no %) keeps 0% spends on the listed column accounts', () => {
    const window = buildAnalysisWindow('month', 4, 1, 0);
    const day = window.periods[0]!.startIso;
    const lines = [
      line({
        transactionId: 'hdfc-cb',
        accountId: 'hdfc',
        cashbackPercentBp: 500,
        transactionDate: day,
      }),
      line({
        transactionId: 'hdfc-zero',
        accountId: 'hdfc',
        cashbackPercentBp: 0,
        transactionDate: day,
      }),
      line({
        transactionId: 'sbi-cb',
        accountId: 'sbi',
        cashbackPercentBp: 400,
        transactionDate: day,
      }),
      line({
        transactionId: 'icici-zero',
        accountId: 'icici',
        cashbackPercentBp: 0,
        transactionDate: day,
      }),
      line({
        transactionId: 'hdfc-blank',
        accountId: 'hdfc',
        cashbackPercentBp: null,
        transactionDate: day,
      }),
    ];
    const hit = filterAnalysisLinesForCashbackRate(lines, {
      accountIds: ['hdfc', 'sbi'],
      percentBp: null,
      categoryId: 'dining',
      subcategoryId: 'swiggy',
      startIso: window.periods[window.periods.length - 1]!.startIso,
      endIso: window.periods[0]!.endIso,
    });
    expect(hit.map((l) => l.transactionId).sort()).toEqual([
      'hdfc-cb',
      'hdfc-zero',
      'sbi-cb',
    ]);
  });

  it('noRateOnly keeps blank % and drops explicit 0%', () => {
    const window = buildAnalysisWindow('month', 4, 1, 0);
    const day = window.periods[0]!.startIso;
    const lines = [
      line({
        transactionId: 'blank',
        accountId: 'hdfc',
        cashbackPercentBp: null,
        transactionDate: day,
      }),
      line({
        transactionId: 'zero',
        accountId: 'hdfc',
        cashbackPercentBp: 0,
        transactionDate: day,
      }),
    ];
    const hit = filterAnalysisLinesForCashbackRate(lines, {
      accountIds: ['hdfc'],
      percentBp: null,
      noRateOnly: true,
      startIso: window.periods[window.periods.length - 1]!.startIso,
      endIso: window.periods[0]!.endIso,
    });
    expect(hit.map((l) => l.transactionId)).toEqual(['blank']);
  });
});

describe('buildCashbackRatesReport — card statement no rate', () => {
  it('counts blank % per category/sub and pins the card column', () => {
    const window = buildAnalysisWindow('month', 4, 1, 0);
    const day = window.periods[0]!.startIso;
    const report = buildCashbackRatesReport(
      [
        line({
          transactionId: 'rated',
          accountId: 'hdfc',
          categoryId: 'dining',
          subcategoryId: 'swiggy',
          cashbackPercentBp: 500,
          transactionDate: day,
        }),
        line({
          transactionId: 'blank-cat',
          accountId: 'hdfc',
          categoryId: 'dining',
          subcategoryId: 'swiggy',
          cashbackPercentBp: null,
          transactionDate: day,
        }),
        line({
          transactionId: 'blank-only',
          accountId: 'hdfc',
          categoryId: 'travel',
          subcategoryId: null,
          cashbackPercentBp: null,
          transactionDate: day,
        }),
        line({
          transactionId: 'zero-not-blank',
          accountId: 'hdfc',
          categoryId: 'travel',
          cashbackPercentBp: 0,
          transactionDate: day,
        }),
      ],
      window,
      ACCOUNTS,
      { includeNoRateByCategory: true, pinnedAccountId: 'hdfc' },
    );
    expect(report.columns.map((c) => c.accountId)).toEqual(['hdfc']);
    const dining = report.categoryRows.find((r) => r.categoryId === 'dining');
    expect(dining!.cells[0]!.noRateTxnCount).toBe(1);
    expect(dining!.subRows.find((s) => s.subcategoryId === 'swiggy')!.cells[0]!
      .noRateTxnCount).toBe(1);
    const travel = report.categoryRows.find((r) => r.categoryId === 'travel');
    expect(travel!.cells[0]!.noRateTxnCount).toBe(1);
    expect(travel!.cells[0]!.rates).toEqual([
      { percentBp: 0, rewardPointValuePaise: 100, txnCount: 1 },
    ]);
  });

  it('omits no-rate counts when not from card statement', () => {
    const window = buildAnalysisWindow('month', 4, 1, 0);
    const day = window.periods[0]!.startIso;
    const report = buildCashbackRatesReport(
      [
        line({
          transactionId: 'rated',
          accountId: 'hdfc',
          cashbackPercentBp: 500,
          transactionDate: day,
        }),
        line({
          transactionId: 'blank',
          accountId: 'hdfc',
          cashbackPercentBp: null,
          transactionDate: day,
        }),
      ],
      window,
      ACCOUNTS,
    );
    expect(report.categoryRows[0]!.cells[0]!.noRateTxnCount).toBeUndefined();
  });
});
