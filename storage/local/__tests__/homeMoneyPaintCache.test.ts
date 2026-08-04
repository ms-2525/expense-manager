import {
  clearHomeMoneyPaintCache,
  homeMoneyPaintCacheSizeForTests,
  invalidateHomeMoneyPaintCache,
  readHomeMoneyPaintCache,
  writeHomeMoneyPaintCache,
  type HomeMoneyPaintCache,
} from '../homeMoneyPaintCache';

function paint(overrides: Partial<HomeMoneyPaintCache> = {}): HomeMoneyPaintCache {
  return {
    accounts: [],
    accountTypes: [],
    groupAccountsByType: false,
    balancesById: new Map([['a1', 500]]),
    periodStatLines: [],
    lastTxnById: new Map([['a1', '2026-08-01']]),
    lastTxnReconciledById: new Map([['a1', false]]),
    currencySymbol: '₹',
    dateDisplayFormat: 'DD-MM-YYYY',
    amountDisplayFormat: 'indian',
    fyStartMonth: 4,
    period: { mode: 'month', anchorIso: '2026-08-01' },
    ...overrides,
  };
}

describe('homeMoneyPaintCache', () => {
  beforeEach(() => {
    clearHomeMoneyPaintCache();
  });

  it('reads back paint for user', () => {
    const entry = paint({ balancesById: new Map([['a1', 999]]) });
    writeHomeMoneyPaintCache('u1', entry);
    const got = readHomeMoneyPaintCache('u1');
    expect(got?.balancesById.get('a1')).toBe(999);
    expect(got?.period.mode).toBe('month');
    expect(readHomeMoneyPaintCache('u2')).toBeNull();
  });

  it('invalidate drops only that user', () => {
    writeHomeMoneyPaintCache('u1', paint());
    writeHomeMoneyPaintCache('u2', paint());
    invalidateHomeMoneyPaintCache('u1');
    expect(readHomeMoneyPaintCache('u1')).toBeNull();
    expect(readHomeMoneyPaintCache('u2')).not.toBeNull();
  });

  it('clear drops all', () => {
    writeHomeMoneyPaintCache('u1', paint());
    writeHomeMoneyPaintCache('u2', paint());
    expect(homeMoneyPaintCacheSizeForTests()).toBe(2);
    clearHomeMoneyPaintCache();
    expect(homeMoneyPaintCacheSizeForTests()).toBe(0);
  });
});
