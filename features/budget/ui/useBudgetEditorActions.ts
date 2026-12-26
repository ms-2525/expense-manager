/**
 * Save / delete handling shared by the Budget tab and the full-page Budget
 * drill route editor overlay.
 */

import { useState } from 'react';
import { ZodError } from 'zod';

import type { BudgetWriteInput } from '../storage/store';
import { BudgetConstraintError } from '../domain';
import type { BudgetEditorTarget } from './BudgetEditor';
import { budgetWriteNotice } from './budgetNotices';
import type { useBudgetPage } from './useBudgetPage';

type BudgetPageApi = ReturnType<typeof useBudgetPage>;

export function useBudgetEditorActions({
  page,
  showNotice,
  showError,
}: {
  page: BudgetPageApi;
  showNotice: (title: string, message: string) => void;
  showError: (title: string, error: unknown) => void;
}) {
  const [editor, setEditor] = useState<BudgetEditorTarget | null>(null);
  const [saving, setSaving] = useState(false);

  async function save(input: BudgetWriteInput) {
    const id = editor?.mode === 'edit' ? editor.row.id : null;
    setSaving(true);
    try {
      await page.saveRow(id, input);
      setEditor(null);
    } catch (e) {
      if (e instanceof ZodError) {
        showNotice(
          'Check your details',
          e.issues[0]?.message ?? 'Please check the form.',
        );
        return;
      }
      if (e instanceof BudgetConstraintError) {
        const name =
          page.categoryOptions.find((o) => o.value === input.categoryId)
            ?.label ?? 'This category';
        const copy = budgetWriteNotice(
          e,
          name,
          page.currencySymbol,
          page.amountFormat,
        );
        showNotice(copy.title, copy.message);
      } else {
        showError('Could not save', e);
      }
    } finally {
      setSaving(false);
    }
  }

  async function remove() {
    if (editor?.mode !== 'edit') return;
    setSaving(true);
    try {
      await page.removeRow(editor.row.id);
      setEditor(null);
    } catch (e) {
      showError('Could not delete', e);
    } finally {
      setSaving(false);
    }
  }

  return { editor, setEditor, saving, save, remove };
}
