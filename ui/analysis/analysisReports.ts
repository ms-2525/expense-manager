/**
 * Single catalog for Analysis reports — gallery tiles, header titles,
 * and which screens show the All | Expense | Income type chip.
 *
 * Hub gallery (Variant A) shows a subset; stack routes still accept all ids
 * so old deep links / account drills keep working.
 */

export const ANALYSIS_REPORT_IDS = [
  'categories',
  'investments',
  'trends',
  'accounts',
  /** Merged Payees · Modes · Tags (hub). */
  'breakdown',
  /** Legacy deep links — open breakdown on the matching dimension. */
  'tags',
  'payees',
  'modes',
  'top',
  'cashflow',
  'cashback',
  'cashback-rates',
  'transfers',
  'compare',
] as const;

export type AnalysisReportId = (typeof ANALYSIS_REPORT_IDS)[number];

export type AnalysisReportDef = {
  id: AnalysisReportId;
  icon: string;
  title: string;
  desc: string;
  /** When true, Analysis chrome shows Expense | Income | Transfer type chip. */
  showFlow: boolean;
  /** When true, shown on Analysis hub report gallery (Variant A). */
  showInHubGallery: boolean;
};

/** Ordered catalog — source of truth for titles / flow chrome / hub gallery. */
export const ANALYSIS_REPORTS: readonly AnalysisReportDef[] = [
  {
    id: 'categories',
    icon: '🌐',
    title: 'Categories',
    desc: 'Cat × subcat matrix · last N periods',
    showFlow: true,
    showInHubGallery: true,
  },
  {
    id: 'investments',
    icon: '📊',
    title: 'Investments',
    desc: 'Investment cats · inflow & outflow by month',
    showFlow: false,
    showInHubGallery: true,
  },
  {
    id: 'accounts',
    icon: '🏦',
    title: 'Accounts',
    desc: 'All accounts · tap for categories',
    showFlow: false,
    showInHubGallery: true,
  },
  {
    id: 'cashflow',
    icon: '📅',
    title: 'Cash-flow calendar',
    desc: 'Monthly · Type vs Cash flow',
    // Grid is full cash-flow (all types); Type chip would not filter — hide it.
    showFlow: false,
    showInHubGallery: true,
  },
  {
    id: 'top',
    icon: '★',
    title: 'Top transactions',
    desc: 'Largest by type in period',
    showFlow: true,
    showInHubGallery: true,
  },
  {
    id: 'breakdown',
    icon: '📑',
    title: 'Payees · modes · tags',
    desc: 'Ranked breakdown · includes “none”',
    showFlow: true,
    showInHubGallery: true,
  },
  {
    id: 'trends',
    icon: '📈',
    title: 'Trends',
    desc: 'Income, expense, investment & transfer',
    showFlow: false,
    showInHubGallery: true,
  },
  {
    id: 'cashback',
    icon: '💸',
    title: 'Cashback amount',
    desc: 'Earn by % · date list · this window',
    showFlow: true,
    showInHubGallery: true,
  },
  {
    id: 'cashback-rates',
    icon: '％',
    title: 'Cashback rates',
    desc: 'Cat × account · % and how often',
    showFlow: false,
    showInHubGallery: true,
  },
  {
    id: 'compare',
    icon: '⇆',
    title: 'Compare periods',
    desc: 'Totals + categories side-by-side',
    showFlow: false,
    showInHubGallery: true,
  },
  // Hidden from hub gallery (kept for stack deep-links)
  {
    id: 'tags',
    icon: '🏷',
    title: 'Tags',
    desc: 'Tag totals across periods',
    showFlow: true,
    showInHubGallery: false,
  },
  {
    id: 'payees',
    icon: '👤',
    title: 'Payees',
    desc: 'Who you paid / received from',
    showFlow: true,
    showInHubGallery: false,
  },
  {
    id: 'modes',
    icon: '💳',
    title: 'Payment modes',
    desc: 'UPI, card, cash…',
    showFlow: true,
    showInHubGallery: false,
  },
  {
    id: 'transfers',
    icon: '⇄',
    title: 'Transfers',
    desc: 'Isolated from I/E totals',
    showFlow: false,
    showInHubGallery: false,
  },
];

