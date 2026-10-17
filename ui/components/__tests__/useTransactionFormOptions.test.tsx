/**
 * Live form options must show the same ids as the pure filters.
 * Scope and Inv / account grouping stay in the hook; the filters do not.
 */

import React from 'react';
import renderer, { act } from 'react-test-renderer';

import {
  filterMastersForScope,
  resolveMasterOwnerAccountId,
} from '@/domain/masters';
import type { AmountDisplayFormat } from '@/domain/money';
import type {
  Account,
  Category,
  Subcategory,
} from '@/storage/local';
import { buildAccountSelectOptions } from '@/ui/components/buildAccountSelectOptions';
import type { SelectOption } from '@/ui/components/SelectField';
import * as transactionFormDerived from '@/ui/components/transactionFormDerived';
import {
  DEFAULT_MASTER_SCOPES,
  filterCategoryOptionsByType,
  filterSubcategoryOptions,
  filterTransferToOptions,
  resolveSubcategoryPickerScope,
} from '@/ui/components/transactionFormDerived';
import { masterOptionLabel } from '@/ui/components/transactionFormOptionLabels';

import {
  useTransactionFormOptions,
  type UseTransactionFormOptionsArgs,
  type UseTransactionFormOptionsResult,
} from '../useTransactionFormOptions';

const amountDisplayFormat: AmountDisplayFormat = 'western';

function account(over: Partial<Account> & Pick<Account, 'id' | 'name'>): Account {
  return {
    userId: 'u',
    type: 'Bank',
    isCreditCard: false,
    openingBalanceMinor: 0,
    openingAsOfDate: '2026-01-01',
    creditLimitMinor: null,
    billingCycleDay: null,
    paymentDueDay: null,
    minimumBalanceMinor: null,
    colorHex: null,
    icon: null,
    sortOrder: 0,
    rewardPointValuePaise: 100,
    isArchived: false,
    createdAt: 't',
    updatedAt: 't',
    ...over,
  };
}

function category(
  over: Partial<Category> & Pick<Category, 'id' | 'name' | 'kind'>,
): Category {
  return {
    userId: 'u',
    accountId: null,
    isSystem: false,
    isInvestment: false,
    icon: null,
    sortOrder: 0,
    ...over,
  };
}

function subcategory(
  over: Partial<Subcategory> & Pick<Subcategory, 'id' | 'name' | 'categoryId'>,
): Subcategory {
  return {
    userId: 'u',
    accountId: null,
    icon: null,
    sortOrder: 0,
    ...over,
  };
}

const accounts = [
  account({ id: 'a1', name: 'HDFC', type: 'Bank' }),
  account({ id: 'a2', name: 'Wallet', type: 'Cash' }),
  account({ id: 'a3', name: 'SBI', type: 'Bank' }),
];

const categories = [
  category({ id: 'food', name: 'Food', kind: 'expense' }),
  category({
    id: 'salary',
    name: 'Salary',
    kind: 'income',
    isInvestment: true,
  }),
  category({ id: 'sip', name: 'SIP', kind: 'expense', isInvestment: true }),
  category({
    id: 'travel',
    name: 'Travel',
    kind: 'expense',
    accountId: 'a2',
  }),
];

const subcategories = [
  subcategory({ id: 'lunch', name: 'Lunch', categoryId: 'food' }),
  subcategory({ id: 'bonus', name: 'Bonus', categoryId: 'salary' }),
  subcategory({ id: 'groceries', name: 'Groceries', categoryId: 'food' }),
  subcategory({
    id: 'away',
    name: 'Away',
    categoryId: 'food',
    accountId: 'a2',
  }),
];

const typeOrder = [{ name: 'Bank' }, { name: 'Cash' }];

function args(
  over: Omit<Partial<UseTransactionFormOptionsArgs>, 'values'> & {
    values?: Partial<UseTransactionFormOptionsArgs['values']>;
  } = {},
): UseTransactionFormOptionsArgs {
  const { values: valueOver, ...rest } = over;
  const values: UseTransactionFormOptionsArgs['values'] = {
    type: 'expense',
    accountId: 'a1',
    transferToAccountId: null,
    categoryId: 'food',
    amount: '10',
    cashbackPercent: '',
    ...valueOver,
  };
  return {
    accounts,
    accountTypes: typeOrder,
    groupAccountsByType: false,
    categories,
    subcategories,
    paymentModes: [],
    payees: [],
    tags: [],
    cashbackRates: [],
    masterScopes: DEFAULT_MASTER_SCOPES,
    amountDisplayFormat,
    currencySymbol: '₹',
    ...rest,
    values,
  };
}

