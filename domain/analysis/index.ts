export {
  ANALYSIS_GRAINS,
  buildAnalysisWindow,
  formatGrainLabel,
  periodRangeLabel,
  type AnalysisGrain,
  type AnalysisPeriod,
  type AnalysisWindow,
} from './periods';

export {
  buildCategoryMatrix,
  buildCompareRows,
  buildCalendarDayCells,
  buildTrendSeries,
  buildTopCategoryRankings,
  buildTopChanges,
  type CategoryMatrixRow,
  type CompareRow,
  type CalendarDayCell,
  type TrendSeriesPoint,
  type CategoryRankEntry,
} from './aggregation';

export {
  computeTransferTotals,
  todayIsoLocal,
  type AnalysisLine,
  type AnalysisTotals,
} from './lines';
