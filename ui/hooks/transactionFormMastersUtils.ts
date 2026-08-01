import type { MasterScope } from '@/domain/masters';
import type { MasterScopeMap } from '@/ui/components/TransactionForm';

export function listOptsForMasterScope(scope: MasterScope) {
  return scope === 'account_wise' ? { allAccounts: true as const } : undefined;
}

export function resolveSubcategoryListScope(scopes: MasterScopeMap): MasterScope {
  return scopes.category === 'account_wise' || scopes.subcategory === 'account_wise'
    ? 'account_wise'
    : 'global';
}

export function titleWithTxnId(base: string, displayId: string | null): string {
  return displayId ? `${base} (ID: ${displayId})` : base;
}
