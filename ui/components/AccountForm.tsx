import { useNavigation } from 'expo-router';
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type MutableRefObject,
} from 'react';
import { Keyboard, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  BILLING_CYCLE_DAY_HINT,
  parseBillingCycleDayInput,
  parsePaymentGraceDaysInput,
  PAYMENT_GRACE_PERIOD_HINT,
  paymentDueFromGraceLabel,
  statementPeriodLiveLabel,
  todayIsoLocal,
  type DateDisplayFormat,
  DEFAULT_DATE_DISPLAY_FORMAT,
} from '@/domain/dates';
import {
  DEFAULT_AMOUNT_DISPLAY_FORMAT,
  minorToAmountInput,
  type AmountDisplayFormat,
} from '@/domain/money';
import type { Account, AccountInput } from '@/storage/local';
import type { AccountTypeRow } from '@/storage/local/accountTypes';
import { recordMasterEmojiUsed } from '@/storage/prefs/masterEmojiPicker';
import { AmountCalculator } from '@/ui/components/AmountCalculator';
import { AmountField } from '@/ui/components/AmountField';
import {
  buildAccountInput,
  isCardType,
  type AccountFormValues,
} from '@/ui/components/buildAccountInput';
import { CycleLiveHint } from '@/ui/components/CycleLiveHint';
import { DateField } from '@/ui/components/DateField';
import { resolveAccountNamePreviewEmoji } from '@/ui/components/EmojiIcon';
import { EmojiIconField } from '@/ui/components/EmojiIconField';
import {
  FormFooter,
  formFooterScrollClearance,
} from '@/ui/components/formFooterStyles';
import { KeyboardAwareScroll } from '@/ui/components/KeyboardAwareScroll';
import { SelectField, type SelectOption } from '@/ui/components/SelectField';
import { TextField } from '@/ui/components/TextField';
import { Toggle } from '@/ui/components/Toggle';
import { noticeDialogTone } from '@/ui/components/noticeDialogTone';
import { UnsavedChangesDialog } from '@/ui/components/UnsavedChangesDialog';
import { WarningDialog } from '@/ui/components/WarningDialog';
import {
  ARCHIVE_ACCOUNT_CONFIRM,
  UNARCHIVE_ACCOUNT_CONFIRM,
} from '@/ui/accounts/archiveCopy';
import { formFooterCancelLeave } from '@/ui/navigation/formFooterCancelLeave';
import { leaveAfterMutation } from '@/ui/navigation/leaveAfterMutation';
import { snapshotsEqual } from '@/ui/navigation/snapshotsEqual';
import {
  useUnsavedLeaveGuard,
  type UnsavedLeaveGuardApi,
} from '@/ui/navigation/useUnsavedLeaveGuard';
import { colors, fonts, fontSize, space } from '@/ui/theme/tokens';

/** Calculator hosted outside KeyboardAwareScroll (also portals to app root). */
type AccountCalcField = 'openingBalance' | 'creditLimit' | 'minimumBalance';

export type { AccountFormValues } from '@/ui/components/buildAccountInput';
export { buildAccountInput } from '@/ui/components/buildAccountInput';

type AccountFormProps = {
  initial?: Account | null;
  /** Ordered account types from storage (sort_order). */
  accountTypes: AccountTypeRow[];
  submitLabel: string;
  saving: boolean;
  error: string | null;
  /** Clear parent-owned save/delete error when the notice is dismissed. */
  onClearError?: () => void;
  currencySymbol?: string;
  dateDisplayFormat?: DateDisplayFormat;
  amountDisplayFormat?: AmountDisplayFormat;
  /**
   * Persist only — do not navigate. Form leaves after resolve via onCancel/goBack.
   */
  onSubmit: (input: AccountInput) => Promise<void>;
  onCancel?: () => void;
  /**
   * Edit only — when set, shows red Delete in the footer row (masters CRUD).
   * Parent runs PRD §9.4 two-warning flow before calling storage.
   */
  onDelete?: () => void;
  deleting?: boolean;
  /** Parent delete-success path: call allowLeaveOnce before router.back(). */
  leaveGuardRef?: MutableRefObject<UnsavedLeaveGuardApi | null>;
};