/** Hub gallery order follows ANALYSIS_REPORTS (showInHubGallery). */
export const ANALYSIS_HUB_GALLERY: readonly AnalysisReportDef[] =
  ANALYSIS_REPORTS.filter((r) => r.showInHubGallery);

const BY_ID: Record<AnalysisReportId, AnalysisReportDef> = ANALYSIS_REPORTS.reduce(
  (acc, r) => {
    acc[r.id] = r;
    return acc;
  },
  {} as Record<AnalysisReportId, AnalysisReportDef>,
);

export function analysisReportTitle(id: AnalysisReportId): string {
  return BY_ID[id].title;
}

export function analysisReportDef(id: AnalysisReportId): AnalysisReportDef {
  return BY_ID[id];
}

export function analysisReportShowsFlow(id: AnalysisReportId): boolean {
  return BY_ID[id].showFlow;
}

/** Cashback report: type chip without Transfer (transfers never earn). */
export function analysisReportOmitsTransferFlow(id: AnalysisReportId): boolean {
  return id === 'cashback';
}

/** Merged payee / mode / tag breakdown (plus legacy deep-link ids). */
export function analysisReportIsBreakdown(id: AnalysisReportId): boolean {
  return (
    id === 'breakdown' || id === 'tags' || id === 'payees' || id === 'modes'
  );
}

/** Category scope chip — Categories matrix + cash-flow calendar + Investments. */
export function analysisReportShowsCategory(id: AnalysisReportId): boolean {
  return id === 'categories' || id === 'cashflow' || id === 'investments';
}

/** Period-count chip (“4 periods”) — reports whose body is last-N columns/bars. */
export function analysisReportShowsPeriodCount(id: AnalysisReportId): boolean {
  return (
    id === 'categories' ||
    id === 'investments' ||
    id === 'trends' ||
    id === 'compare'
  );
}

/**
 * Last-N columns only where the chip is on screen.
 * Hub and every other report use the one period on the period field.
 */
export function analysisWindowPeriodCount(
  surface: 'hub' | 'report' | 'account-cats',
  reportId: AnalysisReportId | null | undefined,
  periodCount: number,
): number {
  if (surface === 'account-cats') return periodCount;
  if (surface === 'report' && reportId != null && analysisReportShowsPeriodCount(reportId)) {
    return periodCount;
  }
  return 1;
}

/**
 * Shared Analysis period bar (grain + ‹ ›).
 * Hidden on cash-flow calendar — that page’s month nav is the period control.
 */
export function analysisReportShowsPeriodField(id: AnalysisReportId): boolean {
  return id !== 'cashflow';
}

/**
 * Full unpaged cashback lists — unmount the body (spinner) instead of
 * painting hundreds of cards during overlay exit / filter changes.
 */
export function analysisReportDefersHeavyBody(
  id: AnalysisReportId | null | undefined,
): boolean {
  return id === 'cashback' || id === 'cashback-rates';
}

export type AnalysisScopeChromeFlags = {
  showFlow: boolean;
  showCategory: boolean;
  showPeriodCount: boolean;
  showPeriodField: boolean;
};

/**
 * Which scope chips the chrome shows for hub / report / account-matrix.
 * `lockScope` (card statement doorway) hides every chip — window + account
 * are already on the href.
 */
export function analysisScopeChromeFlags(
  variant: 'hub' | 'report' | 'account-cats',
  reportId?: AnalysisReportId | null,
  opts?: { lockScope?: boolean },
): AnalysisScopeChromeFlags {
  if (opts?.lockScope) {
    return {
      showFlow: false,
      showCategory: false,
      showPeriodCount: false,
      showPeriodField: false,
    };
  }
  if (variant === 'hub') {
    return {
      showFlow: true,
      showCategory: false,
      showPeriodCount: false,
      showPeriodField: true,
    };
  }
  if (variant === 'account-cats') {
    return {
      showFlow: true,
      showCategory: true,
      showPeriodCount: true,
      showPeriodField: true,
    };
  }
  if (reportId == null) {
    return {
      showFlow: false,
      showCategory: false,
      showPeriodCount: false,
      showPeriodField: false,
    };
  }
  return {
    showFlow: analysisReportShowsFlow(reportId),
    showCategory: analysisReportShowsCategory(reportId),
    showPeriodCount: analysisReportShowsPeriodCount(reportId),
    showPeriodField: analysisReportShowsPeriodField(reportId),
  };
}

