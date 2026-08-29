import { cardStatementCashbackRatesHref } from '../cardStatementCashbackRatesHref';

describe('cardStatementCashbackRatesHref', () => {
  it('opens locked cashback-rates for this card and cycle dates', () => {
    const href = cardStatementCashbackRatesHref({
      accountId: 'axis-ace',
      accountName: 'CC_AXIS ACE',
      startIso: '2026-07-16',
      endIso: '2026-08-15',
    });
    expect(href).toEqual({
      pathname: '/analysis/report/[reportId]',
      params: expect.objectContaining({
        reportId: 'cashback-rates',
        accountId: 'axis-ace',
        customStartIso: '2026-07-16',
        customEndIso: '2026-08-15',
        lockScope: '1',
        flow: 'all',
      }),
    });
  });
});
