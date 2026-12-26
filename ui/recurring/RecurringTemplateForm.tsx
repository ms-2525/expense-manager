/**
 * Settings → Intelligence → Recurring template form.
 * Same Option A chrome as TransactionForm (hero + field groups + type wash).
 * Schedule / name / active are template-only; no link, attachments, SMS.
 * Tags are on the rule so catch-up posts inherit them.
 */

import { useNavigation, useRouter } from 'expo-router';
import {
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type MutableRefObject,
} from 'react';
import { Keyboard, StyleSheet, Text, View } from 'react-native';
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
  minorToAmountInput,
  parseAmountToMinor,
  type AmountDisplayFormat,
} from '@/domain/money';
import {
  lastScheduledOccurrence,
  prdWeekdayFromIso,
  type RecurringPattern,
} from '@/domain/recurring';
import {
  transactionPrimaryAccountId,
  type TransactionType,
} from '@/domain/transactions';
import type {
  Account,
  CashbackRate,
  Category,
  Payee,
  PaymentMode,
  RecurringTemplate,
  RecurringTemplateInput,
  Subcategory,
  Tag,
} from '@/storage/local';
import { AmountCalculator } from '@/ui/components/AmountCalculator';
import { AppPressable } from '@/ui/components/AppPressable';
import { buildAccountSelectOptions } from '@/ui/components/buildAccountSelectOptions';
import { payeeLabelForType } from '@/ui/components/buildTransactionInput';
import { DateField } from '@/ui/components/DateField';
import { RelativeDayHint } from '@/ui/components/RelativeDayHint';
import { resolveAccountEmoji } from '@/ui/components/EmojiIcon';
import { FieldLabel } from '@/ui/components/FieldLabel';
import { fieldStyles } from '@/ui/components/fieldStyles';
import {
  FormFooter,
  formFooterScrollClearance,
} from '@/ui/components/formFooterStyles';
import { KeyboardAwareScroll } from '@/ui/components/KeyboardAwareScroll';
import { MultiSelectPillRow } from '@/ui/components/MultiSelectPillRow';
import {
  MANAGE_PATH,
  manageHref,
  manageSubcategoriesHref,
} from '@/ui/components/masterManagePaths';
import { RemarksField } from '@/ui/components/RemarksField';
import { SelectField, type SelectOption } from '@/ui/components/SelectField';
import { TextField } from '@/ui/components/TextField';
import { TimeField } from '@/ui/components/TimeField';
import { Toggle } from '@/ui/components/Toggle';
import { ViewOnlyHintStrip } from '@/ui/components/ViewOnlyHintStrip';
import { TransactionFormCategoryPair } from '@/ui/components/TransactionFormCategoryPair';
import {
  TransactionFieldGroup,
  TransactionFormHero,
  TransactionTypeHeaderWash,
  remarksFieldGroupStyle,
} from '@/ui/components/transactionFormChrome';
import {
  cashbackRateOptionsFromBp,
  liveAccountRewardPointValuePaise,
  liveCashbackDisplay,
  liveCashbackWellLabel,
  mergeCashbackSelectOptions,
} from '@/ui/components/transactionFormDerived';
import { transactionFormLayoutStyles as styles } from '@/ui/components/transactionFormLayoutStyles';
import { UnsavedChangesDialog } from '@/ui/components/UnsavedChangesDialog';
import { noticeDialogTone } from '@/ui/components/noticeDialogTone';
import { WarningDialog } from '@/ui/components/WarningDialog';
import { formFooterCancelLeave } from '@/ui/navigation/formFooterCancelLeave';
import { leaveAfterMutation } from '@/ui/navigation/leaveAfterMutation';
import {
  useUnsavedLeaveGuard,
  type UnsavedLeaveGuardApi,
} from '@/ui/navigation/useUnsavedLeaveGuard';
import { resolveMasterEmoji } from '@/ui/emoji/masterEmoji';
import { afterOverlayExit } from '@/ui/motion';
import {
  cashbackValueAccent,
  transactionPrimaryAmountColorRole,
} from '@/ui/presentation';
import {
  buildRecurringTemplateInput,
  type RecurringTemplateFormValues,
} from '@/ui/recurring/buildRecurringTemplateInput';
import { isRecurringTemplateFormDirty } from '@/ui/recurring/recurringTemplateFormDirty';
import { WeekdayMaskPills } from '@/ui/recurring/WeekdayMaskPills';
import {
  MONTH_DAY_OPTIONS,
  MONTH_OPTIONS,
  RECURRING_PATTERN_OPTIONS,
  WEEKDAY_OPTIONS,
} from '@/ui/recurring/patternLabels';
import { colors, fonts, fontSize, layout, moneyFlow, space } from '@/ui/theme/tokens';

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
  tags?: Tag[];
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
  /**
   * Persist only — do not navigate. Form leaves after resolve via onCancel/goBack.
   */
  onSubmit?: (input: RecurringTemplateInput) => Promise<void>;
  onCancel?: () => void;
  onDelete?: () => void;
  deleting?: boolean;
  /** Parent delete-success path: call allowLeaveOnce before navigating away. */
  leaveGuardRef?: MutableRefObject<UnsavedLeaveGuardApi | null>;
};

