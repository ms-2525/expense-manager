/**
 * Labels for transaction search filter chips / active chips (ticket 08a).
 */

import {
  formatIsoRangeForDisplay,
  type DateDisplayFormat,
} from '@/domain/dates';
import {
  formatMoneyMinor,
  formatPercentLabel,
  type AmountDisplayFormat,
} from '@/domain/money';
import {
  allTransactionSearchFields,
  hasCustomTransactionSearchFields,
  type AttachmentPresenceFilter,
  type LinkPresenceFilter,
  type ReconciledFilter,
  type TransactionSearchField,
  type TransactionSearchFilters,
  type TransactionSearchStatus,
  type TransactionSearchTypeFilter,
} from '@/domain/transactions';

/** Filter sheet Search fields chips — what the search box matches. */
export const SEARCH_FIELD_OPTIONS: readonly {
  id: TransactionSearchField;
  label: string;
}[] = [
  { id: 'account', label: 'Account' },
  { id: 'category', label: 'Category' },
  { id: 'subcategory', label: 'Subcategory' },
  { id: 'remarks', label: 'Remarks' },
  { id: 'paymentMode', label: 'Payment mode' },
  { id: 'payee', label: 'Payee' },
  { id: 'tags', label: 'Tags' },
  { id: 'cashback', label: 'Cashback' },
  { id: 'amount', label: 'Amount' },
  { id: 'displayId', label: 'Transaction ID' },
];

export const TYPE_FILTER_OPTIONS: {
  id: TransactionSearchTypeFilter;
  label: string;
  glyph: string;
}[] = [
  { id: 'expense', label: 'Expense', glyph: '↓' },
  { id: 'investment', label: 'Investment', glyph: '◈' },
  { id: 'income', label: 'Income', glyph: '↑' },
  { id: 'transfer', label: 'Transfer', glyph: '⇄' },
];

/** Category / subcategory filter subsections — same split as Type chips. */
export type CategorySearchFlowGroup = Exclude<
  TransactionSearchTypeFilter,
  'transfer'
>;

export const CATEGORY_SEARCH_FLOW_GROUP_ORDER: CategorySearchFlowGroup[] = [
  'expense',
  'investment',
  'income',
];

export function categorySearchFlowGroup(
  kind: 'income' | 'expense',
  isInvestment: boolean,
): CategorySearchFlowGroup {
  if (kind === 'income') return 'income';
  if (isInvestment) return 'investment';
  return 'expense';
}

export type FilterChipFlowSection<T> = {
  id: CategorySearchFlowGroup;
  label: string;
  chips: T[];
};

export function groupFilterChipsByFlow<
  T extends { flowGroup?: CategorySearchFlowGroup },
>(chips: readonly T[]): FilterChipFlowSection<T>[] {
  const buckets: Record<CategorySearchFlowGroup, T[]> = {
    expense: [],
    investment: [],
    income: [],
  };
  for (const chip of chips) {
    buckets[chip.flowGroup ?? 'expense'].push(chip);
  }
  return CATEGORY_SEARCH_FLOW_GROUP_ORDER.flatMap((id) => {
    const groupChips = buckets[id];
    if (groupChips.length === 0) return [];
    const opt = TYPE_FILTER_OPTIONS.find((o) => o.id === id);
    return [
      {
        id,
        label: opt?.label ?? id,
        chips: groupChips,
      },
    ];
  });
}

export const LINK_FILTER_OPTIONS: {
  id: Exclude<LinkPresenceFilter, 'any'>;
  label: string;
}[] = [
  { id: 'has', label: 'Has link' },
  { id: 'none', label: 'No link' },
];

export const ATTACHMENT_FILTER_OPTIONS: {
  id: Exclude<AttachmentPresenceFilter, 'any'>;
  label: string;
}[] = [
  { id: 'has', label: 'Has attachment' },
  { id: 'none', label: 'No attachment' },
];

export const RECONCILED_FILTER_OPTIONS: {
  id: Exclude<ReconciledFilter, 'any'>;
  label: string;
}[] = [
  { id: 'yes', label: 'Reco Tag ✓' },
  { id: 'no', label: 'Reco Tag ✕' },
];

/** Source chips — icons (or M) only in the sheet; labels for a11y + active row. */
export const STATUS_FILTER_OPTIONS: {
  id: TransactionSearchStatus;
  label: string;
}[] = [
  { id: 'sms', label: 'SMS' },
  { id: 'excel_import', label: 'Excel' },
  { id: 'recurring', label: 'Recurring' },
  { id: 'manual', label: 'Manual' },
];

