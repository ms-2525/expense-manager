/**
 * Shared transaction search + filter match brain (ticket 08a).
 * Pure — no SQLite / React.
 */

import {
  formatMinorAmount,
  formatMinorAmountDense,
  formatPercentLabel,
} from '@/domain/money';

import type { TransactionType } from './transactionType';
import { splitSearchTokens } from './fuzzySubsequence';

/** Which row fields the search box query may match. */
export const TRANSACTION_SEARCH_FIELDS = [
  'account',
  'category',
  'subcategory',
  'remarks',
  'paymentMode',
  'payee',
  'tags',
  'cashback',
  'amount',
  'displayId',
] as const;

export type TransactionSearchField = (typeof TRANSACTION_SEARCH_FIELDS)[number];

/** Default: every field selected. */
export function allTransactionSearchFields(): TransactionSearchField[] {
  return [...TRANSACTION_SEARCH_FIELDS];
}

export function hasCustomTransactionSearchFields(
  fields: readonly TransactionSearchField[],
): boolean {
  if (fields.length !== TRANSACTION_SEARCH_FIELDS.length) return true;
  const set = new Set(fields);
  return TRANSACTION_SEARCH_FIELDS.some((f) => !set.has(f));
}

/** Toggle one field, keeping canonical order. */
export function toggleTransactionSearchField(
  fields: readonly TransactionSearchField[],
  id: TransactionSearchField,
): TransactionSearchField[] {
  const next = new Set(fields);
  if (next.has(id)) next.delete(id);
  else next.add(id);
  return TRANSACTION_SEARCH_FIELDS.filter((f) => next.has(f));
}

/** Mirrors storage `TransactionStatus` — kept here so search stays pure. */
export type TransactionSearchStatus =
  | 'manual'
  | 'recurring'
  | 'sms'
  | 'excel_import';

/**
 * Type chips in search filters. `investment` is presentation-only
 * (expense + live category `is_investment`) — stored type stays expense.
 * Matches Home/Analysis: Expense chip excludes investment; Investment is its own chip.
 */
export type TransactionSearchTypeFilter = TransactionType | 'investment';

/** Candidate row shape for search/filter matching. */
export type TransactionSearchCandidate = {
  id: string;
  displayId: string;
  transactionDate: string;
  type: TransactionType;
  remarks: string | null;
  /** Primary amount in minor units (signed OK; compare uses absolute). */
  amountMinor: number;
  outflowAccountId: string | null;
  inflowAccountId: string | null;
  categoryId: string | null;
  subcategoryId: string | null;
  payeeId: string | null;
  paymentModeId: string | null;
  linkedTransactionId: string | null;
  isReconciled: boolean;
  status: TransactionSearchStatus;
  /** Tag ids on the row — used by tag filter multi-select. */
  tagIds: string[];
  /**
   * Live category flag (expense only). Used by Investment type chip;
   * default false when omitted (legacy callers / non-expense rows).
   */
  categoryIsInvestment?: boolean;
  /** True when outflow or inflow account is archived. */
  touchesArchivedAccount?: boolean;
  /** Stored rate. `null` / omitted = no rate. `0` = 0% applied. */
  cashbackPercentBp?: number | null;
  /** Master names for text search. Optional so legacy callers stay valid. */
  outflowAccountName?: string | null;
  inflowAccountName?: string | null;
  categoryName?: string | null;
  subcategoryName?: string | null;
  payeeName?: string | null;
  paymentModeName?: string | null;
  tagNames?: readonly string[];
};

export type LinkPresenceFilter = 'any' | 'has' | 'none';
export type AttachmentPresenceFilter = 'any' | 'has' | 'none';
export type ReconciledFilter = 'any' | 'yes' | 'no';

/**
 * Cashback % on the row. Search browse stays `any` (hidden in Filters).
 * Apply-cashback seeds `none` so the first job is filling blanks.
 */
export type CashbackSearchFilter =
  | { kind: 'any' }
  | { kind: 'none' }
  | { kind: 'has' }
  | { kind: 'exact'; percentBp: number };

