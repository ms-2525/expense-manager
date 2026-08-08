/**
 * Settings → Intelligence → Recurring template form.
 * Same Option A chrome as TransactionForm (hero + field groups + type wash).
 * Schedule / name / active are template-only; no tags, link, attachments, SMS.
 */

import { useNavigation, useRouter } from 'expo-router';
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { OrderedAccountType } from '@/domain/accounts';
import {
  DEFAULT_DATE_DISPLAY_FORMAT,
  DEFAULT_TIME_DISPLAY_FORMAT,
  formatHmForDisplay,
  formatIsoForDisplay,
  todayIsoLocal,
  type DateDisplayFormat,
  type TimeDisplayFormat,
} from '@/domain/dates';
import {
  filterMastersForScope,
  resolveMasterOwnerAccountId,
  type MasterScope,
  type MasterType,
} from '@/domain/masters';
import {
  DEFAULT_AMOUNT_DISPLAY_FORMAT,
  formatAmountFieldDisplay,
  formatBpAsPercent,
  formatPercentLabel,
  formatSignedCashback,
  minorToAmountInput,
  parseAmountToMinor,
  parsePercentToBp,
  signedCashbackAmountMinor,
  type AmountDisplayFormat,
} from '@/domain/money';
import {
  prdWeekdayFromIso,
  setWeekdayMaskBit,
  weekdayMaskHas,
  type RecurringPattern,
} from '@/domain/recurring';
import type { TransactionType } from '@/domain/transactions';
import type {
  Account,
  CashbackRate,
  Category,
  Payee,
  PaymentMode,
  RecurringTemplate,
  RecurringTemplateInput,
  Subcategory,
} from '@/storage/local';
import { AmountCalculator } from '@/ui/components/AmountCalculator';
import { AppPressable } from '@/ui/components/AppPressable';
import { buildAccountSelectOptions } from '@/ui/components/buildAccountSelectOptions';
import { payeeLabelForType } from '@/ui/components/buildTransactionInput';
import { DateField } from '@/ui/components/DateField';
import { RelativeDayHint } from '@/ui/components/RelativeDayHint';
import { resolveAccountEmoji } from '@/ui/components/EmojiIcon';
import { FieldLabel } from '@/ui/components/FieldLabel';
import {
  FormFooter,
  formFooterScrollClearance,
} from '@/ui/components/formFooterStyles';
import { KeyboardAwareScroll } from '@/ui/components/KeyboardAwareScroll';
import {
  MANAGE_PATH,
  manageHref,
} from '@/ui/components/masterManagePaths';
import { RemarksField } from '@/ui/components/RemarksField';
import { SelectField, type SelectOption } from '@/ui/components/SelectField';
import { TextField } from '@/ui/components/TextField';
import { TimeField } from '@/ui/components/TimeField';
import { Toggle } from '@/ui/components/Toggle';
import {
  TransactionFieldGroup,
  TransactionFormHero,
  TransactionTypeHeaderWash,
} from '@/ui/components/transactionFormChrome';
import { transactionFormLayoutStyles as styles } from '@/ui/components/transactionFormLayoutStyles';
import { WarningDialog } from '@/ui/components/WarningDialog';
import { resolveMasterEmoji } from '@/ui/emoji/masterEmoji';
import { afterOverlayExit } from '@/ui/motion';
import { transactionPrimaryAmountColorRole } from '@/ui/presentation';
import {
  buildRecurringTemplateInput,
  type RecurringTemplateFormValues,
} from '@/ui/recurring/buildRecurringTemplateInput';
import {
  MONTH_DAY_OPTIONS,
  MONTH_OPTIONS,
  RECURRING_PATTERN_OPTIONS,
  WEEKDAY_OPTIONS,
} from '@/ui/recurring/patternLabels';
import { colors, fonts, fontSize, moneyFlow, radii, space } from '@/ui/theme/tokens';

export type MasterScopeMap = Record<MasterType, MasterScope>;

