import type { TransactionFormValues } from '../buildTransactionInput';
import {
  applyTransactionFormPatch,
  type MasterScopeMap,
} from '../transactionFormPatch';

const globalScopes: MasterScopeMap = {
  category: 'global',
  subcategory: 'global',
  payment_mode: 'global',
  tag: 'global',
  payee: 'global',
  cashback_rate: 'global',
};

const accountWiseScopes: MasterScopeMap = {
  ...globalScopes,
  category: 'account_wise',
  payment_mode: 'account_wise',
};

const subs = [
  { id: 'sub-food', categoryId: 'cat-food' },
  { id: 'sub-travel', categoryId: 'cat-travel' },
];

function values(over: Partial<TransactionFormValues> = {}): TransactionFormValues {
  return {
    type: 'expense',
    accountId: 'a1',
    transferToAccountId: null,
    categoryId: 'cat-food',
    subcategoryId: 'sub-food',
    amount: '10',
    transactionDate: '2026-01-10',
    transactionTime: '12:00',
    paymentModeId: 'pm-1',
    payeeId: 'pay-1',
    tagIds: ['t1'],
    remarks: 'x',
    cashbackPercent: '5',
    linkedTransactionId: null,
    linkedTransactionLabel: null,
    isReconciled: false,
    ...over,
  };
}

function patch(
  prev: TransactionFormValues,
  partial: Partial<TransactionFormValues>,
  scopes: MasterScopeMap = globalScopes,
) {
  return applyTransactionFormPatch(prev, partial, {
    subcategories: subs,
    masterScopes: scopes,
  });
}

describe('applyTransactionFormPatch — type change', () => {
  it('clears category and subcategory when type changes', () => {
    const next = patch(values(), { type: 'income' });
    expect(next.type).toBe('income');
    expect(next.categoryId).toBeNull();
    expect(next.subcategoryId).toBeNull();
  });

  it('clears transferTo when leaving transfer', () => {
    const prev = values({
      type: 'transfer',
      categoryId: null,
      subcategoryId: null,
      transferToAccountId: 'a2',
    });
    const next = patch(prev, { type: 'expense' });
    expect(next.transferToAccountId).toBeNull();
  });

  it('keeps transferTo when switching into transfer (caller sets separately)', () => {
    const next = patch(values({ transferToAccountId: 'a2' }), {
      type: 'transfer',
    });
    expect(next.type).toBe('transfer');
    expect(next.transferToAccountId).toBe('a2');
    expect(next.categoryId).toBeNull();
  });

  it('does not clear category when type is patched to same value', () => {
    const next = patch(values(), { type: 'expense', amount: '20' });
    expect(next.categoryId).toBe('cat-food');
    expect(next.subcategoryId).toBe('sub-food');
    expect(next.amount).toBe('20');
  });
});

describe('applyTransactionFormPatch — category / subcategory', () => {
  it('clears subcategory when parent no longer matches', () => {
    const next = patch(values(), { categoryId: 'cat-travel' });
    expect(next.categoryId).toBe('cat-travel');
    expect(next.subcategoryId).toBeNull();
  });

  it('keeps subcategory when still under the new category', () => {
    const next = patch(
      values({ categoryId: 'cat-food', subcategoryId: 'sub-food' }),
      { categoryId: 'cat-food', remarks: 'same cat' },
    );
    // categoryId did not change → subcategory clear branch not triggered
    expect(next.subcategoryId).toBe('sub-food');
  });

  it('clears subcategory when category set to null', () => {
    const next = patch(values(), { categoryId: null });
    expect(next.subcategoryId).toBeNull();
  });
});

describe('applyTransactionFormPatch — transfer accounts', () => {
  it('clears To when From is changed to match To', () => {
    const prev = values({
      type: 'transfer',
      accountId: 'a1',
      transferToAccountId: 'a2',
      categoryId: null,
      subcategoryId: null,
    });
    const next = patch(prev, { accountId: 'a2' });
    expect(next.accountId).toBe('a2');
    expect(next.transferToAccountId).toBeNull();
  });

  it('keeps To when From changes to a different third account', () => {
    const prev = values({
      type: 'transfer',
      accountId: 'a1',
      transferToAccountId: 'a2',
      categoryId: null,
      subcategoryId: null,
    });
    const next = patch(prev, { accountId: 'a3' });
    expect(next.transferToAccountId).toBe('a2');
  });
});

describe('applyTransactionFormPatch — account-wise masters', () => {
  it('clears master picks when account changes under account-wise scope', () => {
    const next = patch(values(), { accountId: 'a9' }, accountWiseScopes);
    expect(next.accountId).toBe('a9');
    expect(next.categoryId).toBeNull();
    expect(next.subcategoryId).toBeNull();
    expect(next.paymentModeId).toBeNull();
    expect(next.payeeId).toBeNull();
    expect(next.tagIds).toEqual([]);
  });

  it('does not clear masters when all scopes are global', () => {
    const next = patch(values(), { accountId: 'a9' }, globalScopes);
    expect(next.categoryId).toBe('cat-food');
    expect(next.paymentModeId).toBe('pm-1');
    expect(next.payeeId).toBe('pay-1');
    expect(next.tagIds).toEqual(['t1']);
  });

  it('does not clear masters when accountId is patched to same id', () => {
    const next = patch(values(), { accountId: 'a1', amount: '99' }, accountWiseScopes);
    expect(next.categoryId).toBe('cat-food');
    expect(next.amount).toBe('99');
  });
});

describe('applyTransactionFormPatch — simple fields', () => {
  it('patches amount remarks reconcile link without side effects', () => {
    const next = patch(values(), {
      amount: '42',
      remarks: 'note',
      isReconciled: true,
      linkedTransactionId: 'tx-2',
      linkedTransactionLabel: 'label',
    });
    expect(next.amount).toBe('42');
    expect(next.remarks).toBe('note');
    expect(next.isReconciled).toBe(true);
    expect(next.linkedTransactionId).toBe('tx-2');
    expect(next.categoryId).toBe('cat-food');
  });
});
