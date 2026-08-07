import {
  ANALYSIS_HUB_GALLERY,
  ANALYSIS_REPORT_IDS,
  ANALYSIS_REPORTS,
  analysisReportShowsFlow,
  analysisReportTitle,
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

  it('hub gallery is the locked Variant A set only', () => {
    const ids = ANALYSIS_HUB_GALLERY.map((r) => r.id);
    expect(ids).toEqual([
      'categories',
      'cashflow',
      'tags',
      'payees',
      'modes',
      'top',
      'compare',
    ]);
    expect(ids).not.toContain('trends');
    expect(ids).not.toContain('accounts');
    expect(ids).not.toContain('transfers');
  });

  it('exposes stable titles for header chrome', () => {
    expect(analysisReportTitle('categories')).toBe('Categories');
    expect(analysisReportTitle('modes')).toBe('Payment modes');
    expect(analysisReportTitle('cashflow')).toBe('Cash-flow calendar');
  });

  it('marks only flow reports for Expense | Income chrome', () => {
    expect(analysisReportShowsFlow('categories')).toBe(true);
    expect(analysisReportShowsFlow('tags')).toBe(true);
    expect(analysisReportShowsFlow('payees')).toBe(true);
    expect(analysisReportShowsFlow('modes')).toBe(true);
    expect(analysisReportShowsFlow('trends')).toBe(false);
    expect(analysisReportShowsFlow('top')).toBe(false);
    expect(analysisReportShowsFlow('transfers')).toBe(false);
  });
});