const DEFAULT_SCOPES: MasterScopeMap = {
  category: 'global',
  subcategory: 'global',
  payment_mode: 'global',
  tag: 'global',
  payee: 'global',
  cashback_rate: 'global',
};

const TYPE_OPTIONS: { key: TransactionType; label: string }[] = [
  { key: 'expense', label: 'Expense' },
  { key: 'income', label: 'Income' },
  { key: 'transfer', label: 'Transfer' },
];

type Props = {
  initial?: RecurringTemplate | null;
  accounts: Account[];
  /** Settings account-type order (grouped account pickers). */
  accountTypes?: readonly OrderedAccountType[];
  /** Profile “Group accounts by type”. */
  groupAccountsByType?: boolean;
  categories: Category[];
  subcategories: Subcategory[];
  paymentModes: PaymentMode[];
  payees: Payee[];
  cashbackRates?: CashbackRate[];
  masterScopes?: MasterScopeMap;
  /** Non-editable detail — same field layout as edit (DRY with TransactionDetail pattern). */
  readOnly?: boolean;
  submitLabel?: string;
  saving?: boolean;
  error?: string | null;
  onClearError?: () => void;
  currencySymbol?: string;
  dateDisplayFormat?: DateDisplayFormat;
  timeDisplayFormat?: TimeDisplayFormat;
  amountDisplayFormat?: AmountDisplayFormat;
  onSubmit?: (input: RecurringTemplateInput) => Promise<void>;
  onCancel?: () => void;
  onDelete?: () => void;
  deleting?: boolean;
};

function primaryAccountId(t: RecurringTemplate): string | null {
  if (t.type === 'income') return t.inflowAccountId;
  return t.outflowAccountId;
}

function amountFromTemplate(
  t: RecurringTemplate,
  format: AmountDisplayFormat,
): string {
  let minor = 0;
  if (t.type === 'income') minor = t.incomeAmountMinor;
  else if (t.type === 'expense') minor = t.expenseAmountMinor;
  else minor = t.transferAmountMinor;
  return minorToAmountInput(minor, format);
}

function fromTemplate(
  t: RecurringTemplate,
  format: AmountDisplayFormat,
): RecurringTemplateFormValues {
  const bp = t.cashbackPercentBp ?? 0;
  return {
    name: t.name ?? '',
    type: t.type,
    accountId: primaryAccountId(t),
    transferToAccountId: t.type === 'transfer' ? t.inflowAccountId : null,
    categoryId: t.categoryId,
    subcategoryId: t.subcategoryId,
    amount: amountFromTemplate(t, format),
    paymentModeId: t.paymentModeId,
    payeeId: t.payeeId,
    remarks: t.remarks ?? '',
    cashbackPercent: bp === 0 ? '' : formatBpAsPercent(bp),
    pattern: t.pattern,
    weeklyWeekday: t.weeklyWeekday,
    weeklyDaysMask: t.weeklyDaysMask ?? 0,
    monthDay: t.monthDay,
    annualMonth: t.annualMonth,
    annualDay: t.annualDay,
    startDate: t.startDate,
    transactionTime: t.transactionTime,
    endDate: t.endDate,
    isActive: t.isActive,
  };
}

function emptyValues(): RecurringTemplateFormValues {
  const start = todayIsoLocal();
  return {
    name: '',
    type: 'expense',
    accountId: null,
    transferToAccountId: null,
    categoryId: null,
    subcategoryId: null,
    amount: '',
    paymentModeId: null,
    payeeId: null,
    remarks: '',
    cashbackPercent: '',
    pattern: 'monthly_once',
    weeklyWeekday: prdWeekdayFromIso(start),
    weeklyDaysMask: 1 << prdWeekdayFromIso(start),
    monthDay: Number(start.slice(8, 10)),
    annualMonth: Number(start.slice(5, 7)),
    annualDay: Number(start.slice(8, 10)),
    startDate: start,
    transactionTime: null,
    endDate: null,
    isActive: true,
  };
}

function masterOptionLabel(icon: string | null | undefined, name: string): string {
  const emoji = resolveMasterEmoji(icon);
  return emoji ? `${emoji} ${name}` : name;
}