function masterOwner(input: UseTransactionFormOptionsArgs): string | null {
  const { type, accountId, transferToAccountId } = input.values;
  const outflow = type === 'income' ? null : accountId;
  const inflow =
    type === 'income' ? accountId : type === 'transfer' ? transferToAccountId : null;
  return resolveMasterOwnerAccountId(type, outflow, inflow);
}

function helperCategoryIds(input: UseTransactionFormOptionsArgs): string[] {
  const scoped = filterMastersForScope(
    input.categories,
    input.masterScopes.category,
    masterOwner(input),
  );
  const options = scoped.map((c) => ({
    value: c.id,
    label: masterOptionLabel(c.icon, c.name),
  }));
  return filterCategoryOptionsByType(options, scoped, input.values.type).map(
    (o) => o.value,
  );
}

function helperSubIds(input: UseTransactionFormOptionsArgs): string[] {
  const scope = resolveSubcategoryPickerScope(input.masterScopes);
  const scoped = filterMastersForScope(
    input.subcategories,
    scope,
    masterOwner(input),
  );
  const options = scoped.map((s) => ({
    value: s.id,
    label: masterOptionLabel(s.icon, s.name),
  }));
  return filterSubcategoryOptions(options, scoped, input.values.categoryId).map(
    (o) => o.value,
  );
}

function helperTransferOptions(
  input: UseTransactionFormOptionsArgs,
): SelectOption[] {
  return filterTransferToOptions(
    buildAccountSelectOptions({
      accounts: input.accounts,
      groupByType: input.groupAccountsByType ?? false,
      typeOrder: input.accountTypes ?? [],
    }),
    input.values.accountId,
  );
}

function renderOptions(
  input: UseTransactionFormOptionsArgs,
): UseTransactionFormOptionsResult {
  const apiRef: { current: UseTransactionFormOptionsResult | null } = {
    current: null,
  };
  function Probe() {
    apiRef.current = useTransactionFormOptions(input);
    return null;
  }
  act(() => {
    renderer.create(React.createElement(Probe));
  });
  if (apiRef.current == null) throw new Error('hook did not mount');
  return apiRef.current;
}

