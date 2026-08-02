/**
 * Pure display helpers for account ledger rows (Option E — split layout).
 * Also used by the global Transactions list (same chrome, extra account label).
 */

import { formatPercentLabel } from '@/domain/money';
import type { TransactionType } from '@/domain/transactions';

export type LedgerRowPresentation = {
  type: TransactionType;
  categoryName?: string | null;
  subcategoryName?: string | null;
  payeeName?: string | null;
  paymentModeName?: string | null;
  cashbackPercentBp?: number | null;
  /** Account-ledger transfer perspective only (other account). */
  counterpartyAccountName?: string | null;
  counterpartyAccountIcon?: string | null;
  counterpartyAccountType?: string | null;
  deltaMinor?: number;
};

export type LedgerPill = {
  key: string;
  label: string;
  variant: 'payee' | 'mode' | 'cashback';
};

export function ledgerKindLabel(
  type: TransactionType,
): 'Expense' | 'Income' | 'Transfer' {
  if (type === 'income') return 'Income';
  if (type === 'transfer') return 'Transfer';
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
  const bp = line.cashbackPercentBp ?? 0;
  if (bp > 0) {
    pills.push({
      key: `cb:${bp}`,
      label: `${formatPercentLabel(bp)} CB`,
      variant: 'cashback',
    });
  }
  return pills;
}