export function RecurringTemplateForm({
  initial,
  accounts,
  accountTypes = [],
  groupAccountsByType = false,
  categories,
  subcategories,
  paymentModes,
  payees,
  cashbackRates = [],
  masterScopes = DEFAULT_SCOPES,
  readOnly = false,
  submitLabel = 'Save',
  saving = false,
  error = null,
  onClearError,
  currencySymbol = '₹',
  dateDisplayFormat = DEFAULT_DATE_DISPLAY_FORMAT,
  timeDisplayFormat = DEFAULT_TIME_DISPLAY_FORMAT,
  amountDisplayFormat = DEFAULT_AMOUNT_DISPLAY_FORMAT,
  onSubmit,
  onCancel,
  onDelete,
  deleting = false,
}: Props) {
  const navigation = useNavigation();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const footerScrollClearance = readOnly
    ? space[24] + insets.bottom
    : formFooterScrollClearance(insets.bottom);
  const canEdit = !saving && !readOnly;

  const [values, setValues] = useState<RecurringTemplateFormValues>(() =>
    initial ? fromTemplate(initial, amountDisplayFormat) : emptyValues(),
  );
  const [hasEndDate, setHasEndDate] = useState(
    () => initial?.endDate != null,
  );
  const [calcOpen, setCalcOpen] = useState(false);
  const [dateOpenRequestId, setDateOpenRequestId] = useState(0);
  const [timeOpenRequestId, setTimeOpenRequestId] = useState(0);
  const [accountOpenRequestId, setAccountOpenRequestId] = useState(0);
  const [transferToOpenRequestId, setTransferToOpenRequestId] = useState(0);
  const [subOpenRequestId, setSubOpenRequestId] = useState(0);
  const cancelSubOpenRef = useRef<(() => void) | null>(null);
  const [localError, setLocalError] = useState<string | null>(null);

  useEffect(
    () => () => {
      cancelSubOpenRef.current?.();
      cancelSubOpenRef.current = null;
    },
    [],
  );

  const displayError = localError ?? error;

  function dismissError() {
    setLocalError(null);
    onClearError?.();
  }

  const flow =
    values.type === 'income'
      ? moneyFlow.income
      : values.type === 'expense'
        ? moneyFlow.expense
        : moneyFlow.transfer;
  const tint = flow.screenTint;

  useLayoutEffect(() => {
    navigation.setOptions({
      headerStyle: { backgroundColor: 'transparent' },
      headerShadowVisible: false,
      headerBackground: () => <TransactionTypeHeaderWash tint={tint} />,
    });
  }, [navigation, tint]);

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

  const subScope: MasterScope =
    masterScopes.category === 'account_wise' ||
    masterScopes.subcategory === 'account_wise'
      ? 'account_wise'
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
      filterMastersForScope(payees, masterScopes.payee, masterOwnerAccountId),
    [payees, masterScopes.payee, masterOwnerAccountId],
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

  const accountOptions: SelectOption[] = useMemo(
    () =>
      buildAccountSelectOptions({
        accounts,
        groupByType: groupAccountsByType,
        typeOrder: accountTypes,
      }),
    [accounts, groupAccountsByType, accountTypes],
  );

  const transferToOptions = useMemo(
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

  const kindForCategories = values.type === 'transfer' ? null : values.type;

  const categoryOptions: SelectOption[] = useMemo(
    () =>
      kindForCategories
        ? scopedCategories
            .filter((c) => c.kind === kindForCategories)
            .map((c) => ({
              value: c.id,
              label: masterOptionLabel(c.icon, c.name),
              badgeLabel:
                c.kind === 'expense' && c.isInvestment ? 'Inv' : undefined,
            }))
        : [],
    [kindForCategories, scopedCategories],
  );

  const subOptions: SelectOption[] = useMemo(
    () =>
      values.categoryId
        ? scopedSubs
            .filter((s) => s.categoryId === values.categoryId)
            .map((s) => ({
              value: s.id,
              label: masterOptionLabel(s.icon, s.name),
            }))
        : [],
    [values.categoryId, scopedSubs],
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

  const cashbackRateOptions = useMemo(
    () =>
      scopedCashback.map((r) => ({
        value: formatBpAsPercent(r.percentBp),
        label: formatPercentLabel(r.percentBp),
      })),
    [scopedCashback],
  );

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

  const cashbackSelectOptions = useMemo(() => {
    const opts = [...cashbackRateOptions];
    const current = values.cashbackPercent.trim();
    if (current && !opts.some((o) => o.value === current)) {
      opts.unshift({
        value: current,
        label: current.includes('%') ? current : `${current}%`,
      });
    }
    return opts;
  }, [cashbackRateOptions, values.cashbackPercent]);

  const cashbackAccent = liveCashback
    ? {
        text: liveCashback.text,
        color: liveCashback.positive
          ? colors.moneyPositive
          : colors.moneyNegative,
      }
    : undefined;

  function patch(partial: Partial<RecurringTemplateFormValues>) {
    onClearError?.();
    setLocalError(null);
    setValues((prev) => {
      const next = { ...prev, ...partial };

      if (partial.type != null && partial.type !== prev.type) {
        next.categoryId = null;
        next.subcategoryId = null;
        if (partial.type !== 'transfer') {
          next.transferToAccountId = null;
        }
      }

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

      if (
        partial.accountId !== undefined &&
        partial.accountId !== prev.accountId &&
        next.transferToAccountId != null &&
        next.transferToAccountId === partial.accountId
      ) {
        next.transferToAccountId = null;
      }

      return next;
    });
  }

  function openManage(
    path: (typeof MANAGE_PATH)[keyof typeof MANAGE_PATH],
    scope: MasterScope = 'global',
  ) {
    router.push(manageHref(path, scope, masterOwnerAccountId));
  }

  function onCategoryChange(categoryId: string | null) {
    patch({ categoryId, subcategoryId: null });
    cancelSubOpenRef.current?.();
    cancelSubOpenRef.current = null;
    if (categoryId && scopedSubs.some((s) => s.categoryId === categoryId)) {
      cancelSubOpenRef.current = afterOverlayExit(() => {
        cancelSubOpenRef.current = null;
        setSubOpenRequestId((n) => n + 1);
      });
    }
  }

  async function handleSave() {
    if (!onSubmit) return;
    setLocalError(null);
    try {
      const input = buildRecurringTemplateInput(
        {
          ...values,
          endDate: hasEndDate ? values.endDate : null,
        },
        subcategories.map((s) => ({ id: s.id, categoryId: s.categoryId })),
        dateDisplayFormat,
        amountDisplayFormat,
      );
      await onSubmit(input);
    } catch (e) {
      setLocalError(e instanceof Error ? e.message : 'Could not save.');
    }
  }

  const isTransfer = values.type === 'transfer';
  const subDisabled =
    !canEdit || !values.categoryId || subOptions.length === 0;
  const payeeFieldLabel = payeeLabelForType(values.type);

  const amountFmt = formatAmountFieldDisplay(
    values.amount,
    amountDisplayFormat,
  );
  let amountFigureColor = flow.solid;
  try {
    const liveMinor = values.amount.trim()
      ? parseAmountToMinor(values.amount, amountDisplayFormat)
      : 0;
    const role = transactionPrimaryAmountColorRole(values.type, liveMinor);
    if (role === 'positive') amountFigureColor = colors.moneyPositive;
    else if (role === 'negative') amountFigureColor = colors.moneyNegative;
  } catch {
    // Incomplete typing — keep type accent.
  }

  const selectedAccount = values.accountId
    ? accounts.find((a) => a.id === values.accountId)
    : null;
  const accountLabel = selectedAccount ? selectedAccount.name : '';
  const accountEmoji = selectedAccount
    ? resolveAccountEmoji(selectedAccount.icon, selectedAccount.type)
    : null;
  const selectedTransferTo = values.transferToAccountId
    ? accounts.find((a) => a.id === values.transferToAccountId)
    : null;
  const transferToLabel = selectedTransferTo ? selectedTransferTo.name : '';
  const transferToEmoji = selectedTransferTo
    ? resolveAccountEmoji(selectedTransferTo.icon, selectedTransferTo.type)
    : null;

  const startDateLabel = values.startDate
    ? formatIsoForDisplay(values.startDate, dateDisplayFormat)
    : '';
  const timeLabel = formatHmForDisplay(
    values.transactionTime,
    timeDisplayFormat,
  );

  return (
    <View style={styles.root}>
      <View style={styles.scrollHost} collapsable={false}>
        <KeyboardAwareScroll
          style={[styles.flex, { backgroundColor: tint }]}
          contentContainerStyle={styles.scroll}
          extraScrollHeight={footerScrollClearance}
          keyboardShouldPersistTaps="handled"
        >
          <TransactionFieldGroup>
            <TextField
              label="Name"
              required
              dense
              value={values.name}
              onChangeText={(name) => patch({ name })}
              placeholder="e.g. Rent, Salary"
              autoCapitalize="sentences"
              editable={canEdit}
              containerStyle={{ marginBottom: 0 }}
            />
          </TransactionFieldGroup>

          <View style={styles.typeRow}>
            {TYPE_OPTIONS.map((opt) => {
              const selected = values.type === opt.key;
              const chipFlow =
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
                  disabled={!canEdit}
                  onPress={() => patch({ type: opt.key })}
                  style={[
                    styles.typeChip,
                    selected && {
                      backgroundColor: chipFlow.soft,
                      borderColor: chipFlow.border,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.typeChipLabel,
                      selected && { color: chipFlow.solid },
                    ]}
                  >
                    {opt.label}
                  </Text>
                </AppPressable>
              );
            })}
          </View>

          <TransactionFormHero
            borderColor={flow.border}
            softWash={flow.soft}
            accentSolid={flow.solid}
            amountDisplay={amountFmt.text}
            amountEmpty={amountFmt.empty}
            amountColor={amountFigureColor}
            currencySymbol={currencySymbol}
            dateFieldLabel="Start"
            dateLabel={startDateLabel}
            dateLabelHint={
              values.startDate ? (
                <RelativeDayHint iso={values.startDate} />
              ) : undefined
            }
            timeLabel={timeLabel}
            accountLabel={accountLabel}
            accountEmoji={accountEmoji}
            showTransferTo={isTransfer}
            transferToLabel={transferToLabel}
            transferToEmoji={transferToEmoji}
            editable={canEdit}
            onAmountPress={() => setCalcOpen(true)}
            onDatePress={() => setDateOpenRequestId((n) => n + 1)}
            onTimePress={() => setTimeOpenRequestId((n) => n + 1)}
            onAccountPress={() => setAccountOpenRequestId((n) => n + 1)}
            onTransferToPress={() => setTransferToOpenRequestId((n) => n + 1)}
            onAccountGearPress={
              readOnly
                ? undefined
                : () => openManage(MANAGE_PATH.accounts)
            }
          />

          {/* Hidden sheet hosts for hero cells */}
          <View style={styles.hiddenHost} pointerEvents="none">
            <DateField
              label="Start date"
              required
              hideClosedField
              openRequestId={dateOpenRequestId}
              valueIso={values.startDate}
              dateDisplayFormat={dateDisplayFormat}
              accentColor={flow.solid}
              accentSoft={flow.soft}
              editable={canEdit}
              onChangeIso={(startDate) => patch({ startDate })}
            />
            <TimeField
              label="Time"
              hideClosedField
              openRequestId={timeOpenRequestId}
              valueHm={values.transactionTime}
              timeDisplayFormat={timeDisplayFormat}
              accentColor={flow.solid}
              accentSoft={flow.soft}
              editable={canEdit}
              onChangeHm={(transactionTime) => patch({ transactionTime })}
            />
            <SelectField
              label={isTransfer ? 'From account' : 'Account'}
              hideClosedField
              openRequestId={accountOpenRequestId}
              options={accountOptions}
              value={values.accountId}
              onChange={(accountId) => patch({ accountId })}
              placeholder={isTransfer ? 'From account' : 'Select account'}
              sheetTitle={isTransfer ? 'From account' : 'Choose account'}
              disabled={saving}
                readOnly={readOnly}
              searchThreshold={6}
            />
            {isTransfer ? (
              <SelectField
                label="To account"
                hideClosedField
                openRequestId={transferToOpenRequestId}
                options={transferToOptions}
                value={values.transferToAccountId}
                onChange={(transferToAccountId) =>
                  patch({ transferToAccountId })
                }
                placeholder="To account"
                sheetTitle="To account"
                disabled={saving}
                readOnly={readOnly}
                searchThreshold={6}
              />
            ) : null}
          </View>

          {/* Category · Subcategory (income/expense only; transfer From/To live in hero) */}
          {!isTransfer ? (
            <TransactionFieldGroup>
              <View style={styles.fieldBlock}>
                <FieldLabel
                  label="Category"
                  pairLabel="Subcategory"
                  required
                  onGearPress={
                    readOnly
                      ? undefined
                      : () =>
                          openManage(
                            MANAGE_PATH.categories,
                            masterScopes.category,
                          )
                  }
                  gearAccessibilityLabel="Manage categories"
                />
                <View style={styles.pairChrome}>
                  <SelectField
                    hideLabel
                    embedded
                    dense
                    wrapValue
                    options={categoryOptions}
                    value={values.categoryId}
                    onChange={onCategoryChange}
                    placeholder="Category"
                    sheetTitle="Category"
                    disabled={saving}
                readOnly={readOnly}
                    searchThreshold={6}
                  />
                  <View style={styles.pairDivider} />
                  <SelectField
                    hideLabel
                    embedded
                    dense
                    wrapValue
                    options={subOptions}
                    value={values.subcategoryId}
                    onChange={(subcategoryId) => patch({ subcategoryId })}
                    placeholder="Subcategory"
                    allowNone
                    noneLabel="None"
                    sheetTitle="Subcategory"
                    disabled={subDisabled}
                    readOnly={readOnly}
                    searchThreshold={6}
                    openRequestId={subOpenRequestId}
                  />
                </View>
              </View>
            </TransactionFieldGroup>
          ) : null}

          <TransactionFieldGroup>
            <RemarksField
              label="Remarks"
              value={values.remarks}
              onChangeText={(remarks) => patch({ remarks })}
              accountId={values.accountId}
              categoryId={isTransfer ? null : values.categoryId}
              placeholder="Notes…"
              editable={canEdit}
              containerStyle={{ marginBottom: 0 }}
            />
          </TransactionFieldGroup>

          {!isTransfer ? (
            <TransactionFieldGroup>
              <SelectField
                label="Payment mode"
                dense
                wrapValue
                options={modeOptions}
                value={values.paymentModeId}
                onChange={(paymentModeId) => patch({ paymentModeId })}
                allowNone
                noneLabel="None"
                sheetTitle="Payment mode"
                disabled={saving}
                readOnly={readOnly}
                searchThreshold={6}
                onGearPress={
                  readOnly
                    ? undefined
                    : () =>
                        openManage(
                          MANAGE_PATH.paymentModes,
                          masterScopes.payment_mode,
                        )
                }
                gearAccessibilityLabel="Manage payment modes"
              />
              <SelectField
                label={payeeFieldLabel}
                dense
                wrapValue
                options={payeeOptions}
                value={values.payeeId}
                onChange={(payeeId) => patch({ payeeId })}
                allowNone
                noneLabel="None"
                sheetTitle="Payee"
                disabled={saving}
                readOnly={readOnly}
                searchThreshold={6}
                onGearPress={
                  readOnly
                    ? undefined
                    : () => openManage(MANAGE_PATH.payees, masterScopes.payee)
                }
                gearAccessibilityLabel="Manage payees"
              />
              <SelectField
                label="Cashback %"
                dense
                wrapValue
                options={cashbackSelectOptions}
                value={
                  values.cashbackPercent.trim()
                    ? values.cashbackPercent.trim()
                    : null
                }
                onChange={(next) => patch({ cashbackPercent: next ?? '' })}
                allowNone
                noneLabel="None"
                placeholder="None"
                sheetTitle="Cashback %"
                disabled={saving}
                readOnly={readOnly}
                searchThreshold={6}
                valueAccent={cashbackAccent}
                onGearPress={
                  readOnly
                    ? undefined
                    : () =>
                        openManage(
                          MANAGE_PATH.cashbackRates,
                          masterScopes.cashback_rate,
                        )
                }
                gearAccessibilityLabel="Manage cashback rates"
              />
            </TransactionFieldGroup>
          ) : null}

          <TransactionFieldGroup>
            <SelectField
              label="Repeat"
              required
              dense
              wrapValue
              value={values.pattern}
              options={RECURRING_PATTERN_OPTIONS.map((o) => ({
                value: o.value,
                label: o.label,
              }))}
              onChange={(pattern) =>
                patch({
                  pattern: (pattern ?? 'monthly_once') as RecurringPattern,
                })
              }
              placeholder="Pattern"
              sheetTitle="Repeat"
              disabled={saving}
                readOnly={readOnly}
            />

            {values.pattern === 'weekly_once' ? (
              <SelectField
                label="Weekday"
                required
                dense
                wrapValue
                value={
                  values.weeklyWeekday != null
                    ? String(values.weeklyWeekday)
                    : null
                }
                options={WEEKDAY_OPTIONS}
                onChange={(v) =>
                  patch({ weeklyWeekday: v != null ? Number(v) : null })
                }
                placeholder="Pick day"
                sheetTitle="Weekday"
                disabled={saving}
                readOnly={readOnly}
              />
            ) : null}

            {values.pattern === 'weekly_multi' ? (
              <View>
                <FieldLabel label="Weekdays" />
                <View style={localStyles.chipRow}>
                  {WEEKDAY_OPTIONS.map((d) => {
                    const day = Number(d.value);
                    const on = weekdayMaskHas(values.weeklyDaysMask, day);
                    return (
                      <AppPressable
                        key={d.value}
                        accessibilityRole="button"
                        accessibilityState={{ selected: on }}
                        disabled={!canEdit}
                        onPress={() =>
                          patch({
                            weeklyDaysMask: setWeekdayMaskBit(
                              values.weeklyDaysMask,
                              day,
                              !on,
                            ),
                          })
                        }
                        style={[
                          localStyles.miniChip,
                          on && localStyles.miniChipOn,
                        ]}
                      >
                        <Text
                          style={[
                            localStyles.miniChipLabel,
                            on && localStyles.miniChipLabelOn,
                          ]}
                        >
                          {d.label}
                        </Text>
                      </AppPressable>
                    );
                  })}
                </View>
              </View>
            ) : null}

            {values.pattern === 'monthly_once' ? (
              <>
                <SelectField
                  label="Day of month"
                  required
                  dense
                  wrapValue
                  value={
                    values.monthDay != null ? String(values.monthDay) : null
                  }
                  options={MONTH_DAY_OPTIONS}
                  onChange={(v) =>
                    patch({ monthDay: v != null ? Number(v) : null })
                  }
                  placeholder="Day"
                  sheetTitle="Day of month"
                  disabled={saving}
                readOnly={readOnly}
                />
                <Text style={localStyles.hint}>
                  Day 31 lands on the last day of shorter months.
                </Text>
              </>
            ) : null}

            {values.pattern === 'annually_once' ? (
              <>
                <SelectField
                  label="Month"
                  required
                  dense
                  wrapValue
                  value={
                    values.annualMonth != null
                      ? String(values.annualMonth)
                      : null
                  }
                  options={MONTH_OPTIONS}
                  onChange={(v) =>
                    patch({ annualMonth: v != null ? Number(v) : null })
                  }
                  placeholder="Month"
                  sheetTitle="Month"
                  disabled={saving}
                readOnly={readOnly}
                />
                <SelectField
                  label="Day"
                  required
                  dense
                  wrapValue
                  value={
                    values.annualDay != null ? String(values.annualDay) : null
                  }
                  options={MONTH_DAY_OPTIONS}
                  onChange={(v) =>
                    patch({ annualDay: v != null ? Number(v) : null })
                  }
                  placeholder="Day"
                  sheetTitle="Day"
                  disabled={saving}
                readOnly={readOnly}
                />
              </>
            ) : null}

            <View style={localStyles.toggleRow}>
              <View style={localStyles.toggleCopy}>
                <Text style={localStyles.toggleTitle}>End date</Text>
                <Text style={localStyles.toggleDetail}>
                  Optional — leave off for no end.
                </Text>
              </View>
              <Toggle
                value={hasEndDate}
                disabled={!canEdit}
                onValueChange={(on) => {
                  setHasEndDate(on);
                  if (on && !values.endDate) {
                    patch({ endDate: values.startDate });
                  }
                  if (!on) patch({ endDate: null });
                }}
              />
            </View>

            {hasEndDate ? (
              <DateField
                label="Ends on"
                valueIso={values.endDate ?? values.startDate}
                dateDisplayFormat={dateDisplayFormat}
                accentColor={flow.solid}
                accentSoft={flow.soft}
                editable={canEdit}
                onChangeIso={(endDate) => patch({ endDate })}
              />
            ) : null}

            <View style={localStyles.toggleRow}>
              <View style={localStyles.toggleCopy}>
                <Text style={localStyles.toggleTitle}>Active</Text>
                <Text style={localStyles.toggleDetail}>
                  Pause to stop new posts; history stays.
                </Text>
              </View>
              <Toggle
                value={values.isActive}
                disabled={!canEdit}
                onValueChange={(isActive) => patch({ isActive })}
              />
            </View>
          </TransactionFieldGroup>
        </KeyboardAwareScroll>
      </View>

      {!readOnly ? (
        <FormFooter
          solid
          onCancel={onCancel}
          onDelete={onDelete}
          onSave={() => void handleSave()}
          saveLabel={submitLabel}
          saving={saving}
          deleting={deleting}
          saveDisabled={saving || deleting}
        />
      ) : null}

      <WarningDialog
        visible={displayError != null}
        mode="notice"
        tone="danger"
        title={localError != null ? 'Check your details' : 'Could not complete'}
        message={displayError ?? ''}
        onCancel={dismissError}
      />

      {!readOnly ? (
        <AmountCalculator
          visible={calcOpen}
          seedValue={values.amount}
          amountDisplayFormat={amountDisplayFormat}
          currencySymbol={currencySymbol}
          onConfirm={(amount) => {
            patch({ amount });
            setCalcOpen(false);
          }}
          onDiscard={() => setCalcOpen(false)}
        />
      ) : null}
    </View>
  );
}

/** Recurring-only schedule chips / toggles (not used on transaction form). */
const localStyles = StyleSheet.create({
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: space[8],
    marginTop: space[6],
  },
  miniChip: {
    paddingHorizontal: space[12],
    paddingVertical: space[8],
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.fieldBorder,
    backgroundColor: colors.surface,
  },
  miniChipOn: {
    backgroundColor: colors.accentPurpleSoft,
    borderColor: colors.accentPurple,
  },
  miniChipLabel: {
    fontFamily: fonts.medium,
    fontSize: fontSize.sm,
    color: colors.textSoft,
  },
  miniChipLabelOn: {
    color: colors.accentPurple,
  },
  hint: {
    marginTop: -space[4],
    fontFamily: fonts.regular,
    fontSize: fontSize.xs,
    color: colors.textMuted,
  },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[12],
  },
  toggleCopy: { flex: 1 },
  toggleTitle: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.md,
    color: colors.textPrimary,
  },
  toggleDetail: {
    marginTop: 2,
    fontFamily: fonts.regular,
    fontSize: fontSize.xs,
    color: colors.textMuted,
  },
});
