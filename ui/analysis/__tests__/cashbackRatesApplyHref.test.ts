import { cashbackRatesApplyHref, parseCashbackRatesApplyParams } from '../cashbackRatesApplyHref';

describe('cashbackRatesApplyHref', () => {
  it('carries the Analysis window and optional single account', () => {
    expect(
      cashbackRatesApplyHref({
        startIso: '2026-08-01',
        endIso: '2026-08-31',
        accountId: 'hdfc',
        hideArchived: true,
        lockAccount: true,
      }),
    ).toBe(
      '/analysis/cashback-rates-apply?startIso=2026-08-01&endIso=2026-08-31&accountId=hdfc&hideArchived=1&lockAccount=1',
    );
  });

  it('omits account when Analysis is All accounts', () => {
    expect(
      cashbackRatesApplyHref({
        startIso: '2026-08-01',
        endIso: '2026-08-31',
      }),
    ).toBe(
      '/analysis/cashback-rates-apply?startIso=2026-08-01&endIso=2026-08-31',
    );
  });
});

describe('parseCashbackRatesApplyParams', () => {
  it('reads one-shot query values', () => {
    expect(
      parseCashbackRatesApplyParams({
        startIso: '2026-08-01',
        endIso: ['2026-08-31'],
        accountId: 'hdfc',
        hideArchived: '1',
        lockAccount: '1',
      }),
    ).toEqual({
      startIso: '2026-08-01',
      endIso: '2026-08-31',
      accountId: 'hdfc',
      hideArchived: true,
      lockAccount: true,
    });
  });
});
