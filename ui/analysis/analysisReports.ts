/**
 * Single catalog for Analysis reports — gallery tiles, header titles,
 * and which screens show the Expense | Income flow chrome.
 *
 * Hub gallery (Variant A) shows a subset; stack routes still accept all ids
 * so old deep links / account drills keep working.
 */

export const ANALYSIS_REPORT_IDS = [
  'categories',
  'trends',
  'accounts',
  'tags',
  'payees',
  'modes',
  'top',
  'cashflow',
  'transfers',
  'compare',
] as const;

export type AnalysisReportId = (typeof ANALYSIS_REPORT_IDS)[number];

export type AnalysisReportDef = {
  id: AnalysisReportId;
  icon: string;
  title: string;
  desc: string;
  /** When true, Analysis chrome shows Expense | Income toggle. */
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
    id: 'cashflow',
    icon: '📅',
    title: 'Cash-flow calendar',
    desc: 'Monthly · E / I / T per day',
    showFlow: false,
    showInHubGallery: true,
  },
  {
    id: 'tags',
    icon: '🏷',
    title: 'Tags',
    desc: 'Tag totals across periods',
    showFlow: true,
    showInHubGallery: true,
  },
  {
    id: 'payees',
    icon: '👤',
    title: 'Payees',
    desc: 'Who you paid / received from',
    showFlow: true,
    showInHubGallery: true,
  },
  {
    id: 'modes',
    icon: '💳',
    title: 'Payment modes',
    desc: 'UPI, card, cash…',
    showFlow: true,
    showInHubGallery: true,
  },
  {
    id: 'top',
    icon: '★',
    title: 'Top spends',
    desc: 'Largest transactions in period',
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
  // Hidden from hub gallery (kept for stack deep-links / account drills)
  {
    id: 'trends',
    icon: '📈',
    title: 'Trends',
    desc: 'Income, expense & transfer',
    showFlow: false,
    showInHubGallery: false,
  },
  {
    id: 'accounts',
    icon: '🏦',
    title: 'Accounts',
    desc: 'All accounts · tap for categories',
    showFlow: false,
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

/** Hub gallery order — Categories · Calendar · Tags · Payees · Modes · Top · Compare. */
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

export function analysisReportShowsFlow(id: AnalysisReportId): boolean {
  return BY_ID[id].showFlow;
}

/** @deprecated Prefer ANALYSIS_HUB_GALLERY for hub; ANALYSIS_REPORTS for full catalog. */
export const REPORT_GALLERY = ANALYSIS_HUB_GALLERY;