export type TransactionSearchFilters = {
  types: TransactionSearchTypeFilter[];
  startDateIso: string | null;
  endDateIso: string | null;
  accountIds: string[];
  categoryIds: string[];
  subcategoryIds: string[];
  payeeIds: string[];
  paymentModeIds: string[];
  minAmountMinor: number | null;
  maxAmountMinor: number | null;
  /** Has link = either side of a link relationship. */
  linkPresence: LinkPresenceFilter;
  reconciled: ReconciledFilter;
  /** Has file attachment(s) on the transaction. */
  attachmentPresence: AttachmentPresenceFilter;
  /** Empty = any; otherwise OR across selected tag ids. */
  tagIds: string[];
  /** Empty = any source; otherwise OR across selected statuses. */
  statuses: TransactionSearchStatus[];
  /** Default false — history includes archived-account rows. */
  hideArchivedAccounts: boolean;
  cashback: CashbackSearchFilter;
  /** Fields the search box may match. Default = all fields. */
  searchFields: TransactionSearchField[];
};

export function emptyCashbackSearchFilter(): CashbackSearchFilter {
  return { kind: 'any' };
}

export function matchesCashbackSearchFilter(
  cashbackPercentBp: number | null | undefined,
  filter: CashbackSearchFilter,
): boolean {
  const applied = cashbackPercentBp != null;
  switch (filter.kind) {
    case 'any':
      return true;
    case 'none':
      return !applied;
    case 'has':
      return applied && cashbackPercentBp > 0;
    case 'exact':
      return applied && cashbackPercentBp === filter.percentBp;
    default: {
      const _exhaustive: never = filter;
      return _exhaustive;
    }
  }
}

export function emptyTransactionSearchFilters(): TransactionSearchFilters {
  return {
    types: [],
    startDateIso: null,
    endDateIso: null,
    accountIds: [],
    categoryIds: [],
    subcategoryIds: [],
    payeeIds: [],
    paymentModeIds: [],
    minAmountMinor: null,
    maxAmountMinor: null,
    linkPresence: 'any',
    reconciled: 'any',
    attachmentPresence: 'any',
    tagIds: [],
    statuses: [],
    hideArchivedAccounts: false,
    cashback: emptyCashbackSearchFilter(),
    searchFields: allTransactionSearchFields(),
  };
}

/**
 * Account id for the SQLite search load.
 * Exactly one selected account → that account only.
 * None or multiple → full ledger (client filter applies accountIds).
 * Clearing the account chip must widen the load — do not keep the doorway
 * account frozen in storage load.
 */
export function searchLoadAccountId(
  accountIds: readonly string[],
): string | undefined {
  return accountIds.length === 1 ? accountIds[0] : undefined;
}

/** Inclusive ISO range; blank sides open; swapped order normalized. */
export function normalizeIsoDateRange(
  startDateIso: string | null | undefined,
  endDateIso: string | null | undefined,
): { start: string | null; end: string | null } {
  const start = startDateIso?.trim() || null;
  const end = endDateIso?.trim() || null;
  if (start && end && start > end) {
    return { start: end, end: start };
  }
  return { start, end };
}

/** Min/max minor; swapped order normalized. */
export function normalizeAmountRange(
  minAmountMinor: number | null | undefined,
  maxAmountMinor: number | null | undefined,
): { min: number | null; max: number | null } {
  const min =
    minAmountMinor == null || Number.isNaN(minAmountMinor)
      ? null
      : minAmountMinor;
  const max =
    maxAmountMinor == null || Number.isNaN(maxAmountMinor)
      ? null
      : maxAmountMinor;
  if (min != null && max != null && min > max) {
    return { min: max, max: min };
  }
  return { min, max };
}

/**
 * How many filter *groups* are active (badge count).
 * Empty multi-selects and "any" tri-states do not count.
 */
