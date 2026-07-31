/**
 * Add / Edit transaction form (PRD §10.4b / §28 · ticket 05a layout).
 * Layout only — conversion via buildTransactionInput; storage via parent.
 */

import { useRouter, type Href } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { Keyboard, StyleSheet, Text, View } from 'react-native';
import { AppPressable } from '@/ui/components/AppPressable';

import {
  nowLocalTimeHm,
  todayIsoLocal,
  type DateDisplayFormat,
  type TimeDisplayFormat,
  DEFAULT_DATE_DISPLAY_FORMAT,
  DEFAULT_TIME_DISPLAY_FORMAT,
} from '@/domain/dates';
import {
  filterMastersForScope,
  resolveMasterOwnerAccountId,
  type MasterScope,
  type MasterType,
} from '@/domain/masters';
import {
  DEFAULT_AMOUNT_DISPLAY_FORMAT,
  formatBpAsPercent,
  formatPercentLabel,
  formatSignedCashback,
  minorToAmountInput,
  parseAmountToMinor,
  parsePercentToBp,
  signedCashbackAmountMinor,
  type AmountDisplayFormat,
} from '@/domain/money';
import type {
  Account,
  CashbackRate,
  Category,
  Payee,
  PaymentMode,
  Subcategory,
  Tag,
  Transaction,
  TransactionInput,
  TransactionType,
} from '@/storage/local';
import { AmountCalculator } from '@/ui/components/AmountCalculator';
import { AmountField } from '@/ui/components/AmountField';
import {
  buildTransactionInput,
  payeeLabelForType,
  type TransactionFormValues,
} from '@/ui/components/buildTransactionInput';
import { DateField } from '@/ui/components/DateField';
import { TimeField } from '@/ui/components/TimeField';
import { resolveAccountEmoji } from '@/ui/components/EmojiIcon';
import { FieldLabel } from '@/ui/components/FieldLabel';
import {
  FORM_FOOTER_DOCK_HEIGHT,
  FormFooter,
} from '@/ui/components/formFooterStyles';
import { KeyboardAwareScroll } from '@/ui/components/KeyboardAwareScroll';
import { MultiSelectPillRow } from '@/ui/components/MultiSelectPillRow';
import { OverflowPillRow } from '@/ui/components/OverflowPillRow';
import { SelectField, type SelectOption } from '@/ui/components/SelectField';
import { TextField } from '@/ui/components/TextField';
import { WarningDialog } from '@/ui/components/WarningDialog';
import { resolveMasterEmoji } from '@/ui/emoji/masterEmoji';
import {
  colors,
  fonts,
  fontSize,
  layout,
  moneyFlow,
  radii,
  space,
} from '@/ui/theme/tokens';

export type { TransactionFormValues } from '@/ui/components/buildTransactionInput';
export { buildTransactionInput } from '@/ui/components/buildTransactionInput';

/** Settings manage lists opened from title gears (list root, not create modal). */
const MANAGE_PATH = {
  accounts: '/settings/accounts',
  categories: '/settings/categories',
  paymentModes: '/settings/payment-modes',
  payees: '/settings/payees',
  tags: '/settings/tags',
  cashbackRates: '/settings/cashback-rates',
} as const;

const DEFAULT_SCOPES: Record<MasterType, MasterScope> = {
  category: 'global',
  subcategory: 'global',
  payment_mode: 'global',
  tag: 'global',
  payee: 'global',
  cashback_rate: 'global',
};

function manageHref(
  path: string,
  scope: MasterScope,
  accountId: string | null,
): Href {
  if (scope === 'individual' && accountId) {
    return `${path}?accountId=${encodeURIComponent(accountId)}` as Href;
  }
  return path as Href;
}

export type MasterScopeMap = Record<MasterType, MasterScope>;

type TransactionFormProps = {
  initial?: Transaction | null;
  /** Preselect account when adding from ledger. */
  defaultAccountId?: string | null;
  accounts: Account[];
  categories: Category[];
  subcategories: Subcategory[];
  paymentModes: PaymentMode[];
  payees: Payee[];
  tags: Tag[];
  cashbackRates?: CashbackRate[];
  /** Global vs Individual per master type (ticket 06). Defaults all global. */
  masterScopes?: MasterScopeMap;
  submitLabel: string;
  saving: boolean;
  error: string | null;
  onClearError?: () => void;
  currencySymbol?: string;
  dateDisplayFormat?: DateDisplayFormat;
  timeDisplayFormat?: TimeDisplayFormat;
  amountDisplayFormat?: AmountDisplayFormat;
  onSubmit: (input: TransactionInput) => Promise<void>;
  onCancel?: () => void;
  onDelete?: () => void;
  deleting?: boolean;
};

