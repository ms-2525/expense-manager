import type { MasterScope, MasterType } from '@/domain/masters';

/**
 * Labels for Master scope switches and conversion warnings.
 * Category covers subcategories too (single switch).
 */
export const MASTER_TYPE_LABELS: Record<MasterType, string> = {
  category: 'Categories & subcategories',
  subcategory: 'Categories & subcategories',
  payment_mode: 'Payment modes',
  tag: 'Tags',
  payee: 'Payees',
  cashback_rate: 'Cashback rates',
};

/** User-facing labels for Global vs Account-wise. */
export const MASTER_SCOPE_UI = {
  global: 'Global',
  accountWise: 'Account-wise',
} as const;

export function masterScopeUiLabel(scope: MasterScope): string {
  return scope === 'account_wise'
    ? MASTER_SCOPE_UI.accountWise
    : MASTER_SCOPE_UI.global;
}

export function masterTypeLabel(type: MasterType): string {
  return MASTER_TYPE_LABELS[type];
}

export function globalToAccountWiseWarning(params: {
  typeLabel: string;
  accountCount: number;
  masterCount: number;
}): { title: string; message: string; footnote: string } {
  const accounts =
    params.accountCount === 1
      ? '1 account'
      : `${params.accountCount} accounts`;
  const masters =
    params.masterCount === 1 ? '1 item' : `${params.masterCount} items`;
  return {
    title: `Switch ${params.typeLabel} to Account-wise?`,
    message: `Each of your ${accounts} will get its own copy of the current global list (${masters}). Existing transactions will be re-pointed to the matching copy for that account.`,
    footnote:
      'This rewrites master data. You can switch back later, but lists may merge.',
  };
}

export function accountWiseToGlobalWarning(params: {
  typeLabel: string;
  /** Total rows across all accounts (e.g. 9 + 9 = 18). */
  masterCount: number;
  /** Distinct items that remain after merge (e.g. 9). */
  uniqueCount: number;
}): { title: string; message: string; footnote: string } {
  const across =
    params.masterCount === 1
      ? '1 item across accounts'
      : `${params.masterCount} items across accounts`;
  const unique =
    params.uniqueCount === 1
      ? '1 unique item'
      : `${params.uniqueCount} unique items`;
  return {
    title: `Switch ${params.typeLabel} to Global?`,
    message: `${across} will merge into one shared list of ${unique}. Same names (or rates) count once; transactions are re-pointed to the shared rows.`,
    footnote:
      'This rewrites master data. Account-wise lists will no longer be separate.',
  };
}
