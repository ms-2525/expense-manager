/**
 * Pure derived helpers for TransactionForm (dirty, link exclude, scopes, options).
 * No React — pre-R4 safety net for split-critical rules.
 */

import type { MasterScope, MasterType } from '@/domain/masters';
import type { DateDisplayFormat } from '@/domain/dates';
import {
  attachmentDraftFingerprint,
  type AttachmentDraftItem,
} from '@/domain/attachments';
import {
  formatBpAsPercent,
  formatPercentLabel,
  formatSignedCashback,
  formSignedCashbackMinor,
  NEUTRAL_REWARD_POINT_VALUE_PAISE,
  parseAmountToMinor,
  parseOptionalPercentToBp,
  type AmountDisplayFormat,
} from '@/domain/money';
import { transactionPrimaryAmountMinor } from '@/domain/transactions';
import {
  cashbackWellLabel,
  resolveRewardPointValuePaise,
} from '@/features/rewardConversion';
import type {
  Account,
  Transaction,
  TransactionType,
} from '@/storage/local';
import type { TransactionFormValues } from '@/ui/components/buildTransactionInput';
import type { MasterScopeMap } from '@/ui/components/transactionFormPatch';
import { primaryAccountId } from '@/ui/components/transactionFormSeed';
import { snapshotsEqual } from '@/ui/navigation/snapshotsEqual';
import { formatTransactionLinkLabel } from '@/ui/presentation/transactionLinkLabels';

export type SelectOptionLike = { value: string; label: string };

/** Default master scopes when parent does not pass masterScopes. */
export const DEFAULT_MASTER_SCOPES: MasterScopeMap = {
  category: 'global',
  subcategory: 'global',
  payment_mode: 'global',
  tag: 'global',
  payee: 'global',
  cashback_rate: 'global',
};

/**
 * Category G→AW clones subs with account_id; treat as Account-wise for pickers.
 * Same rule as TransactionForm `subScope`.
 */
export function resolveSubcategoryPickerScope(
  masterScopes: Pick<MasterScopeMap, 'category' | 'subcategory'>,
): MasterScope {
  return masterScopes.category === 'account_wise' ||
    masterScopes.subcategory === 'account_wise'
    ? 'account_wise'
    : 'global';
}

/**
 * Link search must not hide the copy *source*. Only a real saved row being
 * edited is excluded (cannot link a transaction to itself). Copy seeds clear
 * id; empty / synthetic draft ids must not exclude anything real.
 */
export function linkExcludeTransactionId(
  initial: Pick<Transaction, 'id'> | null | undefined,
): string | null {
  return initial?.id && !initial.id.includes(':') ? initial.id : null;
}

/** Values + attachment draft dirty check (form leave guard). */
export function isTransactionFormDirty(
  values: TransactionFormValues,
  baseline: TransactionFormValues,
  attachmentDraft: AttachmentDraftItem[],
  attachmentBaselineFingerprint: string,
): boolean {
  return (
    !snapshotsEqual(values, baseline) ||
    attachmentDraftFingerprint(attachmentDraft) !== attachmentBaselineFingerprint
  );
}

/** Transfer To: hide From account so user cannot pick same account. */
export function filterTransferToOptions(
  accountOptions: SelectOptionLike[],
  fromAccountId: string | null,
): SelectOptionLike[] {
  return accountOptions.filter((o) => o.value !== fromAccountId);
}

/** Income/expense categories only; transfer has none. */
export function filterCategoryOptionsByType(
  options: SelectOptionLike[],
  categories: { id: string; kind: string }[],
  type: TransactionType,
): SelectOptionLike[] {
  if (type === 'transfer') return [];
  const kind = type;
  const allowed = new Set(
    categories.filter((c) => c.kind === kind).map((c) => c.id),
  );
  return options.filter((o) => allowed.has(o.value));
}

/** Sub options for selected category parent. */
export function filterSubcategoryOptions(
  options: SelectOptionLike[],
  subcategories: { id: string; categoryId: string }[],
  categoryId: string | null,
): SelectOptionLike[] {
  if (!categoryId) return [];
  const allowed = new Set(
    subcategories
      .filter((s) => s.categoryId === categoryId)
      .map((s) => s.id),
  );
  return options.filter((o) => allowed.has(o.value));
}

export function categoryHasSubcategories(
  subcategories: { categoryId: string }[],
  categoryId: string | null,
): boolean {
  return Boolean(
    categoryId && subcategories.some((s) => s.categoryId === categoryId),
  );
}

/**
 * Cashback sheet options: preset rates + free-typed current percent if not in list.
 */
export function mergeCashbackSelectOptions(
  rateOptions: SelectOptionLike[],
  cashbackPercent: string,
): SelectOptionLike[] {
  const opts = [...rateOptions];
  const current = cashbackPercent.trim();
  if (current && !opts.some((o) => o.value === current)) {
    opts.unshift({
      value: current,
      label: current.includes('%') ? current : `${current}%`,
    });
  }
  return opts;
}

export function cashbackRateOptionsFromBp(
  rates: { percentBp: number }[],
): SelectOptionLike[] {
  return rates.map((r) => ({
    value: formatBpAsPercent(r.percentBp),
    label: formatPercentLabel(r.percentBp),
  }));
}