describe('useTransactionFormOptions filters', () => {
  it('expense, income, and transfer category ids match the helper', () => {
    const expense = args();
    const expenseResult = renderOptions(expense);
    expect(expenseResult.categoryOptions.map((o) => o.value)).toEqual([
      'food',
      'sip',
    ]);
    expect(expenseResult.categoryOptions.map((o) => o.value)).toEqual(
      helperCategoryIds(expense),
    );
    expect(
      expenseResult.categoryOptions.map((o) => o.badgeLabel),
    ).toEqual([undefined, 'Inv']);

    const income = args({
      values: { type: 'income', categoryId: 'salary', accountId: 'a1' },
    });
    const incomeResult = renderOptions(income);
    expect(incomeResult.categoryOptions.map((o) => o.value)).toEqual([
      'salary',
    ]);
    expect(incomeResult.categoryOptions.map((o) => o.badgeLabel)).toEqual([
      undefined,
    ]);
    expect(incomeResult.categoryOptions.map((o) => o.value)).toEqual(
      helperCategoryIds(income),
    );

    const transfer = args({
      values: { type: 'transfer', categoryId: 'food', accountId: 'a1' },
    });
    const transferResult = renderOptions(transfer);
    expect(transferResult.categoryOptions).toEqual([]);
    expect(transferResult.categoryOptions.map((o) => o.value)).toEqual(
      helperCategoryIds(transfer),
    );
  });

  it('subcategories are children of the selected category only', () => {
    const food = args({ values: { categoryId: 'food' } });
    const foodResult = renderOptions(food);
    expect(foodResult.subOptions.map((o) => o.value)).toEqual([
      'lunch',
      'groceries',
    ]);
    expect(foodResult.subOptions.map((o) => o.value)).toEqual(helperSubIds(food));

    const salary = args({
      values: { type: 'income', categoryId: 'salary' },
    });
    expect(renderOptions(salary).subOptions.map((o) => o.value)).toEqual([
      'bonus',
    ]);
    expect(renderOptions(salary).subOptions.map((o) => o.value)).toEqual(
      helperSubIds(salary),
    );

    const cleared = args({ values: { categoryId: null } });
    expect(renderOptions(cleared).subOptions).toEqual([]);
    expect(renderOptions(cleared).subOptions.map((o) => o.value)).toEqual(
      helperSubIds(cleared),
    );
  });

  it('transfer To hides From and keeps grouping headers', () => {
    const flat = args({
      values: { type: 'transfer', accountId: 'a1', categoryId: null },
    });
    const flatResult = renderOptions(flat);
    expect(flatResult.transferToOptions.map((o) => o.value)).toEqual([
      'a2',
      'a3',
    ]);
    expect(flatResult.accountOptions.map((o) => o.value)).toEqual([
      'a1',
      'a2',
      'a3',
    ]);
    expect(flatResult.transferToOptions).toEqual(helperTransferOptions(flat));

    const grouped = args({
      groupAccountsByType: true,
      values: { type: 'transfer', accountId: 'a2', categoryId: null },
    });
    const groupedResult = renderOptions(grouped);
    expect(
      groupedResult.transferToOptions.map((o) => ({
        value: o.value,
        sectionHeader: o.sectionHeader,
      })),
    ).toEqual([
      { value: 'a1', sectionHeader: 'Bank' },
      { value: 'a3', sectionHeader: 'Bank' },
    ]);
    expect(groupedResult.transferToOptions).toEqual(
      helperTransferOptions(grouped),
    );

    const openFrom = args({
      groupAccountsByType: true,
      values: { type: 'transfer', accountId: null, categoryId: null },
    });
    const openResult = renderOptions(openFrom);
    expect(openResult.transferToOptions.map((o) => o.value)).toEqual([
      'a1',
      'a3',
      'a2',
    ]);
    expect(openResult.transferToOptions).toEqual(helperTransferOptions(openFrom));
  });

  it('account-wise scope still matches helper ids', () => {
    const scoped = args({
      masterScopes: {
        ...DEFAULT_MASTER_SCOPES,
        category: 'account_wise',
        subcategory: 'global',
      },
      values: {
        type: 'expense',
        accountId: 'a2',
        categoryId: 'food',
      },
    });
    const result = renderOptions(scoped);
    expect(result.categoryOptions.map((o) => o.value)).toEqual(['travel']);
    expect(result.categoryOptions.map((o) => o.value)).toEqual(
      helperCategoryIds(scoped),
    );
    expect(result.subOptions.map((o) => o.value)).toEqual(['away']);
    expect(result.subOptions.map((o) => o.value)).toEqual(helperSubIds(scoped));
  });

  it('calls the shared filters with scoped options, not a pre-filtered list', () => {
    const categorySpy = jest.spyOn(
      transactionFormDerived,
      'filterCategoryOptionsByType',
    );
    const subSpy = jest.spyOn(
      transactionFormDerived,
      'filterSubcategoryOptions',
    );
    const transferSpy = jest.spyOn(
      transactionFormDerived,
      'filterTransferToOptions',
    );
    try {
      const input = args();
      const result = renderOptions(input);
      const categoryCall = categorySpy.mock.calls.at(-1);
      const subCall = subSpy.mock.calls.at(-1);
      const transferCall = transferSpy.mock.calls.at(-1);
      expect(categoryCall?.[0].map((o) => o.value)).toEqual([
        'food',
        'salary',
        'sip',
      ]);
      expect(categoryCall?.[1].map((c) => c.id)).toEqual([
        'food',
        'salary',
        'sip',
      ]);
      expect(categoryCall?.[2]).toBe('expense');
      expect(subCall?.[0].map((o) => o.value)).toEqual([
        'lunch',
        'bonus',
        'groceries',
      ]);
      expect(subCall?.[2]).toBe('food');
      expect(transferCall?.[0].map((o) => o.value)).toEqual(['a1', 'a2', 'a3']);
      expect(transferCall?.[1]).toBe('a1');
      expect(result.categoryOptions.map((o) => o.value)).toEqual(
        helperCategoryIds(input),
      );
      expect(result.subOptions.map((o) => o.value)).toEqual(helperSubIds(input));
      expect(result.transferToOptions.map((o) => o.value)).toEqual(['a2', 'a3']);
    } finally {
      categorySpy.mockRestore();
      subSpy.mockRestore();
      transferSpy.mockRestore();
    }
  });
});