function fromAccount(
  account: Account,
  amountDisplayFormat: AmountDisplayFormat,
): AccountFormValues {
  // Card field is “Outstanding” (positive debt); storage is cash-flow (debt −).
  const openingForField = account.isCreditCard
    ? -account.openingBalanceMinor
    : account.openingBalanceMinor;
  return {
    name: account.name,
    type: account.type,
    openingBalance: minorToAmountInput(
      openingForField,
      amountDisplayFormat,
    ),
    openingAsOfDate: account.openingAsOfDate,
    creditLimit:
      account.creditLimitMinor != null
        ? minorToAmountInput(account.creditLimitMinor, amountDisplayFormat)
        : '',
    billingCycleDay:
      account.billingCycleDay != null ? String(account.billingCycleDay) : '',
    paymentDueDay:
      account.paymentDueDay != null ? String(account.paymentDueDay) : '',
    minimumBalance:
      account.minimumBalanceMinor != null
        ? minorToAmountInput(account.minimumBalanceMinor, amountDisplayFormat)
        : '',
    icon: account.icon,
    isArchived: account.isArchived,
  };
}

function emptyValues(defaultType: string | null): AccountFormValues {
  return {
    name: '',
    type: defaultType,
    openingBalance: '',
    openingAsOfDate: todayIsoLocal(),
    creditLimit: '',
    billingCycleDay: '',
    paymentDueDay: '',
    minimumBalance: '',
    icon: null,
    isArchived: false,
  };
}

