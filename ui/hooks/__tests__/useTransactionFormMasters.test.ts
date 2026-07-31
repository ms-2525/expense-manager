import {
  resolveSubcategoryListScope,
  titleWithTxnId,
} from '../transactionFormMastersUtils';
import type { MasterScopeMap } from '@/ui/components/TransactionForm';

function scopes(partial: Partial<MasterScopeMap>): MasterScopeMap {
  return {
    category: 'global',
    subcategory: 'global',
    payment_mode: 'global',
    tag: 'global',
    payee: 'global',
    cashback_rate: 'global',
    ...partial,
  };
}

describe('resolveSubcategoryListScope', () => {
  it('uses allAccounts when category or subcategory is individual', () => {
    expect(resolveSubcategoryListScope(scopes({}))).toBe('global');
    expect(
      resolveSubcategoryListScope(scopes({ category: 'individual' })),
    ).toBe('individual');
    expect(
      resolveSubcategoryListScope(scopes({ subcategory: 'individual' })),
    ).toBe('individual');
  });
});

describe('titleWithTxnId', () => {
  it('appends display id when present', () => {
    expect(titleWithTxnId('New transaction', 'T-000001')).toBe(
      'New transaction (ID: T-000001)',
    );
    expect(titleWithTxnId('New transaction', null)).toBe('New transaction');
  });
});