export function countActiveFilterGroups(
  filters: TransactionSearchFilters,
): number {
  let n = 0;
  if (filters.types.length > 0) n += 1;
  if (filters.startDateIso || filters.endDateIso) n += 1;
  if (filters.accountIds.length > 0) n += 1;
  if (filters.categoryIds.length > 0) n += 1;
  if (filters.subcategoryIds.length > 0) n += 1;
  if (filters.payeeIds.length > 0) n += 1;
  if (filters.paymentModeIds.length > 0) n += 1;
  if (filters.minAmountMinor != null || filters.maxAmountMinor != null) n += 1;
  if (filters.linkPresence !== 'any') n += 1;
  if (filters.reconciled !== 'any') n += 1;
  if (filters.attachmentPresence !== 'any') n += 1;
  if (filters.tagIds.length > 0) n += 1;
  if (filters.statuses.length > 0) n += 1;
  if (filters.hideArchivedAccounts) n += 1;
  if (filters.cashback.kind !== 'any') n += 1;
  if (hasCustomTransactionSearchFields(filters.searchFields)) n += 1;
  return n;
}

/**
 * Drop subcategory ids whose parent is not in the selected category set.
 * When no categories selected, all subcategory picks are cleared.
 */
export function pruneSubcategoryIdsForCategories(
  subcategoryIds: string[],
  categoryIds: string[],
  subcategoryParentById: ReadonlyMap<string, string>,
): string[] {
  if (categoryIds.length === 0) return [];
  const parents = new Set(categoryIds);
  return subcategoryIds.filter((sid) => {
    const parent = subcategoryParentById.get(sid);
    return parent != null && parents.has(parent);
  });
}

/**
 * Parent category ids that have at least one selected subcategory.
 * Those parents are narrowed to the picked children; other selected
 * categories stay whole (A + B + B.1 → all of A, only B.1).
 */
export function categoryIdsNarrowedBySubcategories(
  subcategoryIds: readonly string[],
  subcategoryParentById: ReadonlyMap<string, string>,
): string[] {
  if (subcategoryIds.length === 0) return [];
  const seen = new Set<string>();
  const narrowed: string[] = [];
  for (const sid of subcategoryIds) {
    const parent = subcategoryParentById.get(sid);
    if (parent == null || seen.has(parent)) continue;
    seen.add(parent);
    narrowed.push(parent);
  }
  return narrowed;
}

function subcategoryFilterMatches(
  row: { categoryId: string | null; subcategoryId: string | null },
  subcategoryIds: string[],
  subcategoryParentById: ReadonlyMap<string, string>,
): boolean {
  if (subcategoryIds.length === 0) return true;

  const rowSubOk =
    row.subcategoryId != null && subcategoryIds.includes(row.subcategoryId);

  // No parent map → keep a global AND so callers/tests without masters
  // still filter by the selected subcategory ids.
  if (subcategoryParentById.size === 0) {
    return rowSubOk;
  }

  const narrowed = categoryIdsNarrowedBySubcategories(
    subcategoryIds,
    subcategoryParentById,
  );
  if (row.categoryId != null && narrowed.includes(row.categoryId)) {
    return rowSubOk;
  }
  return true;
}

export type TransactionSearchQueryRow = {
  displayId: string;
  remarks: string | null;
  amountMinor?: number;
  outflowAccountName?: string | null;
  inflowAccountName?: string | null;
  categoryName?: string | null;
  subcategoryName?: string | null;
  payeeName?: string | null;
  paymentModeName?: string | null;
  tagNames?: readonly string[];
  cashbackPercentBp?: number | null;
};

/** Plain + Indian + Western grouping so `1000` and `1,000` both match. */
function amountSearchText(amountMinor: number | undefined): string {
  if (amountMinor == null) return '';
  const abs = Math.abs(amountMinor);
  return [
    formatMinorAmountDense(abs, 'integer'),
    formatMinorAmountDense(abs, 'indian'),
    formatMinorAmountDense(abs, 'western'),
    formatMinorAmount(abs, 'integer'),
    formatMinorAmount(abs, 'indian'),
    formatMinorAmount(abs, 'western'),
  ].join(' ');
}

