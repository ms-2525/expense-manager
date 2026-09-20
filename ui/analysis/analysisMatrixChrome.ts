/**
 * Shared analysis matrix chrome — Categories, Investments, Cashback rates,
 * calendar Type KPI, Budget pace, Cap buckets.
 *
 * Two layout families, one alignment rule: a logical row’s label cell and
 * data cells must paint at the same Y and height.
 *
 * Sticky split (Categories / Investments / Cashback rates): left labels and
 * the horizontal-scroll cells are separate trees. Both sides of a row use
 * the same `height` (not minHeight). Do not also set that height on a child
 * of a bordered row — the 1px border then makes the data column 1px taller
 * per row, so column 1 ends above column 2.
 *
 * Column wells (calendar Type KPI, Budget pace, Cap buckets): iterate rows,
 * not columns. Each logical row is `analysisMatrixRowAlign` so every cell
 * in that row shares height.
 */

export const ANALYSIS_MATRIX_LABEL_W = 148;
export const ANALYSIS_MATRIX_COL_MIN_W = 104;
export const ANALYSIS_MATRIX_HEADER_H = 50;
export const ANALYSIS_MATRIX_ROW_H = 54;
export const ANALYSIS_MATRIX_FOOTER_H = 48;

/** One logical matrix row — stretch every cell to the tallest in that row. */
export const analysisMatrixRowAlign = {
  flexDirection: 'row',
  alignItems: 'stretch',
} as const;
