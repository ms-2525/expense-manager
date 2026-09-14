/**
 * Pure display helpers for account ledger rows (Option E — split layout).
 * Also used by the global Transactions list (same chrome, extra account label).
 */

import { cashbackPillLabel } from '@/features/rewardConversion';
import { formatTagLabel } from '@/domain/tags';
import type { TransactionType } from '@/domain/transactions';

export type LedgerRowPresentation = {
  type: TransactionType;
  categoryName?: string | null;
  subcategoryName?: string | null;
  /**
   * Live category flag (expense only). When true, kind tag shows Investment
   * instead of Expense — presentation only; stored type stays expense.
   */
  categoryIsInvestment?: boolean;
  payeeName?: string | null;
  paymentModeName?: string | null;
  cashbackPercentBp?: number | null;
  /** Card point value snapshot (paise per point; 100 = neutral ₹1.00). */
  rewardPointValuePaise?: number | null;
  /** Resolved tag names for compact pills on ledger cards. */
  tagNames?: string[] | null;
  /** Account-ledger transfer perspective only (other account). */
  counterpartyAccountName?: string | null;
  counterpartyAccountIcon?: string | null;
  counterpartyAccountType?: string | null;
  /** Other account on an account-ledger transfer is archived. */
  counterpartyAccountArchived?: boolean;
  deltaMinor?: number;
};

export type LedgerPill = {
  key: string;
  label: string;
  variant: 'payee' | 'mode' | 'cashback' | 'tag';
};

/** Max tag chips before a +N overflow pill (keeps cards readable). */
export const MAX_LEDGER_TAG_PILLS = 2;

/**
 * Kind tag on ledger cards.
 * Expense + investment category → "Investment" (reporting chrome only).
 */
export function ledgerKindLabel(
  type: TransactionType,
  categoryIsInvestment?: boolean | null,
): 'Expense' | 'Income' | 'Transfer' | 'Investment' {
  if (type === 'income') return 'Income';
  if (type === 'transfer') return 'Transfer';
  if (type === 'expense' && categoryIsInvestment === true) return 'Investment';
  return 'Expense';
}

/**
 * Primary title: Category : Subcategory, or transfer counterparty direction.
 * Empty when transfer has no counterparty (global dual-path uses From → To instead).
 */
export function ledgerCategoryTitle(line: LedgerRowPresentation): string {
  if (line.type === 'transfer') {
    const name = line.counterpartyAccountName?.trim();
    if (!name) return '';
    const delta = line.deltaMinor ?? 0;
    return delta >= 0 ? `From ${name}` : `To ${name}`;
  }
  const cat = line.categoryName?.trim() ?? '';
  const sub = line.subcategoryName?.trim() ?? '';
  if (cat && sub) return `${cat} : ${sub}`;
  return cat || sub;
}

function ledgerTagPills(tagNames: string[] | null | undefined): LedgerPill[] {
  const names = (tagNames ?? [])
    .map((name) => name.trim())
    .filter((name) => name.length > 0);
  if (names.length === 0) return [];

  const visible = names.slice(0, MAX_LEDGER_TAG_PILLS);
  const pills = visible.map((label, index) => ({
    key: `tag:${label}:${index}`,
    label: formatTagLabel(label),
    variant: 'tag' as const,
  }));
  const overflow = names.length - visible.length;
  if (overflow > 0) {
    pills.push({
      key: 'tag:overflow',
      label: `+${overflow}`,
      variant: 'tag',
    });
  }
  return pills;
}

export function ledgerPills(line: LedgerRowPresentation): LedgerPill[] {
  const pills: LedgerPill[] = [];
  const payee = line.payeeName?.trim();
  if (payee) {
    pills.push({ key: `payee:${payee}`, label: payee, variant: 'payee' });
  }
  const mode = line.paymentModeName?.trim();
  if (mode) {
    pills.push({ key: `mode:${mode}`, label: mode, variant: 'mode' });
  }
  const bp = line.cashbackPercentBp;
  if (bp != null) {
    pills.push({
      key: `cb:${bp}`,
      label: cashbackPillLabel(bp, line.rewardPointValuePaise),
      variant: 'cashback',
    });
  }
  pills.push(...ledgerTagPills(line.tagNames));
  return pills;
}