function cashbackSearchText(cashbackPercentBp: number | null | undefined): string {
  if (cashbackPercentBp == null) return '';
  return `${formatPercentLabel(cashbackPercentBp)} cashback cb`;
}

function fieldSearchText(
  row: TransactionSearchQueryRow,
  field: Exclude<TransactionSearchField, 'displayId'>,
): string {
  switch (field) {
    case 'remarks':
      return row.remarks ?? '';
    case 'account':
      return [row.outflowAccountName, row.inflowAccountName]
        .filter(Boolean)
        .join(' ');
    case 'category':
      return row.categoryName ?? '';
    case 'subcategory':
      return row.subcategoryName ?? '';
    case 'paymentMode':
      return row.paymentModeName ?? '';
    case 'payee':
      return row.payeeName ?? '';
    case 'tags':
      return (row.tagNames ?? []).join(' ');
    case 'cashback':
      return cashbackSearchText(row.cashbackPercentBp);
    case 'amount':
      return amountSearchText(row.amountMinor);
  }
}

/**
 * Search box matcher across selected fields (default all).
 * Shared A1 token match: every token must hit at least one selected field,
 * tokens may hit different fields (`42 milk`). Display T-id accepts `T-1042`
 * or bare `1042`.
 */
export function matchesTransactionSearchQuery(
  row: TransactionSearchQueryRow,
  rawQuery: string,
  searchFields: readonly TransactionSearchField[] = TRANSACTION_SEARCH_FIELDS,
): boolean {
  const tokens = splitSearchTokens(rawQuery);
  if (tokens.length === 0) return true;
  if (searchFields.length === 0) return false;

  const displayId = row.displayId.toLowerCase();
  const bareId = displayId.replace(/^t-?/, '');
  const haystacks = searchFields
    .filter((f): f is Exclude<TransactionSearchField, 'displayId'> => f !== 'displayId')
    .map((field) => fieldSearchText(row, field).toLowerCase())
    .filter(Boolean);
  const includesDisplayId = searchFields.includes('displayId');

  return tokens.every((token) => {
    if (includesDisplayId) {
      if (displayId.includes(token) || bareId.includes(token)) return true;
      // `T-42` / `t42` → strip leading T- and match bare id digits.
      const bareToken = token.replace(/^t-?/, '');
      if (bareToken && bareToken !== token && bareId.includes(bareToken)) {
        return true;
      }
    }
    return haystacks.some((hay) => hay.includes(token));
  });
}

/**
 * Legacy notes + T-id only matcher (link search fallback).
 */
export function matchesTransactionNotesOrDisplayId(
  row: { displayId: string; remarks: string | null },
  rawQuery: string,
): boolean {
  return matchesTransactionSearchQuery(row, rawQuery, ['remarks', 'displayId']);
}

/**
 * Multi-select type chips are OR'd.
 * - expense → type expense and not investment category
 * - investment → type expense and investment category
 * - income / transfer → stored type
 * Selecting both expense + investment ≈ all expense txs.
 */
export function matchesSearchTypeFilter(
  row: Pick<TransactionSearchCandidate, 'type' | 'categoryIsInvestment'>,
  types: readonly TransactionSearchTypeFilter[],
): boolean {
  if (types.length === 0) return true;
  const isInvestment =
    row.type === 'expense' && row.categoryIsInvestment === true;
  for (const t of types) {
    if (t === 'investment') {
      if (isInvestment) return true;
      continue;
    }
    if (t === 'expense') {
      if (row.type === 'expense' && !isInvestment) return true;
      continue;
    }
    if (row.type === t) return true;
  }
  return false;
}

function accountMatches(
  row: TransactionSearchCandidate,
  accountIds: string[],
): boolean {
  if (accountIds.length === 0) return true;
  const set = new Set(accountIds);
  if (row.outflowAccountId && set.has(row.outflowAccountId)) return true;
  if (row.inflowAccountId && set.has(row.inflowAccountId)) return true;
  return false;
}

