/**
 * Catch-up list rows: candidate + global card fields + day-header keys.
 * Pure — storage/UI load masters, this maps presentation.
 */

import type { CatchUpCandidate } from '@/domain/recurring';
import {
  globalListAccountPresentation,
  globalListSignedAmountMinor,
} from '@/domain/transactions';
import {
  primaryAccountIdForRewardStamp,
  resolveRewardPointValuePaise,
} from '@/features/rewardConversion';
import type {
  Account,
  Category,
  Payee,
  PaymentMode,
  Subcategory,
} from '@/storage/local';
import type { GlobalLedgerCardItem } from '@/ui/components/GlobalTransactionLedgerCard';

export type CatchUpLine = CatchUpCandidate &
  GlobalLedgerCardItem & {
    id: string;
    transactionDate: string;
    deltaMinor: number;
  };

export function catchUpCategoryIsInvestment(
  type: CatchUpCandidate['type'],
  isInvestment: boolean | null | undefined,
): boolean {
  return type === 'expense' && isInvestment === true;
}

export function enrichCatchUpCandidates(
  candidates: CatchUpCandidate[],
  accounts: Account[],
  categories: Category[],
  subcategories: Subcategory[],
  modes: PaymentMode[],
  payees: Payee[],
): CatchUpLine[] {
  const accMap = new Map(accounts.map((a) => [a.id, a]));
  const catMap = new Map(categories.map((c) => [c.id, c]));
  const subMap = new Map(subcategories.map((s) => [s.id, s]));
  const modeMap = new Map(modes.map((m) => [m.id, m]));
  const payeeMap = new Map(payees.map((p) => [p.id, p]));

  return candidates.map((c) => {
    const amountMinor = globalListSignedAmountMinor(c);
    const accountsPres = globalListAccountPresentation(
      c.type,
      c.outflowAccountId,
      c.inflowAccountId,
      c.outflowAccountId ? accMap.get(c.outflowAccountId) : null,
      c.inflowAccountId ? accMap.get(c.inflowAccountId) : null,
    );
    const cat = c.categoryId ? catMap.get(c.categoryId) : null;
    const sub = c.subcategoryId ? subMap.get(c.subcategoryId) : null;
    const mode = c.paymentModeId ? modeMap.get(c.paymentModeId) : null;
    const payee = c.payeeId ? payeeMap.get(c.payeeId) : null;
    const primaryAccountId = primaryAccountIdForRewardStamp(c);
    const primaryAccount = primaryAccountId
      ? accMap.get(primaryAccountId)
      : null;

    return {
      ...c,
      id: c.key,
      transactionDate: c.scheduledDate,
      deltaMinor: amountMinor,
      amountMinor,
      // Templates store no value — preview the live card, like the post will.
      rewardPointValuePaise: resolveRewardPointValuePaise(
        primaryAccount?.rewardPointValuePaise,
      ),
      categoryName: cat?.name ?? null,
      subcategoryName: sub?.name ?? null,
      categoryIcon: cat?.icon ?? null,
      subcategoryIcon: sub?.icon ?? null,
      categoryIsInvestment: catchUpCategoryIsInvestment(
        c.type,
        cat?.isInvestment,
      ),
      paymentModeName: mode?.name ?? null,
      payeeName: payee?.name ?? null,
      // Recurring source marker — same icon language as posted recurring txns.
      status: 'recurring' as const,
      ...accountsPres,
    };
  });
}
