/**
 * Pure field-patch rules for TransactionForm.
 * Extracted so R4 splits cannot silently change type/account/master coupling.
 */

import type { MasterScope, MasterType } from '@/domain/masters';
import type { TransactionFormValues } from '@/ui/components/buildTransactionInput';

export type MasterScopeMap = Record<MasterType, MasterScope>;

export type SubcategoryParentRef = {
  id: string;
  categoryId: string;
};

export type ApplyTransactionFormPatchOptions = {
  subcategories: SubcategoryParentRef[];
  masterScopes: MasterScopeMap;
};

/**
 * Apply a partial form update with the same side-effects as TransactionForm.patch.
 */
export function applyTransactionFormPatch(
  prev: TransactionFormValues,
  partial: Partial<TransactionFormValues>,
  options: ApplyTransactionFormPatchOptions,
): TransactionFormValues {
  const next = { ...prev, ...partial };

  // Type change: clear category/sub when switching income↔expense/transfer.
  if (partial.type != null && partial.type !== prev.type) {
    next.categoryId = null;
    next.subcategoryId = null;
    if (partial.type !== 'transfer') {
      next.transferToAccountId = null;
    }
  }

  // Category change: clear subcategory if parent no longer matches.
  if (
    partial.categoryId !== undefined &&
    partial.categoryId !== prev.categoryId
  ) {
    if (next.subcategoryId) {
      const sub = options.subcategories.find((s) => s.id === next.subcategoryId);
      if (!sub || sub.categoryId !== next.categoryId) {
        next.subcategoryId = null;
      }
    }
  }

  // If From account changes and To matched old From, clear To.
  if (
    partial.accountId !== undefined &&
    partial.accountId !== prev.accountId &&
    next.transferToAccountId != null &&
    next.transferToAccountId === partial.accountId
  ) {
    next.transferToAccountId = null;
  }

  // Account-wise masters: account change invalidates previous account's picks.
  if (
    partial.accountId !== undefined &&
    partial.accountId !== prev.accountId
  ) {
    const anyAccountWise = Object.values(options.masterScopes).some(
      (s) => s === 'account_wise',
    );
    if (anyAccountWise) {
      next.categoryId = null;
      next.subcategoryId = null;
      next.paymentModeId = null;
      next.payeeId = null;
      next.tagIds = [];
    }
  }

  return next;
}