function idInList(id: string | null, ids: string[]): boolean {
  if (ids.length === 0) return true;
  if (id == null) return false;
  return ids.includes(id);
}

/** OR across selected tags — row must have at least one match. */
function tagsMatch(rowTagIds: string[], filterTagIds: string[]): boolean {
  if (filterTagIds.length === 0) return true;
  if (rowTagIds.length === 0) return false;
  const set = new Set(filterTagIds);
  return rowTagIds.some((id) => set.has(id));
}

/**
 * @param linkParticipantIds Ids that either have an outbound link or are a link target.
 * @param attachmentTxnIds Ids that have at least one file attachment row.
 * @param subcategoryParentById Subcategory id → parent category id. When
 *   provided, a subcategory pick narrows only that parent.
 */
export function matchesTransactionSearch(
  row: TransactionSearchCandidate,
  query: string,
  filters: TransactionSearchFilters,
  linkParticipantIds: ReadonlySet<string> = new Set(),
  attachmentTxnIds: ReadonlySet<string> = new Set(),
  subcategoryParentById: ReadonlyMap<string, string> = new Map(),
): boolean {
  if (!matchesTransactionSearchQuery(row, query, filters.searchFields)) {
    return false;
  }

  if (filters.hideArchivedAccounts && row.touchesArchivedAccount) {
    return false;
  }

  if (filters.types.length > 0 && !matchesSearchTypeFilter(row, filters.types)) {
    return false;
  }

  const { start, end } = normalizeIsoDateRange(
    filters.startDateIso,
    filters.endDateIso,
  );
  if (start && row.transactionDate < start) return false;
  if (end && row.transactionDate > end) return false;

  if (!accountMatches(row, filters.accountIds)) return false;
  if (!idInList(row.categoryId, filters.categoryIds)) return false;
  if (
    !subcategoryFilterMatches(
      row,
      filters.subcategoryIds,
      subcategoryParentById,
    )
  ) {
    return false;
  }

  if (!idInList(row.payeeId, filters.payeeIds)) return false;
  if (!idInList(row.paymentModeId, filters.paymentModeIds)) return false;

  const { min, max } = normalizeAmountRange(
    filters.minAmountMinor,
    filters.maxAmountMinor,
  );
  const absAmount = Math.abs(row.amountMinor);
  if (min != null && absAmount < min) return false;
  if (max != null && absAmount > max) return false;

  if (filters.linkPresence !== 'any') {
    const hasLink = linkParticipantIds.has(row.id);
    if (filters.linkPresence === 'has' && !hasLink) return false;
    if (filters.linkPresence === 'none' && hasLink) return false;
  }

  if (filters.reconciled !== 'any') {
    if (filters.reconciled === 'yes' && !row.isReconciled) return false;
    if (filters.reconciled === 'no' && row.isReconciled) return false;
  }

  if (filters.attachmentPresence !== 'any') {
    const hasAttachment = attachmentTxnIds.has(row.id);
    if (filters.attachmentPresence === 'has' && !hasAttachment) return false;
    if (filters.attachmentPresence === 'none' && hasAttachment) return false;
  }

  if (!tagsMatch(row.tagIds, filters.tagIds)) return false;

  if (
    filters.statuses.length > 0 &&
    !filters.statuses.includes(row.status)
  ) {
    return false;
  }

  if (
    !matchesCashbackSearchFilter(row.cashbackPercentBp, filters.cashback)
  ) {
    return false;
  }

  return true;
}

/** Build participant set from raw link edges (child id + target id). */
export function buildLinkParticipantIds(
  edges: ReadonlyArray<{ id: string; linkedTransactionId: string | null }>,
): Set<string> {
  const set = new Set<string>();
  for (const e of edges) {
    if (e.linkedTransactionId) {
      set.add(e.id);
      set.add(e.linkedTransactionId);
    }
  }
  return set;
}