export function AccountForm({
  initial,
  accountTypes,
  submitLabel,
  saving,
  error,
  onClearError,
  currencySymbol = '₹',
  dateDisplayFormat = DEFAULT_DATE_DISPLAY_FORMAT,
  amountDisplayFormat = DEFAULT_AMOUNT_DISPLAY_FORMAT,
  onSubmit,
  onCancel,
  onDelete,
  deleting = false,
  leaveGuardRef,
}: AccountFormProps) {
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();
  const footerScrollClearance = formFooterScrollClearance(insets.bottom);
  const defaultType = accountTypes[0]?.name ?? null;
  const [values, setValues] = useState<AccountFormValues>(() =>
    initial
      ? fromAccount(initial, amountDisplayFormat)
      : emptyValues(defaultType),
  );
  const baselineRef = useRef(values);
  const [localError, setLocalError] = useState<string | null>(null);
  const [calcField, setCalcField] = useState<AccountCalcField | null>(null);
  const [archiveConfirm, setArchiveConfirm] = useState<
    'archive' | 'unarchive' | null
  >(null);

  const isDirty = !snapshotsEqual(values, baselineRef.current);
  const leave = useUnsavedLeaveGuard({
    isDirty,
    enabled: true,
    leaveGuardRef,
  });

  // When types load after mount (async), set default for new accounts once.
  useEffect(() => {
    if (initial) return;
    if (values.type == null && defaultType) {
      setValues((prev) => {
        const next = { ...prev, type: defaultType };
        baselineRef.current = next;
        return next;
      });
    }
  }, [defaultType, initial, values.type]);

  const isCard = isCardType(values.type, accountTypes);
  const balanceHint = useMemo(
    () =>
      isCard
        ? 'Amount currently outstanding'
        : 'Starting balance as of the date below',
    [isCard],
  );

  const typeOptions: SelectOption[] = useMemo(
    () =>
      accountTypes.map((t) => ({
        value: t.name,
        label: t.name,
        isCreditCard: t.isCreditCard,
      })),
    [accountTypes],
  );

  /** Live helper under billing cycle day, e.g. day 15 → 16 prev … 15 current. */
  const statementPeriodLabel = useMemo(() => {
    const day = parseBillingCycleDayInput(values.billingCycleDay);
    if (day == null) return null;
    return statementPeriodLiveLabel(day, dateDisplayFormat);
  }, [values.billingCycleDay, dateDisplayFormat]);

  /** Live helper: grace days after statement → concrete example due date. */
  const paymentGraceLabel = useMemo(() => {
    const cycle = parseBillingCycleDayInput(values.billingCycleDay);
    const grace = parsePaymentGraceDaysInput(values.paymentDueDay);
    if (cycle == null || grace == null) return null;
    return paymentDueFromGraceLabel(cycle, grace, dateDisplayFormat);
  }, [values.billingCycleDay, values.paymentDueDay, dateDisplayFormat]);

  function patch(partial: Partial<AccountFormValues>) {
    setValues((prev) => ({ ...prev, ...partial }));
    setLocalError(null);
  }

  async function persist(input: ReturnType<typeof buildAccountInput>) {
    try {
      await onSubmit(input);
      // Real save only — picker MRU, not on every grid tap.
      void recordMasterEmojiUsed(input.icon);
      leave.allowLeaveOnce();
      leaveAfterMutation(() => {
        if (onCancel) onCancel();
        else navigation.goBack();
      });
    } catch (e) {
      const message =
        e instanceof Error ? e.message : 'Could not save. Please try again.';
      setLocalError(message);
    }
  }

  async function handleSubmit() {
    // Dismiss before write/navigation so KASV is not mid-layout when the
    // screen unmounts (Fabric Android reparent crash).
    Keyboard.dismiss();
    setLocalError(null);
    try {
      const input = buildAccountInput(
        values,
        accountTypes,
        dateDisplayFormat,
        amountDisplayFormat,
      );
      if (initial && values.isArchived !== initial.isArchived) {
        setArchiveConfirm(values.isArchived ? 'archive' : 'unarchive');
        return;
      }
      await persist(input);
    } catch (e) {
      const message =
        e instanceof Error ? e.message : 'Could not save. Please try again.';
      setLocalError(message);
    }
  }

  async function confirmArchiveChange() {
    setArchiveConfirm(null);
    Keyboard.dismiss();
    setLocalError(null);
    try {
      const input = buildAccountInput(
        values,
        accountTypes,
        dateDisplayFormat,
        amountDisplayFormat,
      );
      await persist(input);
    } catch (e) {
      const message =
        e instanceof Error ? e.message : 'Could not save. Please try again.';
      setLocalError(message);
    }
  }

  function handleCancel() {
    formFooterCancelLeave({
      requestLeave: leave.requestLeave,
      onCancel,
      goBack: () => navigation.goBack(),
    });
  }

  const displayError = localError ?? error;

  function dismissError() {
    setLocalError(null);
    onClearError?.();
  }

  return (
    <View style={styles.flex}>
      {/*
        Scroll in a clipped flex child so KASV cannot extend under / over the
        sticky FormFooter and steal Cancel · Delete · Save hits on Android.
      */}
      <View style={styles.scrollHost} collapsable={false}>
      <KeyboardAwareScroll
        style={styles.flex}
        contentContainerStyle={styles.scroll}
        // Sticky FormFooter sits outside the scroll; clear dock + pads + safe area.
        extraScrollHeight={footerScrollClearance}
        keyboardShouldPersistTaps="handled"
      >
        <TextField
          label="Name"
          required
          value={values.name}
          onChangeText={(name) => patch({ name })}
          placeholder="e.g. HDFC Salary"
          autoCapitalize="words"
          editable={!saving}
          listRowPreview
          leadingEmoji={resolveAccountNamePreviewEmoji(values.icon)}
        />

        <SelectField
          label="Type"
          options={typeOptions}
          value={values.type}
          onChange={(type) => patch({ type })}
          placeholder="Select account type"
          allowNone
          noneLabel="None"
          sheetTitle="Choose type"
          disabled={saving}
        />

        {/* No extra “Opening” section title — field labels already say Opening balance / As-of date. */}
        <AmountField
          label={isCard ? 'Outstanding amount' : 'Opening balance'}
          required
          hint={balanceHint}
          currencySymbol={currencySymbol}
          value={values.openingBalance}
          amountDisplayFormat={amountDisplayFormat}
          editable={!saving}
          onChangeValue={(openingBalance) => patch({ openingBalance })}
          onRequestCalculator={() => setCalcField('openingBalance')}
        />

        <DateField
          label="As-of date"
          required
          hint="Tap calendar or type the date"
          valueIso={values.openingAsOfDate}
          dateDisplayFormat={dateDisplayFormat}
          editable={!saving}
          onChangeIso={(openingAsOfDate) => patch({ openingAsOfDate })}
        />

        {isCard ? (
          <>
            <View style={styles.iconSectionLabel}>
              <Text style={styles.sectionInline}>Card details</Text>
              <Text style={styles.sectionHint}> (optional)</Text>
            </View>
            <AmountField
              label="Credit limit"
              currencySymbol={currencySymbol}
              value={values.creditLimit}
              amountDisplayFormat={amountDisplayFormat}
              editable={!saving}
              onChangeValue={(creditLimit) => patch({ creditLimit })}
              onRequestCalculator={() => setCalcField('creditLimit')}
            />
            <TextField
              label="Billing cycle day"
              hint={BILLING_CYCLE_DAY_HINT}
              value={values.billingCycleDay}
              onChangeText={(billingCycleDay) => patch({ billingCycleDay })}
              placeholder="e.g. 15"
              keyboardType="number-pad"
              editable={!saving}
            />
            <CycleLiveHint>{statementPeriodLabel}</CycleLiveHint>
            <TextField
              label="Payment grace period"
              hint={PAYMENT_GRACE_PERIOD_HINT}
              value={values.paymentDueDay}
              onChangeText={(paymentDueDay) => patch({ paymentDueDay })}
              placeholder="e.g. 20"
              keyboardType="number-pad"
              editable={!saving}
            />
            <CycleLiveHint>{paymentGraceLabel}</CycleLiveHint>
          </>
        ) : (
          <AmountField
            label="Minimum balance"
            hint="Floor to protect — Remaining shows balance above this"
            currencySymbol={currencySymbol}
            value={values.minimumBalance}
            amountDisplayFormat={amountDisplayFormat}
            editable={!saving}
            onChangeValue={(minimumBalance) => patch({ minimumBalance })}
            onRequestCalculator={() => setCalcField('minimumBalance')}
          />
        )}

        <EmojiIconField
          value={values.icon ?? ''}
          onChange={(emoji) => patch({ icon: emoji || null })}
          editable={!saving}
        />

        {initial ? (
          <View style={styles.toggleRow}>
            <View style={styles.toggleCopy}>
              <Text style={styles.toggleTitle}>Archived</Text>
              <Text style={styles.toggleDetail}>
                Hide from pickers and Home. History stays.
              </Text>
            </View>
            <Toggle
              value={values.isArchived}
              disabled={saving}
              onValueChange={(isArchived) => patch({ isArchived })}
            />
          </View>
        ) : null}
      </KeyboardAwareScroll>
      </View>

      <FormFooter
        onCancel={handleCancel}
        onDelete={onDelete}
        onSave={handleSubmit}
        saveLabel={submitLabel}
        saving={saving}
        deleting={deleting}
      />

      <WarningDialog
        visible={displayError != null}
        mode="notice"
        tone={noticeDialogTone(localError != null ? 'notice' : 'error')}
        title={localError != null ? 'Check your details' : 'Could not complete'}
        message={displayError ?? ''}
        onCancel={dismissError}
      />

      <WarningDialog
        visible={archiveConfirm != null}
        tone="warning"
        title={
          archiveConfirm === 'unarchive'
            ? UNARCHIVE_ACCOUNT_CONFIRM.title
            : ARCHIVE_ACCOUNT_CONFIRM.title
        }
        message={
          archiveConfirm === 'unarchive'
            ? UNARCHIVE_ACCOUNT_CONFIRM.message
            : ARCHIVE_ACCOUNT_CONFIRM.message
        }
        confirmLabel={
          archiveConfirm === 'unarchive'
            ? UNARCHIVE_ACCOUNT_CONFIRM.confirmLabel
            : ARCHIVE_ACCOUNT_CONFIRM.confirmLabel
        }
        onCancel={() => setArchiveConfirm(null)}
        onConfirm={confirmArchiveChange}
      />

      <UnsavedChangesDialog
        visible={leave.dialogVisible}
        onKeepEditing={leave.keepEditing}
        onDiscard={leave.discardAndLeave}
      />

      {/* Outside KeyboardAwareScroll; Modal portals via OverlayHost. */}
      <AmountCalculator
        visible={calcField != null}
        seedValue={
          calcField === 'creditLimit'
            ? values.creditLimit
            : calcField === 'minimumBalance'
              ? values.minimumBalance
              : values.openingBalance
        }
        amountDisplayFormat={amountDisplayFormat}
        currencySymbol={currencySymbol}
        onConfirm={(next) => {
          if (calcField === 'openingBalance') {
            patch({ openingBalance: next });
          } else if (calcField === 'creditLimit') {
            patch({ creditLimit: next });
          } else if (calcField === 'minimumBalance') {
            patch({ minimumBalance: next });
          }
          setCalcField(null);
        }}
        onDiscard={() => setCalcField(null)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  /** Clips KASV so it cannot paint/hit-test over the sticky footer. */
  scrollHost: {
    flex: 1,
    minHeight: 0,
    overflow: 'hidden',
  },
  scroll: {
    paddingTop: space[8],
    paddingBottom: space[24],
  },
  iconSectionLabel: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'baseline',
    marginTop: space[8],
    marginBottom: space[12],
  },
  sectionInline: {
    fontFamily: fonts.bold,
    fontSize: fontSize.base,
    color: colors.textSoft,
    letterSpacing: -0.2,
  },
  sectionHint: {
    fontFamily: fonts.regular,
    fontSize: fontSize.sm,
    color: colors.textSecondary,
    flexShrink: 1,
  },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[12],
    marginTop: space[8],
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
