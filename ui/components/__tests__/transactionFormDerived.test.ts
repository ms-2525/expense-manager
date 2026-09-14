import {
  attachmentDraftFingerprint,
  type AttachmentDraftItem,
} from '@/domain/attachments';
import type { Transaction } from '@/storage/local';

import type { TransactionFormValues } from '../buildTransactionInput';
import {
  cashbackRateOptionsFromBp,
  categoryHasSubcategories,
  DEFAULT_MASTER_SCOPES,
  filterCategoryOptionsByType,
  filterSubcategoryOptions,
  filterTransferToOptions,
  isTransactionFormDirty,
  linkExcludeTransactionId,
  liveCashbackDisplay,
  mergeCashbackSelectOptions,
  nextValuesForDefaultAccountSeed,
  nextValuesForLinkedOriginal,
  resolveSubcategoryPickerScope,
  shouldShowLinkCta,
} from '../transactionFormDerived';

function formValues(
  over: Partial<TransactionFormValues> = {},
): TransactionFormValues {
  return {
    type: 'expense',
    accountId: 'a1',
    transferToAccountId: null,
    categoryId: null,
    subcategoryId: null,
    amount: '10',
    transactionDate: '2026-01-10',
    transactionTime: null,
    paymentModeId: null,
    payeeId: null,
    tagIds: [],
    remarks: '',
    cashbackPercent: '',
    linkedTransactionId: null,
    linkedTransactionLabel: null,
    isReconciled: false,
    ...over,
  };
}

function draftItem(id: string, over: Partial<AttachmentDraftItem> = {}): AttachmentDraftItem {
  return {
    id,
    origin: 'new',
    originalFilename: `${id}.jpg`,
    contentType: 'image/jpeg',
    localUri: `file:///${id}`,
    byteSize: 10,
    pendingRemove: false,
    ...over,
  } as AttachmentDraftItem;
}

describe('resolveSubcategoryPickerScope', () => {
  it('is account_wise when category or subcategory scope is account_wise', () => {
    expect(
      resolveSubcategoryPickerScope({
        category: 'account_wise',
        subcategory: 'global',
      }),
    ).toBe('account_wise');
    expect(
      resolveSubcategoryPickerScope({
        category: 'global',
        subcategory: 'account_wise',
      }),
    ).toBe('account_wise');
    expect(
      resolveSubcategoryPickerScope({
        category: 'global',
        subcategory: 'global',
      }),
    ).toBe('global');
  });
});

describe('linkExcludeTransactionId', () => {
  it('excludes real edit ids only', () => {
    expect(linkExcludeTransactionId({ id: 'uuid-real' })).toBe('uuid-real');
  });

  it('does not exclude copy seeds or empty', () => {
    expect(linkExcludeTransactionId({ id: 'copy:T-000001' })).toBeNull();
    expect(linkExcludeTransactionId({ id: 'seed:sms' })).toBeNull();
    expect(linkExcludeTransactionId(null)).toBeNull();
    expect(linkExcludeTransactionId(undefined)).toBeNull();
    expect(linkExcludeTransactionId({ id: '' })).toBeNull();
  });
});

describe('isTransactionFormDirty', () => {
  it('is clean when values and attachment fingerprint match baseline', () => {
    const v = formValues();
    const draft: AttachmentDraftItem[] = [];
    expect(
      isTransactionFormDirty(v, v, draft, attachmentDraftFingerprint(draft)),
    ).toBe(false);
  });

  it('is dirty when a field changes', () => {
    const baseline = formValues();
    const current = formValues({ amount: '11' });
    expect(
      isTransactionFormDirty(
        current,
        baseline,
        [],
        attachmentDraftFingerprint([]),
      ),
    ).toBe(true);
  });

  it('is dirty when attachment draft changes', () => {
    const v = formValues();
    const baselineFp = attachmentDraftFingerprint([]);
    const draft = [draftItem('att-1')];
    expect(isTransactionFormDirty(v, v, draft, baselineFp)).toBe(true);
  });
});

describe('filterTransferToOptions', () => {
  const opts = [
    { value: 'a1', label: 'Bank' },
    { value: 'a2', label: 'Cash' },
  ];

  it('hides From account', () => {
    expect(filterTransferToOptions(opts, 'a1').map((o) => o.value)).toEqual([
      'a2',
    ]);
  });

  it('returns all when From is null', () => {
    expect(filterTransferToOptions(opts, null)).toEqual(opts);
  });
});

describe('filterCategoryOptionsByType / filterSubcategoryOptions', () => {
  const cats = [
    { id: 'ce', kind: 'expense' },
    { id: 'ci', kind: 'income' },
  ];
  const catOpts = [
    { value: 'ce', label: 'Food' },
    { value: 'ci', label: 'Salary' },
  ];
  const subs = [
    { id: 's1', categoryId: 'ce' },
    { id: 's2', categoryId: 'ci' },
  ];
  const subOpts = [
    { value: 's1', label: 'Lunch' },
    { value: 's2', label: 'Bonus' },
  ];

  it('filters categories by income/expense and empties for transfer', () => {
    expect(
      filterCategoryOptionsByType(catOpts, cats, 'expense').map((o) => o.value),
    ).toEqual(['ce']);
    expect(
      filterCategoryOptionsByType(catOpts, cats, 'income').map((o) => o.value),
    ).toEqual(['ci']);
    expect(filterCategoryOptionsByType(catOpts, cats, 'transfer')).toEqual([]);
  });

  it('filters subs by selected category', () => {
    expect(
      filterSubcategoryOptions(subOpts, subs, 'ce').map((o) => o.value),
    ).toEqual(['s1']);
    expect(filterSubcategoryOptions(subOpts, subs, null)).toEqual([]);
  });

  it('categoryHasSubcategories', () => {
    expect(categoryHasSubcategories(subs, 'ce')).toBe(true);
    expect(categoryHasSubcategories(subs, 'missing')).toBe(false);
    expect(categoryHasSubcategories(subs, null)).toBe(false);
  });
});

