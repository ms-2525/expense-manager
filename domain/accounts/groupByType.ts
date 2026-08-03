/**
 * Pure account list grouping by account type (display only).
 * Group order follows the account-types list; A→Z / drag stay within a group.
 */

/** Partition key for accounts with blank / null type. */
export const ACCOUNT_NO_TYPE_KEY = '';

/** Section title for untyped accounts (always last when present). */
export const ACCOUNT_NO_TYPE_LABEL = 'No type';

export type OrderedAccountType = {
  name: string;
};

export type AccountTypeGroup<T> = {
  /** Type name, or {@link ACCOUNT_NO_TYPE_KEY}. */
  key: string;
  label: string;
  items: T[];
};

/** Normalize account.type → group key (trimmed name, or no-type key). */
export function accountTypeGroupKey(
  type: string | null | undefined,
): string {
  const t = type?.trim() ?? '';
  return t.length > 0 ? t : ACCOUNT_NO_TYPE_KEY;
}

export function accountTypeGroupLabel(key: string): string {
  return key === ACCOUNT_NO_TYPE_KEY ? ACCOUNT_NO_TYPE_LABEL : key;
}

/**
 * Group accounts under types that are in use.
 *
 * - Group order follows `typeOrder` (Account types list order).
 * - Types with zero accounts are omitted.
 * - Type names on accounts that are missing from `typeOrder` appear after
 *   known types (A→Z by name), then **No type** last.
 * - Within each group, relative order of `accounts` is preserved
 *   (caller passes list order / sort_order order).
 */
export function groupAccountsByTypeOrder<T extends { type: string | null }>(
  accounts: readonly T[],
  typeOrder: readonly OrderedAccountType[],
): AccountTypeGroup<T>[] {
  const buckets = new Map<string, T[]>();
  for (const account of accounts) {
    const key = accountTypeGroupKey(account.type);
    const list = buckets.get(key);
    if (list) list.push(account);
    else buckets.set(key, [account]);
  }

  const groups: AccountTypeGroup<T>[] = [];
  const seen = new Set<string>();

  for (const type of typeOrder) {
    const key = accountTypeGroupKey(type.name);
    if (key === ACCOUNT_NO_TYPE_KEY || seen.has(key)) continue;
    seen.add(key);
    const items = buckets.get(key);
    if (!items || items.length === 0) continue;
    groups.push({ key, label: accountTypeGroupLabel(key), items });
  }

  const orphanKeys = [...buckets.keys()]
    .filter((k) => k !== ACCOUNT_NO_TYPE_KEY && !seen.has(k))
    .sort((a, b) =>
      a.localeCompare(b, undefined, { sensitivity: 'base', numeric: true }),
    );

  for (const key of orphanKeys) {
    const items = buckets.get(key);
    if (!items || items.length === 0) continue;
    groups.push({ key, label: accountTypeGroupLabel(key), items });
  }

  const untyped = buckets.get(ACCOUNT_NO_TYPE_KEY);
  if (untyped && untyped.length > 0) {
    groups.push({
      key: ACCOUNT_NO_TYPE_KEY,
      label: ACCOUNT_NO_TYPE_LABEL,
      items: untyped,
    });
  }

  return groups;
}
