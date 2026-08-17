/**
 * Shared multi-account list presentation (global / search / catch-up).
 * Pure — account path labels only; amount signing lives in linkSearch.
 */

import type { TransactionType } from './transactionType';

export type GlobalListAccountMeta = {
  name: string;
  icon: string | null;
  type: string | null;
  isArchived?: boolean;
};

export type GlobalListAccountPresentation = {
  accountLabel: string;
  primaryAccountId: string | null;
  accountIcon: string | null;
  accountType: string | null;
  accountToIcon: string | null;
  accountToType: string | null;
  outflowAccountName: string | null;
  inflowAccountName: string | null;
  /** Primary / from account on the global pill is archived. */
  accountArchived: boolean;
  /** Transfer to-account on the global pill is archived. */
  accountToArchived: boolean;
};

function metaIsArchived(
  meta: GlobalListAccountMeta | null | undefined,
): boolean {
  return meta?.isArchived === true;
}

/** Grey the whole account pill when any name on it is an archived account. */
export function ledgerAccountPillIsArchived(
  accountArchived: boolean,
  accountToArchived: boolean,
): boolean {
  return accountArchived || accountToArchived;
}

/**
 * From / To / primary account labels for global-style ledger cards.
 * Same rules as Global Transactions enrichment.
 */
export function globalListAccountPresentation(
  type: TransactionType,
  outflowAccountId: string | null,
  inflowAccountId: string | null,
  outflow: GlobalListAccountMeta | null | undefined,
  inflow: GlobalListAccountMeta | null | undefined,
): GlobalListAccountPresentation {
  const outflowName = outflow?.name ?? null;
  const inflowName = inflow?.name ?? null;

  if (type === 'transfer') {
    const from = outflowName ?? 'Account';
    const to = inflowName ?? 'Account';
    return {
      accountLabel: `${from} → ${to}`,
      primaryAccountId: outflowAccountId,
      accountIcon: outflow?.icon ?? null,
      accountType: outflow?.type ?? null,
      accountToIcon: inflow?.icon ?? null,
      accountToType: inflow?.type ?? null,
      outflowAccountName: outflowName,
      inflowAccountName: inflowName,
      accountArchived: metaIsArchived(outflow),
      accountToArchived: metaIsArchived(inflow),
    };
  }

  if (type === 'expense') {
    return {
      accountLabel: outflowName ?? 'Account',
      primaryAccountId: outflowAccountId,
      accountIcon: outflow?.icon ?? null,
      accountType: outflow?.type ?? null,
      accountToIcon: null,
      accountToType: null,
      outflowAccountName: outflowName,
      inflowAccountName: inflowName,
      accountArchived: metaIsArchived(outflow),
      accountToArchived: false,
    };
  }

  return {
    accountLabel: inflowName ?? 'Account',
    primaryAccountId: inflowAccountId,
    accountIcon: inflow?.icon ?? null,
    accountType: inflow?.type ?? null,
    accountToIcon: null,
    accountToType: null,
    outflowAccountName: outflowName,
    inflowAccountName: inflowName,
    accountArchived: metaIsArchived(inflow),
    accountToArchived: false,
  };
}