function primaryAccountId(t: RecurringTemplate): string | null {
  return transactionPrimaryAccountId(t);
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
  const bp = t.cashbackPercentBp;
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
    cashbackPercent: bp == null ? '' : formatBpAsPercent(bp),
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
    tagIds: [...t.tagIds],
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
    tagIds: [],
  };
}

function masterOptionLabel(icon: string | null | undefined, name: string): string {
  const emoji = resolveMasterEmoji(icon);
  return emoji ? `${emoji} ${name}` : name;
}

function ignoreIsoChange(_iso: string) {}

export function RecurringTemplateForm({
  initial,
  accounts,
  accountTypes = [],
  groupAccountsByType = false,
  categories,
  subcategories,
  paymentModes,
  payees,
  tags = [],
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
  leaveGuardRef,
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
  const baselineRef = useRef({ values, hasEndDate });
  const isDirty = isRecurringTemplateFormDirty(
    { values, hasEndDate },
    baselineRef.current,
  );
  const leave = useUnsavedLeaveGuard({
    isDirty,
    enabled: !readOnly,
    leaveGuardRef,
  });
  const [calcOpen, setCalcOpen] = useState(false);
  const [dateOpenRequestId, setDateOpenRequestId] = useState(0);
  const [timeOpenRequestId, setTimeOpenRequestId] = useState(0);
  const [accountOpenRequestId, setAccountOpenRequestId] = useState(0);
  const [transferToOpenRequestId, setTransferToOpenRequestId] = useState(0);
  const [subOpenRequestId, setSubOpenRequestId] = useState(0);
  const cancelSubOpenRef = useRef<(() => void) | null>(null);
  const [localError, setLocalError] = useState<string | null>(null);
  const lastScheduledDate = useMemo(() => {
    if (!hasEndDate || values.endDate == null || values.endDate === '') {
      return null;
    }
    return lastScheduledOccurrence({
      startDate: values.startDate,
      endDate: values.endDate,
      config: {
        pattern: values.pattern,
        weeklyWeekday: values.weeklyWeekday,
        weeklyDaysMask: values.weeklyDaysMask,
        monthDay: values.monthDay,
        annualMonth: values.annualMonth,
        annualDay: values.annualDay,
      },
    });
  }, [
    hasEndDate,
    values.endDate,
    values.startDate,
    values.pattern,
    values.weeklyWeekday,
    values.weeklyDaysMask,
    values.monthDay,
    values.annualMonth,
    values.annualDay,
  ]);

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

  const tagOptions = useMemo(
    () => scopedTags.map((t) => ({ value: t.id, label: t.name })),
    [scopedTags],
  );

  const cashbackRateOptions = useMemo(
    () => cashbackRateOptionsFromBp(scopedCashback),
    [scopedCashback],
  );

  /**
   * Templates store no point value — the well always follows the selected
   * account's live value (posts read the card live too).
   */
  const wellRewardPointValuePaise = useMemo(
    () => liveAccountRewardPointValuePaise(accounts, values.accountId),
    [accounts, values.accountId],
  );

  const liveCashback = useMemo(
    () =>
      liveCashbackDisplay(
        values.amount,
        values.cashbackPercent,
        values.type,
        amountDisplayFormat,
        currencySymbol,
        wellRewardPointValuePaise,
      ),
    [
      values.amount,
      values.cashbackPercent,
      values.type,
      amountDisplayFormat,
      currencySymbol,
      wellRewardPointValuePaise,
    ],
  );

  const cashbackSelectOptions = useMemo(
    () => mergeCashbackSelectOptions(cashbackRateOptions, values.cashbackPercent),
    [cashbackRateOptions, values.cashbackPercent],
  );

  const cashbackClosedValueLabel = useMemo(
    () =>
      liveCashbackWellLabel(
        values.cashbackPercent,
        wellRewardPointValuePaise,
      ),
    [values.cashbackPercent, wellRewardPointValuePaise],
  );

  const cashbackAccent = cashbackValueAccent(liveCashback);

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
    Keyboard.dismiss();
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
      leave.allowLeaveOnce();
      leaveAfterMutation(() => {
        if (onCancel) onCancel();
        else navigation.goBack();
      });
    } catch (e) {
      setLocalError(e instanceof Error ? e.message : 'Could not save.');
    }
  }

  function handleCancel() {
    formFooterCancelLeave({
      requestLeave: leave.requestLeave,
      onCancel,
      goBack: () => navigation.goBack(),
    });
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

  const tagsField = (
    <MultiSelectPillRow
      label="Tags"
      presentation="chips"
      dense
      options={tagOptions}
      values={values.tagIds}
      onChange={(tagIds) => patch({ tagIds })}
      disabled={!canEdit}
      sheetTitle="Tags"
      chooseLabel="Choose tags"
      accentColor={flow.solid}
      accentSoft={flow.soft}
      onGearPress={
        readOnly
          ? undefined
          : () => openManage(MANAGE_PATH.tags, masterScopes.tag)
      }
      gearAccessibilityLabel="Manage tags"
    />
  );

  const startDateLabel = values.startDate
    ? formatIsoForDisplay(values.startDate, dateDisplayFormat)
    : '';
  const timeLabel = formatHmForDisplay(
    values.transactionTime,
    timeDisplayFormat,
  );

  return (
    <View style={styles.root}>
      {readOnly ? <ViewOnlyHintStrip /> : null}
      <View style={styles.scrollHost} collapsable={false}>
        <KeyboardAwareScroll
          style={[styles.flex, { backgroundColor: tint }]}
          contentContainerStyle={
            readOnly
              ? [styles.scroll, { paddingBottom: layout.screenBottomPadding }]
              : styles.scroll
          }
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
              onGearPress={
                readOnly
                  ? undefined
                  : () => openManage(MANAGE_PATH.accounts)
              }
              gearAccessibilityLabel="Manage accounts"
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
            <TransactionFormCategoryPair
              categoryOptions={categoryOptions}
              subOptions={subOptions}
              categoryId={values.categoryId}
              subcategoryId={values.subcategoryId}
              saving={saving}
              subDisabled={subDisabled}
              readOnly={readOnly}
              subOpenRequestId={subOpenRequestId}
              onCategoryChange={onCategoryChange}
              onSubcategoryChange={(subcategoryId) =>
                patch({ subcategoryId })
              }
              onManageCategories={
                readOnly
                  ? undefined
                  : () =>
                      openManage(
                        MANAGE_PATH.categories,
                        masterScopes.category,
                      )
              }
              onManageSubcategories={
                readOnly
                  ? undefined
                  : () =>
                      router.push(
                        manageSubcategoriesHref({
                          scope: masterScopes.category,
                          accountId: masterOwnerAccountId,
                          categoryId: values.categoryId,
                        }),
                      )
              }
            />
          ) : null}

          <TransactionFieldGroup style={remarksFieldGroupStyle}>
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

          {isTransfer ? (
            <TransactionFieldGroup>{tagsField}</TransactionFieldGroup>
          ) : null}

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
              {tagsField}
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
                closedValueLabel={cashbackClosedValueLabel ?? undefined}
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
                <WeekdayMaskPills
                  mask={values.weeklyDaysMask}
                  onChange={(weeklyDaysMask) => patch({ weeklyDaysMask })}
                  disabled={!canEdit}
                />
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
              <>
                <DateField
                  label="Ends on"
                  valueIso={values.endDate ?? values.startDate}
                  dateDisplayFormat={dateDisplayFormat}
                  accentColor={flow.solid}
                  accentSoft={flow.soft}
                  editable={canEdit}
                  onChangeIso={(endDate) => patch({ endDate })}
                />
                {lastScheduledDate ? (
                  <DateField
                    label="Last transaction"
                    valueIso={lastScheduledDate}
                    dateDisplayFormat={dateDisplayFormat}
                    accentColor={flow.solid}
                    accentSoft={flow.soft}
                    editable={false}
                    onChangeIso={ignoreIsoChange}
                  />
                ) : (
                  <View style={fieldStyles.wrap}>
                    <FieldLabel label="Last transaction" />
                    <Text style={localStyles.toggleDetail}>
                      No scheduled date on or before the end date.
                    </Text>
                  </View>
                )}
              </>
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
          onCancel={handleCancel}
          onDelete={onDelete}
          onSave={handleSave}
          saveLabel={submitLabel}
          saving={saving}
          deleting={deleting}
          saveDisabled={saving || deleting}
        />
      ) : null}

      <WarningDialog
        visible={displayError != null}
        mode="notice"
        tone={noticeDialogTone(localError != null ? 'notice' : 'error')}
        title={localError != null ? 'Check your details' : 'Could not complete'}
        message={displayError ?? ''}
        onCancel={dismissError}
      />

      <UnsavedChangesDialog
        visible={leave.dialogVisible}
        onKeepEditing={leave.keepEditing}
        onDiscard={leave.discardAndLeave}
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