/**
 * Live cashback caption on txn / recurring forms.
 * Blank % = hide (no rate). `"0"` = +₹0.00, same as ledger cards / detail.
 * `rewardPointValuePaise` is the **resolved** point value (missing caller =
 * neutral ₹1.00, identical to the pre-feature caption).
 */
export function liveCashbackDisplay(
  amount: string,
  cashbackPercent: string,
  type: TransactionType,
  amountDisplayFormat: AmountDisplayFormat,
  currencySymbol: string,
  rewardPointValuePaise: number = NEUTRAL_REWARD_POINT_VALUE_PAISE,
): { text: string; minor: number; positive: boolean } | null {
  try {
    const amountMinor = amount.trim()
      ? parseAmountToMinor(amount, amountDisplayFormat)
      : 0;
    const bp = parseOptionalPercentToBp(cashbackPercent);
    const caption = formSignedCashbackMinor(
      amountMinor,
      bp,
      type,
      rewardPointValuePaise,
    );
    if (caption == null) return null;
    return formatSignedCashback(caption, currencySymbol, amountDisplayFormat);
  } catch {
    return null;
  }
}

/** Typed % as bp; undefined when unparsable (save validation will block). */
function typedCashbackBp(raw: string): number | null | undefined {
  try {
    return parseOptionalPercentToBp(raw);
  } catch {
    return undefined;
  }
}

/**
 * Selected account's live point value, resolved (missing / flag off →
 * neutral ₹1.00). Shared by the txn form and the recurring template well.
 */
export function liveAccountRewardPointValuePaise(
  accounts: readonly Pick<Account, 'id' | 'rewardPointValuePaise'>[],
  accountId: string | null,
): number {
  const account = accountId
    ? accounts.find((a) => a.id === accountId)
    : undefined;
  return resolveRewardPointValuePaise(account?.rewardPointValuePaise);
}

/**
 * Resolved point value behind the form's Cashback % well.
 * Editing a saved row keeps its stored snapshot until the account or the
 * cashback % changes in this session (same bp rule as the storage update —
 * retyping `5` as `5.0` is not a change). New / copy / SMS / catch-up drafts
 * use the selected account's live value.
 */
export function formRewardPointValuePaise(args: {
  initial: Transaction | null | undefined;
  accountId: string | null;
  cashbackPercent: string;
  liveAccountRewardPointValuePaise: number | null | undefined;
}): number {
  const {
    initial,
    accountId,
    cashbackPercent,
    liveAccountRewardPointValuePaise,
  } = args;
  const live = resolveRewardPointValuePaise(liveAccountRewardPointValuePaise);
  if (!initial || linkExcludeTransactionId(initial) == null) return live;
  const currentBp = typedCashbackBp(cashbackPercent);
  const sameAccount = primaryAccountId(initial) === accountId;
  const samePercent =
    currentBp !== undefined && currentBp === (initial.cashbackPercentBp ?? null);
  if (!sameAccount || !samePercent) return live;
  return resolveRewardPointValuePaise(initial.rewardPointValuePaise);
}

/** Closed Cashback % well label (`5%*0.25`); null when blank / unparsable. */
export function liveCashbackWellLabel(
  cashbackPercent: string,
  rewardPointValuePaise: number,
): string | null {
  try {
    const bp = parseOptionalPercentToBp(cashbackPercent);
    if (bp == null) return null;
    return cashbackWellLabel(bp, rewardPointValuePaise);
  } catch {
    return null;
  }
}

/**
 * Linked-original effect body (add refund / edit child label refresh).
 * Returns null when state should not change.
 */
export function nextValuesForLinkedOriginal(
  prev: TransactionFormValues,
  linkedOriginal: Transaction,
  initial: Transaction | null | undefined,
  currencySymbol: string,
  amountDisplayFormat: AmountDisplayFormat,
  dateDisplayFormat: DateDisplayFormat,
): TransactionFormValues | null {
  const label = formatTransactionLinkLabel(
    {
      displayId: linkedOriginal.displayId,
      transactionDate: linkedOriginal.transactionDate,
      amountMinor: transactionPrimaryAmountMinor(linkedOriginal),
      remarks: linkedOriginal.remarks,
      type: linkedOriginal.type,
    },
    currencySymbol,
    amountDisplayFormat,
    dateDisplayFormat,
  );
  if (
    prev.linkedTransactionId === linkedOriginal.id &&
    prev.linkedTransactionLabel === label
  ) {
    return null;
  }
  if (initial?.linkedTransactionId === linkedOriginal.id) {
    return { ...prev, linkedTransactionLabel: label };
  }
  if (initial) return null;
  return {
    ...prev,
    type: 'expense',
    linkedTransactionId: linkedOriginal.id,
    linkedTransactionLabel: label,
    accountId: prev.accountId ?? linkedOriginal.outflowAccountId ?? null,
  };
}

/** Seed default account once when masters load for new form. */
export function nextValuesForDefaultAccountSeed(
  prev: TransactionFormValues,
  initial: Transaction | null | undefined,
  defaultAccountId: string | null | undefined,
): TransactionFormValues | null {
  if (initial) return null;
  if (prev.accountId == null && defaultAccountId) {
    return { ...prev, accountId: defaultAccountId };
  }
  return null;
}

/** Whether Add-mode shows Link CTA (unlinked new txn). */
export function shouldShowLinkCta(
  initial: Transaction | null | undefined,
  linkedTransactionId: string | null,
): boolean {
  return initial == null && linkedTransactionId == null;
}

export type { MasterType };
