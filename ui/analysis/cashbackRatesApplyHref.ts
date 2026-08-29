/**
 * Cashback rates → Search-style bulk apply doorway.
 */

import type { Href } from 'expo-router';

export type CashbackRatesApplyParams = {
  startIso: string;
  endIso: string;
  accountId?: string | null;
  hideArchived?: boolean;
  lockAccount?: boolean;
};

export function cashbackRatesApplyHref(
  input: CashbackRatesApplyParams,
): Href {
  const q = new URLSearchParams();
  q.set('startIso', input.startIso);
  q.set('endIso', input.endIso);
  if (input.accountId) q.set('accountId', input.accountId);
  if (input.hideArchived) q.set('hideArchived', '1');
  if (input.lockAccount) q.set('lockAccount', '1');
  return `/analysis/cashback-rates-apply?${q.toString()}` as Href;
}

export function parseCashbackRatesApplyParams(
  raw: Record<string, string | string[] | undefined>,
): {
  startIso: string | null;
  endIso: string | null;
  accountId: string | null;
  hideArchived: boolean;
  lockAccount: boolean;
} {
  const one = (k: string) => {
    const v = raw[k];
    return Array.isArray(v) ? v[0] : v;
  };
  const startIso = one('startIso')?.trim() || null;
  const endIso = one('endIso')?.trim() || null;
  const accountId = one('accountId')?.trim() || null;
  return {
    startIso,
    endIso,
    accountId,
    hideArchived: one('hideArchived') === '1',
    lockAccount: one('lockAccount') === '1',
  };
}
