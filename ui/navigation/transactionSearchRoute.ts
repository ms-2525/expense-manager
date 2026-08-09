/**
 * Shared `/transactions/search` route params — browse + link picker hosts.
 * Link picker opens the same `/transactions/search` screen (no forked UI).
 */

import type { Href } from 'expo-router';

export type TransactionSearchRouteParams = {
  mode?: 'link';
  excludeTransactionId?: string | null;
  accountIds?: readonly string[];
  yearMonth?: string | null;
};

function paramAll(value: string | string[] | undefined): string[] {
  if (value == null) return [];
  const raw = Array.isArray(value) ? value : [value];
  const ids = raw.flatMap((v) =>
    v
      .split(',')
      .map((s) => s.trim())
      .filter((s) => s.length > 0),
  );
  return [...new Set(ids)];
}

/**
 * Read account filter ids from search route params (ledger + link picker).
 * Prefers `accountIds` (comma-separated / repeated) over legacy singular `accountId`.
 */
export function parseSearchRouteAccountIds(
  accountId: string | string[] | undefined,
  accountIds: string | string[] | undefined,
): string[] {
  const fromMulti = paramAll(accountIds);
  if (fromMulti.length > 0) return fromMulti;
  return paramAll(accountId);
}

/** Draft transaction form → search account filter pre-select. */
export function collectDraftTransactionAccountIds(
  accountId?: string | null,
  transferToAccountId?: string | null,
): string[] {
  const ids = new Set<string>();
  const primary = accountId?.trim();
  const transferTo = transferToAccountId?.trim();
  if (primary) ids.add(primary);
  if (transferTo) ids.add(transferTo);
  return [...ids];
}

export function buildTransactionSearchQuery(
  params: TransactionSearchRouteParams,
): string {
  const qs = new URLSearchParams();
  if (params.mode === 'link') qs.set('mode', 'link');
  if (params.excludeTransactionId) {
    qs.set('excludeId', params.excludeTransactionId);
  }
  const accountIds = (params.accountIds ?? [])
    .map((id) => id.trim())
    .filter(Boolean);
  // Singular for one account; comma list when transfer has two legs.
  if (accountIds.length === 1) {
    qs.set('accountId', accountIds[0]!);
  } else if (accountIds.length > 1) {
    qs.set('accountIds', accountIds.join(','));
  }
  const yearMonth = params.yearMonth?.trim();
  if (yearMonth) qs.set('yearMonth', yearMonth);
  return qs.toString();
}

export function buildTransactionSearchHref(
  params: TransactionSearchRouteParams = {},
): Href {
  const query = buildTransactionSearchQuery(params);
  return (query ? `/transactions/search?${query}` : '/transactions/search') as Href;
}