function primaryAccountId(tx: Transaction): string | null {
  if (tx.type === 'income') return tx.inflowAccountId;
  return tx.outflowAccountId;
}

function amountFromTx(
  tx: Transaction,
  format: AmountDisplayFormat,
): string {
  let minor = 0;
  if (tx.type === 'income') minor = tx.incomeAmountMinor;
  else if (tx.type === 'expense') minor = tx.expenseAmountMinor;
  else minor = tx.transferAmountMinor;
  return minorToAmountInput(minor, format);
}

function fromTransaction(
  tx: Transaction,
  format: AmountDisplayFormat,
): TransactionFormValues {
  const bp = tx.cashbackPercentBp ?? 0;
  const cashbackPercent = bp === 0 ? '' : formatBpAsPercent(bp);
  return {
    type: tx.type,
    accountId: primaryAccountId(tx),
    transferToAccountId: tx.type === 'transfer' ? tx.inflowAccountId : null,
    categoryId: tx.categoryId,
    subcategoryId: tx.subcategoryId,
    amount: amountFromTx(tx, format),
    transactionDate: tx.transactionDate,
    transactionTime: tx.transactionTime,
    paymentModeId: tx.paymentModeId,
    payeeId: tx.payeeId,
    tagIds: [...tx.tagIds],
    remarks: tx.remarks ?? '',
    cashbackPercent,
  };
}

function emptyValues(defaultAccountId: string | null): TransactionFormValues {
  return {
    type: 'expense',
    accountId: defaultAccountId,
    transferToAccountId: null,
    categoryId: null,
    subcategoryId: null,
    amount: '',
    transactionDate: todayIsoLocal(),
    /** Default now so same-day ordering is meaningful; user can clear. */
    transactionTime: nowLocalTimeHm(),
    paymentModeId: null,
    payeeId: null,
    tagIds: [],
    remarks: '',
    cashbackPercent: '',
  };
}

function masterOptionLabel(icon: string | null | undefined, name: string): string {
  const emoji = resolveMasterEmoji(icon);
  return emoji ? `${emoji} ${name}` : name;
}

function accountOptionLabel(account: Account): string {
  return `${resolveAccountEmoji(account.icon, account.type)} ${account.name}`;
}

const TYPE_OPTIONS: { key: TransactionType; label: string }[] = [
  { key: 'expense', label: 'Expense' },
  { key: 'income', label: 'Income' },
  { key: 'transfer', label: 'Transfer' },
];

