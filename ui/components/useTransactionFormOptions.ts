/**
 * Scoped masters + SelectField options for TransactionForm.
 * Extract-only from TransactionForm (R4) — no behaviour change.
 */

import { useMemo } from 'react';

import type { OrderedAccountType } from '@/domain/accounts';
import {
  filterMastersForScope,
  resolveMasterOwnerAccountId,
  type MasterScope,
} from '@/domain/masters';
import type { AmountDisplayFormat } from '@/domain/money';
import type {
  Account,
  CashbackRate,
  Category,
  Payee,
  PaymentMode,
  Subcategory,
  Tag,
  Transaction,
  TransactionType,
} from '@/storage/local';
import { buildAccountSelectOptions } from '@/ui/components/buildAccountSelectOptions';
import type { SelectOption } from '@/ui/components/SelectField';
import type { TransactionFormValues } from '@/ui/components/buildTransactionInput';
import {
  cashbackRateOptionsFromBp,
  formRewardPointValuePaise,
  liveAccountRewardPointValuePaise,
  liveCashbackDisplay,
  liveCashbackWellLabel,
  mergeCashbackSelectOptions,
  resolveSubcategoryPickerScope,
} from '@/ui/components/transactionFormDerived';
import type { MasterScopeMap } from '@/ui/components/transactionFormPatch';
import { masterOptionLabel } from '@/ui/components/transactionFormOptionLabels';
import { cashbackValueAccent } from '@/ui/presentation';
import { moneyFlow } from '@/ui/theme/tokens';

export type UseTransactionFormOptionsArgs = {
  values: Pick<
    TransactionFormValues,
    | 'type'
    | 'accountId'
    | 'transferToAccountId'
    | 'categoryId'
    | 'amount'
    | 'cashbackPercent'
  >;
  /** Saved row when editing — stored snapshot rule for the cashback well. */
  initial?: Transaction | null;
  accounts: Account[];
  /** Settings account-type order for grouped pickers. */
  accountTypes?: readonly OrderedAccountType[];
  /** Profile “Group accounts by type”. */
  groupAccountsByType?: boolean;
  categories: Category[];
  subcategories: Subcategory[];
  paymentModes: PaymentMode[];
  payees: Payee[];
  tags: Tag[];
  cashbackRates: CashbackRate[];
  masterScopes: MasterScopeMap;
  amountDisplayFormat: AmountDisplayFormat;
  currencySymbol: string;
};

export type UseTransactionFormOptionsResult = {
  masterOwnerAccountId: string | null;
  /** Scoped subcategory list (category→sub open needs this). */
  scopedSubs: Subcategory[];
  categoryOptions: SelectOption[];
  subOptions: SelectOption[];
  accountOptions: SelectOption[];
  transferToOptions: SelectOption[];
  modeOptions: SelectOption[];
  payeeOptions: SelectOption[];
  scopedPayees: Payee[];
  tagOptions: { value: string; label: string }[];
  cashbackSelectOptions: SelectOption[];
  /** Closed well text (`5%*0.25`); sheet options stay plain `5%`. */
  cashbackClosedValueLabel: string | null;
  cashbackAccent:
    | { text: string; color: string }
    | undefined;
  flow: (typeof moneyFlow)[keyof typeof moneyFlow];
  tint: string;
};

