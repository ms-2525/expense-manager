/**
 * Global Transactions list card — shared by tab list, search, detail links,
 * and recurring catch-up. Single place for multi-account amount/account wiring.
 */

import type { AmountDisplayFormat, LedgerListScope } from '@/domain/money';
import type { TransactionType } from '@/domain/transactions';
import type { TransactionStatus } from '@/storage/local';
import { TransactionLedgerCard } from '@/ui/components/TransactionLedgerCard';

/**
 * Lean row shape for multi-account cards.
 * `GlobalRecentTransaction` and catch-up enriched rows both satisfy this.
 */
export type GlobalLedgerCardItem = {
  type: TransactionType;
  remarks?: string | null;
  categoryName?: string | null;
  subcategoryName?: string | null;
  categoryIcon?: string | null;
  subcategoryIcon?: string | null;
  /** Expense + flagged category → kind tag "Investment". */
  categoryIsInvestment?: boolean;
  payeeName?: string | null;
  paymentModeName?: string | null;
  cashbackPercentBp?: number | null;
  /** Card point value snapshot (paise per point; 100 = neutral ₹1.00). */
  rewardPointValuePaise?: number | null;
  tagNames?: string[] | null;
  amountMinor: number;
  status?: TransactionStatus | null;
  /** Drives ReconciledCheckBadge on the shared card kind row. */
  isReconciled?: boolean;
  /** Second reason for the same badge (matching saved bank day). */
  bankCheckTick?: boolean;
  /** Parent or child in a link — drives the link mark in the card marks row. */
  isLinked?: boolean;
  /** Drives the attachment mark in the card marks row when the txn has files. */
  hasAttachment?: boolean;
  accountLabel: string;
  accountIcon?: string | null;
  accountType?: string | null;
  accountToIcon?: string | null;
  accountToType?: string | null;
  outflowAccountName?: string | null;
  inflowAccountName?: string | null;
  /** Grey the from / primary account name on the pill. */
  accountArchived?: boolean;
  /** Grey the transfer to-account name on the pill. */
  accountToArchived?: boolean;
};

type GlobalTransactionLedgerCardProps = {
  item: GlobalLedgerCardItem;
  currencySymbol: string;
  amountDisplayFormat: AmountDisplayFormat;
  onPress: () => void;
  /** Portfolio vs account cash-flow scope for transfer row presentation. */
  ledgerScope?: LedgerListScope;
  /**
   * Detail / nested lists are already padded — skip card L/R inset.
   * Global tab list keeps default inset.
   */
  applyScreenInset?: boolean;
  /** Flatten bottom for attached action footer (catch-up). */
  footerAttached?: boolean;
  /**
   * Inner L/R padding of the card row (default 10).
   * Analysis transaction sheet uses half so more content fits.
   */
  contentPaddingHorizontal?: number;
  /**
   * Pre-formatted date under kind / account pill (detail linked partners).
   */
  dateLabel?: string | null;
};

export function GlobalTransactionLedgerCard({
  item,
  currencySymbol,
  amountDisplayFormat,
  onPress,
  ledgerScope = 'global',
  applyScreenInset = true,
  footerAttached = false,
  contentPaddingHorizontal,
  dateLabel,
}: GlobalTransactionLedgerCardProps) {
  return (
    <TransactionLedgerCard
      line={{
        type: item.type,
        remarks: item.remarks,
        categoryName: item.categoryName,
        subcategoryName: item.subcategoryName,
        categoryIcon: item.categoryIcon,
        subcategoryIcon: item.subcategoryIcon,
        categoryIsInvestment: item.categoryIsInvestment === true,
        payeeName: item.payeeName,
        paymentModeName: item.paymentModeName,
        cashbackPercentBp: item.cashbackPercentBp,
        rewardPointValuePaise: item.rewardPointValuePaise,
        tagNames: item.tagNames,
        // Global transfer: full From → To on account pill, not counterparty.
        counterpartyAccountName: null,
        deltaMinor: item.amountMinor,
        status: item.status,
        isReconciled: item.isReconciled,
        bankCheckTick: item.bankCheckTick,
        isLinked: item.isLinked,
        hasAttachment: item.hasAttachment,
      }}
      amountMinor={item.amountMinor}
      currencySymbol={currencySymbol}
      amountDisplayFormat={amountDisplayFormat}
      accountLabel={
        item.type === 'transfer'
          ? (item.outflowAccountName ?? item.accountLabel)
          : item.accountLabel
      }
      accountIcon={item.accountIcon}
      accountType={item.accountType}
      accountToLabel={
        item.type === 'transfer' ? (item.inflowAccountName ?? null) : null
      }
      accountToIcon={item.accountToIcon}
      accountToType={item.accountToType}
      accountArchived={item.accountArchived === true}
      accountToArchived={item.accountToArchived === true}
      showRunningBalance={false}
      ledgerScope={ledgerScope}
      applyScreenInset={applyScreenInset}
      footerAttached={footerAttached}
      contentPaddingHorizontal={contentPaddingHorizontal}
      dateLabel={dateLabel}
      onPress={onPress}
    />
  );
}