export function TransactionForm({
  initial,
  defaultAccountId = null,
  accounts,
  categories,
  subcategories,
  paymentModes,
  payees,
  tags,
  cashbackRates = [],
  masterScopes = DEFAULT_SCOPES,
  submitLabel,
  saving,
  error,
  onClearError,
  currencySymbol = '₹',
  dateDisplayFormat = DEFAULT_DATE_DISPLAY_FORMAT,
  timeDisplayFormat = DEFAULT_TIME_DISPLAY_FORMAT,
  amountDisplayFormat = DEFAULT_AMOUNT_DISPLAY_FORMAT,
  onSubmit,
  onCancel,
  onDelete,
  deleting = false,
}: TransactionFormProps) {
  const router = useRouter();
  const [values, setValues] = useState<TransactionFormValues>(() =>
    initial
      ? fromTransaction(initial, amountDisplayFormat)
      : emptyValues(defaultAccountId),
  );
  const [localError, setLocalError] = useState<string | null>(null);
  const [calcOpen, setCalcOpen] = useState(false);

  // Seed account once when masters load for new form.
  useEffect(() => {
    if (initial) return;
    if (values.accountId == null && defaultAccountId) {
      setValues((prev) => ({ ...prev, accountId: defaultAccountId }));
    }
  }, [defaultAccountId, initial, values.accountId]);

  /** Owning account for Individual master lists (§12.8). */
  const masterOwnerAccountId = useMemo(() => {
    const outflow =
      values.type === 'income' ? null : values.accountId;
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
  // Category G→I clones subs with account_id; treat as Individual for pickers.
  const subScope: MasterScope =
    masterScopes.category === 'individual' ||
    masterScopes.subcategory === 'individual'
      ? 'individual'
      : 'global';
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

  const kindForCategories =
    values.type === 'transfer' ? null : values.type;

  const categoryOptions: SelectOption[] = useMemo(() => {
    if (!kindForCategories) return [];
    return scopedCategories
      .filter((c) => c.kind === kindForCategories)
      .map((c) => ({
        value: c.id,
        label: masterOptionLabel(c.icon, c.name),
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
      accounts.map((a) => ({
        value: a.id,
        label: accountOptionLabel(a),
      })),
    [accounts],
  );

  /** Transfer To: hide From account so user cannot pick same account. */
  const transferToOptions: SelectOption[] = useMemo(
    () => accountOptions.filter((o) => o.value !== values.accountId),
    [accountOptions, values.accountId],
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
    () =>
      scopedCashback.map((r) => ({
        value: formatBpAsPercent(r.percentBp),
        label: formatPercentLabel(r.percentBp),
      })),
    [scopedCashback],
  );

  /**
   * Live cashback ₹ from amount × % (display only).
   * Expense: same sign as amount; income: flipped (shows − on normal income).
   * Always rendered with an explicit + or −.
   */
  const liveCashback = useMemo(() => {
    try {
      const amountMinor = values.amount.trim()
        ? parseAmountToMinor(values.amount, amountDisplayFormat)
        : 0;
      const bp = parsePercentToBp(values.cashbackPercent);
      if (bp === 0 || amountMinor === 0) return null;
      const minor = signedCashbackAmountMinor(amountMinor, bp, values.type);
      if (minor === 0) return null;
      return formatSignedCashback(minor, currencySymbol, amountDisplayFormat);
    } catch {
      return null;
    }
  }, [
    values.amount,
    values.cashbackPercent,
    values.type,
    amountDisplayFormat,
    currencySymbol,
  ]);

  const flow =
    values.type === 'income'
      ? moneyFlow.income
      : values.type === 'expense'
        ? moneyFlow.expense
        : moneyFlow.transfer;
  const tint = flow.screenTint;

  function openManage(
    path: (typeof MANAGE_PATH)[keyof typeof MANAGE_PATH],
    scope: MasterScope = 'global',
  ) {
    router.push(manageHref(path, scope, masterOwnerAccountId));
  }

  function patch(partial: Partial<TransactionFormValues>) {
    setValues((prev) => {
      const next = { ...prev, ...partial };

      // Type change: clear category/sub when switching income↔expense/transfer.
      if (partial.type != null && partial.type !== prev.type) {
        next.categoryId = null;
        next.subcategoryId = null;
        if (partial.type !== 'transfer') {
          next.transferToAccountId = null;
        }
      }

      // Category change: clear subcategory if parent no longer matches.
      if (
        partial.categoryId !== undefined &&
        partial.categoryId !== prev.categoryId
      ) {
        if (next.subcategoryId) {
          const sub = subcategories.find((s) => s.id === next.subcategoryId);
          if (!sub || sub.categoryId !== next.categoryId) {
            next.subcategoryId = null;
          }
        }
      }

      // If From account changes and To matched old From, clear To.
      if (
        partial.accountId !== undefined &&
        partial.accountId !== prev.accountId &&
        next.transferToAccountId != null &&
        next.transferToAccountId === partial.accountId
      ) {
        next.transferToAccountId = null;
      }

      // Individual masters: account change invalidates previous account's picks.
      if (
        partial.accountId !== undefined &&
        partial.accountId !== prev.accountId
      ) {
        const anyIndividual = Object.values(masterScopes).some(
          (s) => s === 'individual',
        );
        if (anyIndividual) {
          next.categoryId = null;
          next.subcategoryId = null;
          next.paymentModeId = null;
          next.payeeId = null;
          next.tagIds = [];
        }
      }

      return next;
    });
    setLocalError(null);
  }

  async function handleSubmit() {
    // Dismiss before write/navigation so KASV is not mid-layout when the
    // screen unmounts (Fabric Android reparent crash).
    Keyboard.dismiss();
    setLocalError(null);
    try {
      const input = buildTransactionInput(
        values,
        subcategories.map((s) => ({ id: s.id, categoryId: s.categoryId })),
        dateDisplayFormat,
        amountDisplayFormat,
      );
      await onSubmit(input);
    } catch (e) {
      const message =
        e instanceof Error ? e.message : 'Could not save. Please try again.';
      setLocalError(message);
    }
  }

  const displayError = localError ?? error;

  function dismissError() {
    setLocalError(null);
    onClearError?.();
  }

  const isTransfer = values.type === 'transfer';
  const subDisabled =
    saving || !values.categoryId || subOptions.length === 0;
  const payeeFieldLabel = payeeLabelForType(values.type);

  return (
    <View style={styles.root}>
      {/* Type wash on the form body only — footer stays solid navy (no tint). */}
      <KeyboardAwareScroll
        style={[styles.flex, { backgroundColor: tint }]}
        contentContainerStyle={styles.scroll}
        extraScrollHeight={FORM_FOOTER_DOCK_HEIGHT + space[24]}
      >
        {/* 1. Account — always labeled Account; gear → Settings Accounts */}
        <SelectField
          label="Account"
          required
          options={accountOptions}
          value={values.accountId}
          onChange={(accountId) => patch({ accountId })}
          placeholder="Select account"
          sheetTitle="Choose account"
          disabled={saving}
          searchThreshold={6}
          onGearPress={() => openManage(MANAGE_PATH.accounts)}
          gearAccessibilityLabel="Manage accounts"
        />

        {/* 2. Type chips — fixed position (do not move when type changes) */}
        <View style={styles.typeRow}>
          {TYPE_OPTIONS.map((opt) => {
            const selected = values.type === opt.key;
            const flow =
              opt.key === 'income'
                ? moneyFlow.income
                : opt.key === 'expense'
                  ? moneyFlow.expense
                  : moneyFlow.transfer;
            return (
              <AppPressable
                key={opt.key}
                accessibilityRole="button"
                accessibilityState={{ selected }}
                disabled={saving}
                onPress={() => patch({ type: opt.key })}
                style={[
                  styles.typeChip,
                  selected && {
                    backgroundColor: flow.soft,
                    borderColor: flow.border,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.typeChipLabel,
                    selected && { color: flow.solid },
                  ]}
                >
                  {opt.label}
                </Text>
              </AppPressable>
            );
          })}
        </View>

        {/* 3. Shared seamless box — Category·Sub or From·To */}
        <View style={styles.pairWrap}>
          <FieldLabel
            label={isTransfer ? 'From' : 'Category'}
            pairLabel={isTransfer ? 'To' : 'Subcategory'}
            required
            onGearPress={() =>
              openManage(
                isTransfer ? MANAGE_PATH.accounts : MANAGE_PATH.categories,
                isTransfer ? 'global' : masterScopes.category,
              )
            }
            gearAccessibilityLabel={
              isTransfer ? 'Manage accounts' : 'Manage categories'
            }
          />
          <View style={styles.pairChrome}>
            {isTransfer ? (
              <>
                <SelectField
                  hideLabel
                  embedded
                  dense
                  options={accountOptions}
                  value={values.accountId}
                  onChange={() => {
                    /* From is a disabled mirror of Account above */
                  }}
                  placeholder="From"
                  sheetTitle="From"
                  disabled
                />
                <View style={styles.pairDivider} />
                <SelectField
                  hideLabel
                  embedded
                  dense
                  options={transferToOptions}
                  value={values.transferToAccountId}
                  onChange={(transferToAccountId) =>
                    patch({ transferToAccountId })
                  }
                  placeholder="To"
                  sheetTitle="To account"
                  disabled={saving}
                  searchThreshold={6}
                />
              </>
            ) : (
              <>
                <SelectField
                  hideLabel
                  embedded
                  dense
                  options={categoryOptions}
                  value={values.categoryId}
                  onChange={(categoryId) => patch({ categoryId })}
                  placeholder="Category"
                  sheetTitle="Category"
                  disabled={saving}
                  searchThreshold={6}
                />
                <View style={styles.pairDivider} />
                <SelectField
                  hideLabel
                  embedded
                  dense
                  options={subOptions}
                  value={values.subcategoryId}
                  onChange={(subcategoryId) => patch({ subcategoryId })}
                  placeholder="Subcategory"
                  allowNone
                  noneLabel="None"
                  sheetTitle="Subcategory"
                  disabled={subDisabled}
                  searchThreshold={6}
                />
              </>
            )}
          </View>
        </View>

        {/* 4–5. Amount and Date — full width, separate rows */}
        <AmountField
          label="Amount"
          required
          value={values.amount}
          amountDisplayFormat={amountDisplayFormat}
          currencySymbol={currencySymbol}
          accentColor={flow.solid}
          editable={!saving}
          onChangeValue={(amount) => patch({ amount })}
          onRequestCalculator={() => setCalcOpen(true)}
        />

        {/* Date (calendar left) · Time (clock right) — shared type accent */}
        <View style={styles.dateTimeRow}>
          <DateField
            label="Date"
            required
            compact
            style={styles.dateCol}
            valueIso={values.transactionDate}
            dateDisplayFormat={dateDisplayFormat}
            accentColor={flow.solid}
            accentSoft={flow.soft}
            editable={!saving}
            onChangeIso={(transactionDate) => patch({ transactionDate })}
          />
          <TimeField
            label="Time"
            compact
            style={styles.timeCol}
            valueHm={values.transactionTime}
            timeDisplayFormat={timeDisplayFormat}
            accentColor={flow.solid}
            accentSoft={flow.soft}
            editable={!saving}
            onChangeHm={(transactionTime) => patch({ transactionTime })}
          />
        </View>

        {/* 6. Remarks — above payment mode / payee */}
        <TextField
          label="Remarks"
          value={values.remarks}
          onChangeText={(remarks) => patch({ remarks })}
          placeholder="Notes…"
          multiline
          numberOfLines={4}
          style={styles.remarks}
          editable={!saving}
        />

        {/* 7. Payment mode | Payee side by side */}
        <View style={styles.halfRow}>
          <View style={styles.half}>
            <SelectField
              label="Payment mode"
              options={modeOptions}
              value={values.paymentModeId}
              onChange={(paymentModeId) => patch({ paymentModeId })}
              allowNone
              noneLabel="None"
              sheetTitle="Payment mode"
              disabled={saving}
              searchThreshold={6}
              onGearPress={() =>
                openManage(MANAGE_PATH.paymentModes, masterScopes.payment_mode)
              }
              gearAccessibilityLabel="Manage payment modes"
            />
          </View>
          <View style={styles.half}>
            <SelectField
              label={payeeFieldLabel}
              options={payeeOptions}
              value={values.payeeId}
              onChange={(payeeId) => patch({ payeeId })}
              allowNone
              noneLabel="None"
              sheetTitle="Payee"
              disabled={saving}
              searchThreshold={6}
              onGearPress={() =>
                openManage(MANAGE_PATH.payees, masterScopes.payee)
              }
              gearAccessibilityLabel="Manage payees"
            />
          </View>
        </View>

        {/* 8. Tags — icon well + display chips (flow accent; border-color divider) */}
        <MultiSelectPillRow
          label="Tags"
          options={tagOptions}
          values={values.tagIds}
          onChange={(tagIds) => patch({ tagIds })}
          disabled={saving}
          sheetTitle="Tags"
          chooseLabel="Choose tags"
          accentColor={flow.solid}
          accentSoft={flow.soft}
          onGearPress={() => openManage(MANAGE_PATH.tags, masterScopes.tag)}
          gearAccessibilityLabel="Manage tags"
        />

        {/* 9. Cashback % — expense/income only; chips from master + free type */}
        {!isTransfer ? (
          <View style={styles.cashbackBlock}>
            <TextField
              label="Cashback %"
              hint={
                liveCashback
                  ? `Cashback Amt: ${liveCashback.text}`
                  : undefined
              }
              hintBullet={liveCashback != null}
              hintColor={
                liveCashback
                  ? liveCashback.positive
                    ? colors.moneyPositive
                    : colors.moneyNegative
                  : undefined
              }
              value={values.cashbackPercent}
              onChangeText={(cashbackPercent) => patch({ cashbackPercent })}
              placeholder="e.g. 1.75"
              keyboardType="decimal-pad"
              editable={!saving}
              suffix="%"
              dense
              containerStyle={styles.cashbackField}
              onGearPress={() =>
                openManage(
                  MANAGE_PATH.cashbackRates,
                  masterScopes.cashback_rate,
                )
              }
              gearAccessibilityLabel="Manage cashback rates"
            />
            {cashbackRateOptions.length > 0 ? (
              <OverflowPillRow
                options={cashbackRateOptions}
                value={
                  values.cashbackPercent.trim()
                    ? values.cashbackPercent.trim()
                    : null
                }
                onChange={(next) =>
                  patch({ cashbackPercent: next ?? '' })
                }
                allowNone
                noneLabel="None"
                // 4 rates + None on one line; further rates only via …
                maxVisible={4}
                disabled={saving}
                searchThreshold={10}
              />
            ) : null}
          </View>
        ) : null}

        {/* Placeholders for ticket 07 */}
        <View style={styles.placeholderBlock}>
          <Text style={styles.placeholderTitle}>Link to original</Text>
          <Text style={styles.placeholderBody}>
            Refund link search arrives in a later update.
          </Text>
        </View>
        <View style={styles.placeholderBlock}>
          <Text style={styles.placeholderTitle}>Reconciled</Text>
          <Text style={styles.placeholderBody}>
            Statement match marker arrives with refunds.
          </Text>
        </View>
      </KeyboardAwareScroll>

      {/* Shared form footer; solid so type wash stays out of the bar */}
      <FormFooter
        solid
        onCancel={onCancel}
        onDelete={onDelete}
        onSave={() => void handleSubmit()}
        saveLabel={submitLabel}
        saving={saving}
        deleting={deleting}
      />

      <WarningDialog
        visible={displayError != null}
        mode="notice"
        tone="danger"
        title={localError != null ? 'Check your details' : 'Could not complete'}
        message={displayError ?? ''}
        onCancel={dismissError}
      />

      {/* Outside KeyboardAwareScroll — Fabric-safe Modal host. */}
      <AmountCalculator
        visible={calcOpen}
        seedValue={values.amount}
        amountDisplayFormat={amountDisplayFormat}
        currencySymbol={currencySymbol}
        onConfirm={(next) => {
          patch({ amount: next });
          setCalcOpen(false);
        }}
        onDiscard={() => setCalcOpen(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.background,
  },
  flex: { flex: 1 },
  scroll: {
    /** Near full-bleed — L/R from screen edge (`layout.screenHorizontalPadding`). */
    paddingHorizontal: layout.screenHorizontalPadding,
    paddingTop: space[12],
    paddingBottom: space[24],
  },
  typeRow: {
    flexDirection: 'row',
    gap: space[8],
    marginBottom: space[16],
  },
  /** Date (flex) + Time (narrower) on one row. */
  dateTimeRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: space[10],
    marginBottom: space[16],
  },
  dateCol: {
    flex: 1.35,
    minWidth: 0,
  },
  timeCol: {
    flex: 1,
    minWidth: 0,
    maxWidth: 148,
  },
  typeChip: {
    flex: 1,
    minHeight: 44,
    borderRadius: radii.pill,
    borderWidth: 1.5,
    borderColor: colors.strokeStrong,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  typeChipLabel: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.body, // 15
    color: colors.textMuted,
  },
  pairWrap: {
    marginBottom: space[16],
  },
  pairChrome: {
    borderRadius: radii.md,
    borderWidth: 1.5,
    borderColor: colors.fieldBorder,
    backgroundColor: 'rgba(0, 8, 20, 0.45)',
    overflow: 'hidden',
  },
  pairDivider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: colors.strokeStrong,
    marginHorizontal: space[14],
  },
  halfRow: {
    flexDirection: 'row',
    gap: space[10],
    alignItems: 'flex-start',
  },
  half: {
    flex: 1,
    minWidth: 0,
  },
  remarks: {
    minHeight: 96,
    textAlignVertical: 'top',
  },
  cashbackBlock: {
    marginBottom: space[16],
    gap: space[8],
  },
  cashbackField: {
    marginBottom: 0,
  },
  placeholderBlock: {
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.stroke,
    backgroundColor: 'rgba(0, 8, 20, 0.35)',
    padding: space[12],
    marginBottom: space[12],
    opacity: 0.7,
  },
  placeholderTitle: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.md,
    color: colors.textSoft,
    marginBottom: space[4],
  },
  placeholderBody: {
    fontFamily: fonts.regular,
    fontSize: fontSize.sm,
    color: colors.textMuted,
  },
});
