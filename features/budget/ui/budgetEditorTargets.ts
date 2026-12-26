/**
 * Shared Budget editor target/option builders for the Budget tab and its
 * full-page transaction drill route.
 */

import { masterOptionLabel } from '@/ui/components/transactionFormOptionLabels';

import type { BudgetEditorTarget } from './BudgetEditor';
import type { BudgetPaintCard } from './budgetPaint';
import type { useBudgetPage } from './useBudgetPage';

type BudgetPageApi = ReturnType<typeof useBudgetPage>;

export function budgetEditTargetForCard(
  page: BudgetPageApi,
  card: BudgetPaintCard,
): BudgetEditorTarget | null {
  const row = page.rows.find((r) => r.id === card.id);
  if (!row) return null;
  const parent = row.parentBudgetId
    ? (page.rows.find((r) => r.id === row.parentBudgetId) ?? null)
    : null;
  return { mode: 'edit', row, flow: page.flow, parent };
}

export function budgetEditorSubcategoryOptions(
  page: BudgetPageApi,
  editor: BudgetEditorTarget | null,
): Array<{ value: string; label: string }> {
  if (editor == null) return [];
  const editorParentId =
    editor.mode === 'create-sub'
      ? editor.parent.id
      : editor.mode === 'edit'
        ? (editor.row.parentBudgetId ?? editor.row.id)
        : null;
  const editorCategoryId =
    editor.mode === 'create-sub'
      ? editor.parent.categoryId
      : editor.mode === 'edit'
        ? editor.row.categoryId
        : null;
  const slicedSubIds = new Set(
    page.rows
      .filter((r) => r.parentBudgetId === editorParentId && r.subcategoryId)
      .map((r) => r.subcategoryId as string),
  );
  if (editor.mode === 'edit' && editor.row.subcategoryId) {
    slicedSubIds.delete(editor.row.subcategoryId);
  }
  return page.subcategories
    .filter(
      (sub) =>
        sub.categoryId === editorCategoryId && !slicedSubIds.has(sub.id),
    )
    .map((sub) => ({
      value: sub.id,
      label: masterOptionLabel(sub.icon, sub.name),
    }));
}