describe('cashback options + live display', () => {
  it('builds rate options from bp', () => {
    expect(cashbackRateOptionsFromBp([{ percentBp: 500 }])).toEqual([
      { value: '5', label: expect.any(String) },
    ]);
  });

  it('prepends free-typed percent not in list', () => {
    const rates = [{ value: '5', label: '5%' }];
    expect(mergeCashbackSelectOptions(rates, '7.5')[0]).toEqual({
      value: '7.5',
      label: '7.5%',
    });
    expect(mergeCashbackSelectOptions(rates, '5')).toEqual(rates);
    expect(mergeCashbackSelectOptions(rates, '')).toEqual(rates);
  });

  it('liveCashbackDisplay signs expense vs income', () => {
    const exp = liveCashbackDisplay('100', '5', 'expense', 'western', '₹');
    expect(exp).not.toBeNull();
    expect(exp!.text.length).toBeGreaterThan(0);

    const inc = liveCashbackDisplay('100', '5', 'income', 'western', '₹');
    expect(inc).not.toBeNull();

    expect(liveCashbackDisplay('', '5', 'expense', 'western', '₹')?.minor).toBe(
      0,
    );
    expect(liveCashbackDisplay('100', '', 'expense', 'western', '₹')).toBeNull();
    expect(liveCashbackDisplay('100', '0', 'expense', 'western', '₹')?.minor).toBe(
      0,
    );
  });
});

describe('linked original / default account / link CTA', () => {
  const original = {
    id: 'orig',
    userId: 'u',
    displayId: 'T-000010',
    transactionDate: '2026-02-01',
    transactionTime: null,
    sortKey: 1,
    type: 'expense' as const,
    incomeAmountMinor: 0,
    expenseAmountMinor: 5000,
    transferAmountMinor: 0,
    outflowAccountId: 'card',
    inflowAccountId: null,
    categoryId: null,
    subcategoryId: null,
    paymentModeId: null,
    payeeId: null,
    remarks: 'shop',
    cashbackPercentBp: 0,
    rewardPointValuePaise: 100,
    linkedTransactionId: null,
    isReconciled: false,
    status: 'manual' as const,
    smsBody: null,
    recurringTemplateId: null,
    createdAt: 't',
    updatedAt: 't',
    tagIds: [],
  } satisfies Transaction;

  it('nextValuesForLinkedOriginal seeds add refund', () => {
    const prev = formValues({ accountId: null });
    const next = nextValuesForLinkedOriginal(
      prev,
      original,
      null,
      '₹',
      'western',
      'DD-MM-YYYY',
    );
    expect(next).not.toBeNull();
    expect(next!.type).toBe('expense');
    expect(next!.linkedTransactionId).toBe('orig');
    expect(next!.accountId).toBe('card');
  });

  it('nextValuesForLinkedOriginal refreshes label on edit child only', () => {
    const initial = { ...original, id: 'child', linkedTransactionId: 'orig' };
    const prev = formValues({
      linkedTransactionId: 'orig',
      linkedTransactionLabel: 'stale',
    });
    const next = nextValuesForLinkedOriginal(
      prev,
      original,
      initial,
      '₹',
      'western',
      'DD-MM-YYYY',
    );
    expect(next).not.toBeNull();
    expect(next!.linkedTransactionLabel).not.toBe('stale');
  });

  it('nextValuesForLinkedOriginal no-ops for unrelated edit', () => {
    const initial = { ...original, id: 'other', linkedTransactionId: null };
    const prev = formValues();
    expect(
      nextValuesForLinkedOriginal(
        prev,
        original,
        initial,
        '₹',
        'western',
        'DD-MM-YYYY',
      ),
    ).toBeNull();
  });

  it('nextValuesForDefaultAccountSeed only for new blank account', () => {
    expect(
      nextValuesForDefaultAccountSeed(formValues({ accountId: null }), null, 'def'),
    ).toEqual(expect.objectContaining({ accountId: 'def' }));
    expect(
      nextValuesForDefaultAccountSeed(formValues({ accountId: 'a1' }), null, 'def'),
    ).toBeNull();
    expect(
      nextValuesForDefaultAccountSeed(
        formValues({ accountId: null }),
        original,
        'def',
      ),
    ).toBeNull();
  });

  it('shouldShowLinkCta only on unlinked add', () => {
    expect(shouldShowLinkCta(null, null)).toBe(true);
    expect(shouldShowLinkCta(null, 'x')).toBe(false);
    expect(shouldShowLinkCta(original, null)).toBe(false);
  });

  it('DEFAULT_MASTER_SCOPES are all global', () => {
    expect(Object.values(DEFAULT_MASTER_SCOPES).every((s) => s === 'global')).toBe(
      true,
    );
  });
});