export function useTransactionFormOptions({
  values,
  initial = null,
  accounts,
  accountTypes = [],
  groupAccountsByType = false,
  categories,
  subcategories,
  paymentModes,
  payees,
  tags,
  cashbackRates,
  masterScopes,
  amountDisplayFormat,
  currencySymbol,
}: UseTransactionFormOptionsArgs): UseTransactionFormOptionsResult {
  /** Owning account for Account-wise master lists (§12.8). */
  const masterOwnerAccountId = useMemo(() => {
    const outflow = values.type === 'income' ? null : values.accountId;
    const inflow =
      values.type === 'income'
        ? values.accountId
        : values.type === 'transfer'
          ? values.transferToAccountId
          : null;
    return resolveMasterOwnerAccountId(values.type, outflow, inflow);
  }, [values.type, values.accountId, values.transferToAccountId]);

  const scopedCategories = useMemo(
    () =>
      filterMastersForScope(
        categories,
        masterScopes.category,
        masterOwnerAccountId,
      ),
    [categories, masterScopes.category, masterOwnerAccountId],
  );
  // Category G→AW clones subs with account_id; treat as Account-wise for pickers.
  const subScope: MasterScope = resolveSubcategoryPickerScope(masterScopes);
  const scopedSubs = useMemo(
    () =>
      filterMastersForScope(subcategories, subScope, masterOwnerAccountId),
    [subcategories, subScope, masterOwnerAccountId],
  );

  const scopedModes = useMemo(
    () =>
      filterMastersForScope(
        paymentModes,
        masterScopes.payment_mode,
        masterOwnerAccountId,
      ),
    [paymentModes, masterScopes.payment_mode, masterOwnerAccountId],
  );
  const scopedPayees = useMemo(
    () =>
      filterMastersForScope(
        payees,
        masterScopes.payee,
        masterOwnerAccountId,
      ),
    [payees, masterScopes.payee, masterOwnerAccountId],
  );
  const scopedTags = useMemo(
    () =>
      filterMastersForScope(tags, masterScopes.tag, masterOwnerAccountId),
    [tags, masterScopes.tag, masterOwnerAccountId],
  );
  const scopedCashback = useMemo(
    () =>
      filterMastersForScope(
        cashbackRates,
        masterScopes.cashback_rate,
        masterOwnerAccountId,
      ),
    [cashbackRates, masterScopes.cashback_rate, masterOwnerAccountId],
  );

  const kindForCategories: TransactionType | null =
    values.type === 'transfer' ? null : values.type;

  const categoryOptions: SelectOption[] = useMemo(() => {
    if (!kindForCategories) return [];
    return scopedCategories
      .filter((c) => c.kind === kindForCategories)
      .map((c) => ({
        value: c.id,
        label: masterOptionLabel(c.icon, c.name),
        badgeLabel:
          kindForCategories === 'expense' && c.isInvestment ? 'Inv' : undefined,
      }));
  }, [scopedCategories, kindForCategories]);

  const subOptions: SelectOption[] = useMemo(() => {
    if (!values.categoryId) return [];
    return scopedSubs
      .filter((s) => s.categoryId === values.categoryId)
      .map((s) => ({
        value: s.id,
        label: masterOptionLabel(s.icon, s.name),
      }));
  }, [scopedSubs, values.categoryId]);

  const accountOptions: SelectOption[] = useMemo(
    () =>
      buildAccountSelectOptions({
        accounts,
        groupByType: groupAccountsByType,
        typeOrder: accountTypes,
      }),
    [accounts, groupAccountsByType, accountTypes],
  );

  /** Transfer To: same grouping; hide From so user cannot pick same account. */
  const transferToOptions: SelectOption[] = useMemo(
    () =>
      buildAccountSelectOptions({
        accounts,
        groupByType: groupAccountsByType,
        typeOrder: accountTypes,
        excludeIds:
          values.accountId != null ? [values.accountId] : undefined,
      }),
    [accounts, groupAccountsByType, accountTypes, values.accountId],
  );

  const modeOptions: SelectOption[] = useMemo(
    () =>
      scopedModes.map((m) => ({
        value: m.id,
        label: masterOptionLabel(m.icon, m.name),
      })),
    [scopedModes],
  );

  const payeeOptions: SelectOption[] = useMemo(
    () =>
      scopedPayees.map((p) => ({
        value: p.id,
        label: masterOptionLabel(p.icon, p.name),
      })),
    [scopedPayees],
  );

  const tagOptions = useMemo(
    () => scopedTags.map((t) => ({ value: t.id, label: t.name })),
    [scopedTags],
  );

  const cashbackRateOptions = useMemo(
    () => cashbackRateOptionsFromBp(scopedCashback),
    [scopedCashback],
  );

  /**
   * Reward point value for the Cashback % well + ₹ accent.
   * Edit keeps the row snapshot until account or % changes; New / copy / SMS
   * and drafts use the selected account's live value.
   */
  const liveRewardPointValuePaise = useMemo(
    () => liveAccountRewardPointValuePaise(accounts, values.accountId),
    [accounts, values.accountId],
  );

  const rewardPointValuePaise = useMemo(
    () =>
      formRewardPointValuePaise({
        initial,
        accountId: values.accountId,
        cashbackPercent: values.cashbackPercent,
        liveAccountRewardPointValuePaise: liveRewardPointValuePaise,
      }),
    [
      initial,
      values.accountId,
      values.cashbackPercent,
      liveRewardPointValuePaise,
    ],
  );

  /**
   * Live cashback ₹ from amount × % × point value (display only).
   * Expense: same sign as amount; income: flipped (shows − on normal income).
   * Always rendered with an explicit + or −.
   */
  const liveCashback = useMemo(
    () =>
      liveCashbackDisplay(
        values.amount,
        values.cashbackPercent,
        values.type,
        amountDisplayFormat,
        currencySymbol,
        rewardPointValuePaise,
      ),
    [
      values.amount,
      values.cashbackPercent,
      values.type,
      amountDisplayFormat,
      currencySymbol,
      rewardPointValuePaise,
    ],
  );

  /** Percent labels only — signed amount is coloured via SelectField valueAccent. */
  const cashbackSelectOptions = useMemo(
    () => mergeCashbackSelectOptions(cashbackRateOptions, values.cashbackPercent),
    [cashbackRateOptions, values.cashbackPercent],
  );

  /** Closed well (`5%*0.25`); picker rows stay plain percentages. */
  const cashbackClosedValueLabel = useMemo(
    () => liveCashbackWellLabel(values.cashbackPercent, rewardPointValuePaise),
    [values.cashbackPercent, rewardPointValuePaise],
  );

  const cashbackAccent = cashbackValueAccent(liveCashback);

  const flow =
    values.type === 'income'
      ? moneyFlow.income
      : values.type === 'expense'
        ? moneyFlow.expense
        : moneyFlow.transfer;
  const tint = flow.screenTint;

  return {
    masterOwnerAccountId,
    scopedSubs,
    categoryOptions,
    subOptions,
    accountOptions,
    transferToOptions,
    modeOptions,
    payeeOptions,
    scopedPayees,
    tagOptions,
    cashbackSelectOptions,
    cashbackClosedValueLabel,
    cashbackAccent,
    flow,
    tint,
  };
}
