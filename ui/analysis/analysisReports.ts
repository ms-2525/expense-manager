/**
 * Single catalog for Analysis reports — gallery tiles, header titles,
 * and which screens show the Expense | Income flow chrome.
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
};

/** Ordered gallery + source of truth for titles / flow chrome. */
export const ANALYSIS_REPORTS: readonly AnalysisReportDef[] = [
  {
    id: 'categories',
    icon: '🌐',
    title: 'Categories',
    desc: 'Cat × subcat matrix · last 4',
    showFlow: true,
  },
  {
    id: 'trends',
    icon: '📈',
    title: 'Trends',
    desc: 'Income, expense & transfer',
    showFlow: false,
  },
  {
    id: 'accounts',
    icon: '🏦',
    title: 'Accounts',
    desc: 'All accounts · tap for categories',
    showFlow: false,
  },
  {
    id: 'tags',
    icon: '🏷',
    title: 'Tags',
    desc: 'Tag totals across periods',
    showFlow: true,
  },
  {
    id: 'payees',
    icon: '👤',
    title: 'Payees',
    desc: 'Who you paid / received from',
    showFlow: true,
  },
  {
    id: 'modes',
    icon: '💳',
    title: 'Payment modes',
    desc: 'UPI, card, cash…',
    showFlow: true,
  },
  {
    id: 'top',
    icon: '★',
    title: 'Top spends',
    desc: 'Largest transactions in period',
    showFlow: false,
  },
  {
    id: 'cashflow',
    icon: '📅',
    title: 'Cash-flow calendar',
    desc: 'Monthly · E / I / T per day',
    showFlow: false,
  },
  {
    id: 'transfers',
    icon: '⇄',
    title: 'Transfers',
    desc: 'Isolated from I/E totals',
    showFlow: false,
  },
  {
    id: 'compare',
    icon: '⇆',
    title: 'Compare periods',
    desc: 'Pick two periods · side-by-side + net',
    showFlow: false,
  },
];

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

/** @deprecated Prefer ANALYSIS_REPORTS — kept for call sites that expect the old name. */
export const REPORT_GALLERY = ANALYSIS_REPORTS;
