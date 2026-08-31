import {
  ANALYSIS_HUB_GALLERY,
  ANALYSIS_REPORT_IDS,
  ANALYSIS_REPORTS,
  analysisReportShowsCategory,
  analysisReportOmitsTransferFlow,
  analysisReportShowsFlow,
  analysisReportShowsPeriodCount,
  analysisReportShowsPeriodField,
  analysisReportDefersHeavyBody,
  analysisReportTitle,
  analysisScopeChromeFlags,
  analysisWindowPeriodCount,
} from '../analysisReports';

describe('analysisReports catalog', () => {
  it('has one entry per report id', () => {
    expect(ANALYSIS_REPORTS).toHaveLength(ANALYSIS_REPORT_IDS.length);
    const ids = ANALYSIS_REPORTS.map((r) => r.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const id of ANALYSIS_REPORT_IDS) {
      expect(ids).toContain(id);
    }
  });

  it('hub gallery includes core reports plus accounts and trends', () => {
    const ids = ANALYSIS_HUB_GALLERY.map((r) => r.id);
    expect(ids).toEqual([
      'categories',
      'investments',
      'accounts',
      'cashflow',
      'top',
      'breakdown',
      'trends',
      'cashback',
      'cashback-rates',
      'compare',
    ]);
    expect(ids).not.toContain('tags');
    expect(ids).not.toContain('payees');
    expect(ids).not.toContain('modes');
    expect(ids).not.toContain('transfers');
  });

  it('exposes stable titles for header chrome', () => {
    expect(analysisReportTitle('categories')).toBe('Categories');
    expect(analysisReportTitle('breakdown')).toBe('Payees · modes · tags');
    expect(analysisReportTitle('modes')).toBe('Payment modes');
    expect(analysisReportTitle('cashback')).toBe('Cashback amount');
    expect(analysisReportTitle('cashback-rates')).toBe('Cashback rates');
  });

  it('marks flow reports for presentation type chip (not cash-flow grid)', () => {
    expect(analysisReportShowsFlow('categories')).toBe(true);
    expect(analysisReportShowsFlow('breakdown')).toBe(true);
    // Cash-flow is full E/I/T(Inv) per day — Type chip would not filter the grid.
    expect(analysisReportShowsFlow('cashflow')).toBe(false);
    expect(analysisReportShowsFlow('top')).toBe(true);
    expect(analysisReportShowsFlow('tags')).toBe(true);
    expect(analysisReportShowsFlow('payees')).toBe(true);
    expect(analysisReportShowsFlow('modes')).toBe(true);
    expect(analysisReportShowsFlow('trends')).toBe(false);
    expect(analysisReportShowsFlow('cashback')).toBe(true);
    expect(analysisReportOmitsTransferFlow('cashback')).toBe(true);
    expect(analysisReportOmitsTransferFlow('categories')).toBe(false);
    expect(analysisReportShowsFlow('cashback-rates')).toBe(false);
    expect(analysisReportShowsFlow('transfers')).toBe(false);
  });

  it('marks only matrix + calendar for category chrome chip', () => {
    expect(analysisReportShowsCategory('categories')).toBe(true);
    expect(analysisReportShowsCategory('investments')).toBe(true);
    expect(analysisReportShowsCategory('cashflow')).toBe(true);
    expect(analysisReportShowsCategory('breakdown')).toBe(false);
    expect(analysisReportShowsCategory('cashback-rates')).toBe(false);
    expect(analysisReportShowsPeriodCount('cashback-rates')).toBe(false);
    expect(analysisReportShowsCategory('top')).toBe(false);
  });

  it('shows the N-periods chip only on last-N reports', () => {
    expect(analysisReportShowsPeriodCount('categories')).toBe(true);
    expect(analysisReportShowsPeriodCount('investments')).toBe(true);
    expect(analysisReportShowsPeriodCount('trends')).toBe(true);
    expect(analysisReportShowsPeriodCount('compare')).toBe(true);
    expect(analysisReportShowsPeriodCount('cashflow')).toBe(false);
    expect(analysisReportShowsPeriodCount('top')).toBe(false);
    expect(analysisReportShowsPeriodCount('breakdown')).toBe(false);
    expect(analysisReportShowsPeriodCount('cashback-rates')).toBe(false);
  });

  it('window is the period on the field unless this surface shows the chip', () => {
    expect(analysisWindowPeriodCount('hub', null, 4)).toBe(1);
    expect(analysisWindowPeriodCount('report', 'cashback-rates', 4)).toBe(1);
    expect(analysisWindowPeriodCount('report', 'top', 4)).toBe(1);
    expect(analysisWindowPeriodCount('report', 'categories', 4)).toBe(4);
    expect(analysisWindowPeriodCount('report', 'trends', 4)).toBe(4);
    expect(analysisWindowPeriodCount('account-cats', 'accounts', 4)).toBe(4);
  });

  it('hides the shared period bar only on cash-flow calendar', () => {
    expect(analysisReportShowsPeriodField('cashflow')).toBe(false);
    expect(analysisReportShowsPeriodField('categories')).toBe(true);
    expect(analysisReportShowsPeriodField('top')).toBe(true);
    expect(analysisReportShowsPeriodField('investments')).toBe(true);
  });

  it('defers the unpaged cashback lists instead of painting during overlay exit', () => {
    expect(analysisReportDefersHeavyBody('cashback')).toBe(true);
    expect(analysisReportDefersHeavyBody('cashback-rates')).toBe(true);
    expect(analysisReportDefersHeavyBody('categories')).toBe(false);
    expect(analysisReportDefersHeavyBody(null)).toBe(false);
  });

  it('derives scope chrome flags per surface', () => {
    expect(analysisScopeChromeFlags('hub')).toEqual({
      showFlow: true,
      showCategory: false,
      showPeriodCount: false,
      showPeriodField: true,
    });
    expect(analysisScopeChromeFlags('account-cats')).toEqual({
      showFlow: true,
      showCategory: true,
      showPeriodCount: true,
      showPeriodField: true,
    });
    expect(analysisScopeChromeFlags('report', 'categories')).toEqual({
      showFlow: true,
      showCategory: true,
      showPeriodCount: true,
      showPeriodField: true,
    });
    expect(analysisScopeChromeFlags('report', 'investments')).toEqual({
      showFlow: false,
      showCategory: true,
      showPeriodCount: true,
      showPeriodField: true,
    });
    expect(analysisScopeChromeFlags('report', 'cashflow')).toEqual({
      showFlow: false,
      showCategory: true,
      showPeriodCount: false,
      showPeriodField: false,
    });
    expect(analysisScopeChromeFlags('report', 'cashback')).toEqual({
      showFlow: true,
      showCategory: false,
      showPeriodCount: false,
      showPeriodField: true,
    });
    expect(analysisScopeChromeFlags('report', 'cashback-rates')).toEqual({
      showFlow: false,
      showCategory: false,
      showPeriodCount: false,
      showPeriodField: true,
    });
    expect(analysisScopeChromeFlags('report', 'trends')).toEqual({
      showFlow: false,
      showCategory: false,
      showPeriodCount: true,
      showPeriodField: true,
    });
    expect(analysisScopeChromeFlags('report', 'compare')).toEqual({
      showFlow: false,
      showCategory: false,
      showPeriodCount: true,
      showPeriodField: true,
    });
    expect(
      analysisScopeChromeFlags('report', 'cashback-rates', { lockScope: true }),
    ).toEqual({
      showFlow: false,
      showCategory: false,
      showPeriodCount: false,
      showPeriodField: false,
    });
  });

  it('renames top report to Top transactions', () => {
    expect(analysisReportTitle('top')).toBe('Top transactions');
  });

  it('describes cash-flow gallery as Type vs Cash flow, not E / I / T', () => {
    const cashflow = ANALYSIS_REPORTS.find((r) => r.id === 'cashflow');
    expect(cashflow?.desc).not.toContain('E / I / T');
    expect(cashflow?.desc).toMatch(/Type|Cash flow/);
  });
});