export type FilterChipOption = {
  id: string;
  label: string;
  emoji?: string | null;
  /** Expense / Investment / Income — Category + Subcategory subsections only. */
  flowGroup?: CategorySearchFlowGroup;
};

export type ActiveFilterChip = {
  key: string;
  label: string;
  /** Optional leading emoji — rendered in its own Text (Android clips emoji+latin in one node). */
  emoji?: string | null;
  /** Which filter group to clear partially or wholly. */
  group:
    | 'types'
    | 'dates'
    | 'accounts'
    | 'categories'
    | 'subcategories'
    | 'payees'
    | 'paymentModes'
    | 'tags'
    | 'amount'
    | 'link'
    | 'reconciled'
    | 'attachment'
    | 'statuses'
    | 'archived'
    | 'cashback'
    | 'searchFields';
  /** When set, remove only this id from a multi-select group. */
  removeId?: string;
};

export function buildActiveFilterChips(
  filters: TransactionSearchFilters,
  lookups: {
    accountById: Map<string, FilterChipOption>;
    categoryById: Map<string, FilterChipOption>;
    subcategoryById: Map<string, FilterChipOption>;
    payeeById: Map<string, FilterChipOption>;
    modeById: Map<string, FilterChipOption>;
    tagById: Map<string, FilterChipOption>;
    currencySymbol: string;
    amountDisplayFormat: AmountDisplayFormat;
    dateDisplayFormat: DateDisplayFormat;
  },
): ActiveFilterChip[] {
  const chips: ActiveFilterChip[] = [];

  if (hasCustomTransactionSearchFields(filters.searchFields)) {
    const selected = SEARCH_FIELD_OPTIONS.filter((o) =>
      filters.searchFields.includes(o.id),
    ).map((o) => o.label);
    chips.push({
      key: 'search-fields',
      label: `Search: ${selected.length > 0 ? selected.join(', ') : 'None'}`,
      group: 'searchFields',
    });
  }

  for (const t of filters.types) {
    const opt = TYPE_FILTER_OPTIONS.find((o) => o.id === t);
    chips.push({
      key: `type-${t}`,
      label: opt ? `${opt.glyph} ${opt.label}` : t,
      group: 'types',
      removeId: t,
    });
  }

  if (filters.startDateIso || filters.endDateIso) {
    chips.push({
      key: 'dates',
      label: formatIsoRangeForDisplay(
        filters.startDateIso,
        filters.endDateIso,
        lookups.dateDisplayFormat,
      ),
      group: 'dates',
    });
  }

  if (filters.cashback.kind === 'none') {
    chips.push({
      key: 'cb',
      label: 'No cashback %',
      group: 'cashback',
    });
  } else if (filters.cashback.kind === 'has') {
    chips.push({
      key: 'cb',
      label: 'Has a cashback %',
      group: 'cashback',
    });
  } else if (filters.cashback.kind === 'exact') {
    chips.push({
      key: 'cb',
      label: `${formatPercentLabel(filters.cashback.percentBp)} CB`,
      group: 'cashback',
    });
  }

  for (const id of filters.accountIds) {
    const opt = lookups.accountById.get(id);
    chips.push({
      key: `acct-${id}`,
      label: opt?.label ?? 'Account',
      emoji: opt?.emoji ?? null,
      group: 'accounts',
      removeId: id,
    });
  }

  for (const id of filters.categoryIds) {
    const opt = lookups.categoryById.get(id);
    chips.push({
      key: `cat-${id}`,
      label: opt?.label ?? 'Category',
      emoji: opt?.emoji ?? null,
      group: 'categories',
      removeId: id,
    });
  }

  for (const id of filters.subcategoryIds) {
    const opt = lookups.subcategoryById.get(id);
    chips.push({
      key: `sub-${id}`,
      label: opt?.label ?? 'Subcategory',
      emoji: opt?.emoji ?? null,
      group: 'subcategories',
      removeId: id,
    });
  }

  for (const id of filters.payeeIds) {
    const opt = lookups.payeeById.get(id);
    chips.push({
      key: `pay-${id}`,
      label: opt?.label ?? 'Payee',
      emoji: opt?.emoji ?? null,
      group: 'payees',
      removeId: id,
    });
  }

  for (const id of filters.paymentModeIds) {
    const opt = lookups.modeById.get(id);
    chips.push({
      key: `mode-${id}`,
      label: opt?.label ?? 'Mode',
      emoji: opt?.emoji ?? null,
      group: 'paymentModes',
      removeId: id,
    });
  }

  for (const id of filters.tagIds) {
    const opt = lookups.tagById.get(id);
    chips.push({
      key: `tag-${id}`,
      label: opt?.label ?? 'Tag',
      group: 'tags',
      removeId: id,
    });
  }

  if (filters.minAmountMinor != null || filters.maxAmountMinor != null) {
    const fmt = (m: number) =>
      formatMoneyMinor(m, lookups.currencySymbol, lookups.amountDisplayFormat)
        .text;
    const min =
      filters.minAmountMinor != null ? fmt(filters.minAmountMinor) : '…';
    const max =
      filters.maxAmountMinor != null ? fmt(filters.maxAmountMinor) : '…';
    chips.push({
      key: 'amount',
      label: `${min} – ${max}`,
      group: 'amount',
    });
  }

  if (filters.linkPresence === 'has') {
    chips.push({ key: 'link-has', label: 'Has link', group: 'link' });
  } else if (filters.linkPresence === 'none') {
    chips.push({ key: 'link-none', label: 'No link', group: 'link' });
  }

  if (filters.reconciled === 'yes') {
    chips.push({
      key: 'reco-yes',
      label: 'Reco Tag ✓',
      group: 'reconciled',
    });
  } else if (filters.reconciled === 'no') {
    chips.push({
      key: 'reco-no',
      label: 'Reco Tag ✕',
      group: 'reconciled',
    });
  }

  if (filters.attachmentPresence === 'has') {
    chips.push({
      key: 'att-has',
      label: 'Has attachment',
      group: 'attachment',
    });
  } else if (filters.attachmentPresence === 'none') {
    chips.push({
      key: 'att-none',
      label: 'No attachment',
      group: 'attachment',
    });
  }

  if (filters.hideArchivedAccounts) {
    chips.push({
      key: 'hide-archived',
      label: 'Hide archived accounts',
      group: 'archived',
    });
  }

  for (const s of filters.statuses) {
    const opt = STATUS_FILTER_OPTIONS.find((o) => o.id === s);
    chips.push({
      key: `status-${s}`,
      label: opt?.label ?? s,
      group: 'statuses',
      removeId: s,
    });
  }

  return chips;
}

