import { cardStatementCashbackReportHref } from '../cardStatementCashbackReportHref';

const scope = {
  accountId: 'axis-ace',
  accountName: 'CC_AXIS ACE',
  startIso: '2026-07-16',
  endIso: '2026-08-15',
};

describe('cardStatementCashbackReportHref', () => {
  it('opens locked cashback-rates for this card and cycle dates', () => {
    const href = cardStatementCashbackReportHref('cashback-rates', scope);
    expect(href).toEqual({
      pathname: '/analysis/report/[reportId]',
      params: expect.objectContaining({
        reportId: 'cashback-rates',
        accountId: 'axis-ace',
        accountName: 'CC_AXIS ACE',
        customStartIso: '2026-07-16',
        customEndIso: '2026-08-15',
        lockScope: '1',
        flow: 'all',
      }),
    });
  });

  it('opens locked cashback amount for this card and cycle dates', () => {
    const href = cardStatementCashbackReportHref('cashback', scope);
    expect(href).toEqual({
      pathname: '/analysis/report/[reportId]',
      params: expect.objectContaining({
        reportId: 'cashback',
        accountId: 'axis-ace',
        accountName: 'CC_AXIS ACE',
        customStartIso: '2026-07-16',
        customEndIso: '2026-08-15',
        lockScope: '1',
        flow: 'all',
      }),
    });
  });
});
