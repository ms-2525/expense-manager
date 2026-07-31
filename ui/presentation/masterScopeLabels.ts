import type { MasterType } from '@/domain/masters';

export const MASTER_TYPE_LABELS: Record<MasterType, string> = {
  category: 'Categories',
  subcategory: 'Subcategories',
  payment_mode: 'Payment modes',
  tag: 'Tags',
  payee: 'Payees',
  cashback_rate: 'Cashback rates',
};

export function masterTypeLabel(type: MasterType): string {
  return MASTER_TYPE_LABELS[type];
}

export function globalToIndividualWarning(params: {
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
    title: `Switch ${params.typeLabel} to Individual?`,
    message: `Each of your ${accounts} will get its own copy of the current global list (${masters}). Existing transactions will be re-pointed to the matching copy for that account.`,
    footnote:
      'This rewrites master data. You can switch back later, but lists may merge.',
  };
}

export function individualToGlobalWarning(params: {
  typeLabel: string;
}): { title: string; message: string; footnote: string } {
  return {
    title: `Switch ${params.typeLabel} to Global?`,
    message: `Unique names (or rates) across all accounts become one shared list. Duplicates merge; transactions are re-pointed to the shared rows.`,
    footnote:
      'This rewrites master data. Per-account lists will no longer be separate.',
  };
}