/** Remove one active chip from applied filters. */
export function removeActiveFilterChip(
  filters: TransactionSearchFilters,
  chip: ActiveFilterChip,
): TransactionSearchFilters {
  const next = { ...filters };
  switch (chip.group) {
    case 'types':
      next.types = next.types.filter((t) => t !== chip.removeId);
      break;
    case 'dates':
      next.startDateIso = null;
      next.endDateIso = null;
      break;
    case 'accounts':
      next.accountIds = next.accountIds.filter((id) => id !== chip.removeId);
      break;
    case 'categories':
      next.categoryIds = next.categoryIds.filter((id) => id !== chip.removeId);
      break;
    case 'subcategories':
      next.subcategoryIds = next.subcategoryIds.filter(
        (id) => id !== chip.removeId,
      );
      break;
    case 'payees':
      next.payeeIds = next.payeeIds.filter((id) => id !== chip.removeId);
      break;
    case 'paymentModes':
      next.paymentModeIds = next.paymentModeIds.filter(
        (id) => id !== chip.removeId,
      );
      break;
    case 'tags':
      next.tagIds = next.tagIds.filter((id) => id !== chip.removeId);
      break;
    case 'amount':
      next.minAmountMinor = null;
      next.maxAmountMinor = null;
      break;
    case 'link':
      next.linkPresence = 'any';
      break;
    case 'reconciled':
      next.reconciled = 'any';
      break;
    case 'attachment':
      next.attachmentPresence = 'any';
      break;
    case 'statuses':
      next.statuses = next.statuses.filter((s) => s !== chip.removeId);
      break;
    case 'archived':
      next.hideArchivedAccounts = false;
      break;
    case 'cashback':
      next.cashback = { kind: 'any' };
      break;
    case 'searchFields':
      next.searchFields = allTransactionSearchFields();
      break;
  }
  return next;
}
