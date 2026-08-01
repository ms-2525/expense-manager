/**
 * Labels for transaction search filter chips / active chips (ticket 08a).
 */

import {
  formatIsoForDisplay,
  type DateDisplayFormat,
} from '@/domain/dates';
import {
  formatMoneyMinor,
  type AmountDisplayFormat,
} from '@/domain/money';
import type {
  LinkPresenceFilter,
  ReconciledFilter,
  TransactionSearchFilters,
} from '@/domain/transactions';
import type { TransactionType } from '@/domain/transactions';

export const TYPE_FILTER_OPTIONS: {
  id: TransactionType;
  label: string;
  glyph: string;
}[] = [
  { id: 'expense', label: 'Expense', glyph: '↓' },
  { id: 'income', label: 'Income', glyph: '↑' },
  { id: 'transfer', label: 'Transfer', glyph: '⇄' },
];

export const LINK_FILTER_OPTIONS: {
  id: Exclude<LinkPresenceFilter, 'any'>;
  label: string;
}[] = [
  { id: 'has', label: 'Has link' },
  { id: 'none', label: 'No link' },
];

export const RECONCILED_FILTER_OPTIONS: {
  id: Exclude<ReconciledFilter, 'any'>;
  label: string;
}[] = [
  { id: 'yes', label: 'Reco Tag ✓' },
  { id: 'no', label: 'Reco Tag ✕' },
];

export type FilterChipOption = {
  id: string;
  label: string;
  emoji?: string | null;
};

export type ActiveFilterChip = {
  key: string;
  label: string;
  /** Which filter group to clear partially or wholly. */
  group:
    | 'types'
    | 'dates'
    | 'accounts'
    | 'categories'
    | 'subcategories'
    | 'payees'
    | 'paymentModes'
    | 'amount'
    | 'link'
    | 'reconciled';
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
    currencySymbol: string;
    amountDisplayFormat: AmountDisplayFormat;
    dateDisplayFormat: DateDisplayFormat;
  },
): ActiveFilterChip[] {
  const chips: ActiveFilterChip[] = [];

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
    const start = filters.startDateIso
      ? formatIsoForDisplay(filters.startDateIso, lookups.dateDisplayFormat)
      : '…';
    const end = filters.endDateIso
      ? formatIsoForDisplay(filters.endDateIso, lookups.dateDisplayFormat)
      : '…';
    chips.push({
      key: 'dates',
      label: start === end ? start : `${start} – ${end}`,
      group: 'dates',
    });
  }

  for (const id of filters.accountIds) {
    const opt = lookups.accountById.get(id);
    const emoji = opt?.emoji ? `${opt.emoji} ` : '';
    chips.push({
      key: `acct-${id}`,
      label: `${emoji}${opt?.label ?? 'Account'}`,
      group: 'accounts',
      removeId: id,
    });
  }

  for (const id of filters.categoryIds) {
    const opt = lookups.categoryById.get(id);
    const emoji = opt?.emoji ? `${opt.emoji} ` : '';
    chips.push({
      key: `cat-${id}`,
      label: `${emoji}${opt?.label ?? 'Category'}`,
      group: 'categories',
      removeId: id,
    });
  }

  for (const id of filters.subcategoryIds) {
    const opt = lookups.subcategoryById.get(id);
    const emoji = opt?.emoji ? `${opt.emoji} ` : '';
    chips.push({
      key: `sub-${id}`,
      label: `${emoji}${opt?.label ?? 'Subcategory'}`,
      group: 'subcategories',
      removeId: id,
    });
  }

  for (const id of filters.payeeIds) {
    const opt = lookups.payeeById.get(id);
    const emoji = opt?.emoji ? `${opt.emoji} ` : '';
    chips.push({
      key: `pay-${id}`,
      label: `${emoji}${opt?.label ?? 'Payee'}`,
      group: 'payees',
      removeId: id,
    });
  }

  for (const id of filters.paymentModeIds) {
    const opt = lookups.modeById.get(id);
    const emoji = opt?.emoji ? `${opt.emoji} ` : '';
    chips.push({
      key: `mode-${id}`,
      label: `${emoji}${opt?.label ?? 'Mode'}`,
      group: 'paymentModes',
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
  }
  return next;
}
