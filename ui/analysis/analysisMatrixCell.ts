/**
 * Matrix cell drill payload — always category/subcategory **ids** (names for display only).
 */

export type AnalysisMatrixCellPress = {
  categoryId: string;
  categoryName: string;
  /** Null = whole category row; set for sub row (incl. “No subcategory”). */
  subcategoryId: string | null;
  subcategoryName: string | null;
  periodLabel: string;
};
