import type { Href } from 'expo-router';

/** Cards detail — statement cycles for one credit-card account. */
export function accountCardsHref(accountId: string): Href {
  return `/cards/${accountId}` as Href;
}

/** Account edit — billing cycle / grace and other fields. */
export function accountEditHref(accountId: string): Href {
  return `/accounts/${accountId}/edit` as Href;
}
