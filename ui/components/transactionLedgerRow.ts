/**
 * Pure display helpers for account ledger rows (Option E — split layout).
 */

import { formatPercentLabel } from '@/domain/money';
import type { AccountLedgerLine } from '@/storage/local';

export type LedgerPill = {
  key: string;
  label: string;
  variant: 'payee' | 'mode' | 'cashback';
};

export function ledgerKindLabel(
  type: AccountLedgerLine['type'],
): 'Expense' | 'Income' | 'Transfer' {
  if (type === 'income') return 'Income';
  if (type === 'transfer') return 'Transfer';
  return 'Expense';
}

/** Primary title: Category : Subcategory, or transfer counterparty direction. */
export function ledgerCategoryTitle(line: AccountLedgerLine): string {
  if (line.type === 'transfer') {
    const name = line.counterpartyAccountName?.trim();
    if (!name) return 'Transfer';
    return line.deltaMinor >= 0 ? `From ${name}` : `To ${name}`;
  }
  const cat = line.categoryName?.trim() ?? '';
  const sub = line.subcategoryName?.trim() ?? '';
  if (cat && sub) return `${cat} : ${sub}`;
  return cat || sub;
}

export function ledgerPills(line: AccountLedgerLine): LedgerPill[] {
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
