/**
 * Settings manage-list Hrefs opened from form title gears.
 * Shared by TransactionForm + RecurringTemplateForm.
 */

import type { Href } from 'expo-router';

import type { MasterScope } from '@/domain/masters';

/** Settings manage lists opened from title gears (list root, not create modal). */
export const MANAGE_PATH = {
  accounts: '/settings/accounts',
  categories: '/settings/categories',
  subcategories: '/settings/subcategories',
  paymentModes: '/settings/payment-modes',
  payees: '/settings/payees',
  tags: '/settings/tags',
  cashbackRates: '/settings/cashback-rates',
} as const;

export function manageHref(
  path: string,
  scope: MasterScope,
  accountId: string | null,
): Href {
  if (scope === 'account_wise' && accountId) {
    return `${path}?accountId=${encodeURIComponent(accountId)}` as Href;
  }
  return path as Href;
}

/**
 * Subcategories manage list — optional scroll target (`categoryId`) matching
 * Categories → “Add / view subcategories”.
 */
export function manageSubcategoriesHref(opts: {
  scope: MasterScope;
  accountId: string | null;
  categoryId: string | null;
}): Href {
  const q = new URLSearchParams();
  if (opts.categoryId) {
    q.set('categoryId', opts.categoryId);
  }
  if (opts.scope === 'account_wise' && opts.accountId) {
    q.set('accountId', opts.accountId);
  }
  const qs = q.toString();
  return (
    qs ? `${MANAGE_PATH.subcategories}?${qs}` : MANAGE_PATH.subcategories
  ) as Href;
}
