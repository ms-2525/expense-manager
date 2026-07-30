import { Ionicons } from '@expo/vector-icons';
import { useEffect, useMemo, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-aware-scroll-view';

import {
  parseBillingCycleDayInput,
  parsePaymentGraceDaysInput,
  paymentDueFromGraceLabel,
  statementPeriodFromBillingCycleDay,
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
import { AmountField } from '@/ui/components/AmountField';
import {
  buildAccountInput,
  isCardType,
  type AccountFormValues,
} from '@/ui/components/buildAccountInput';
import { BUTTON_HEIGHT, Button } from '@/ui/components/Button';
import { DateField } from '@/ui/components/DateField';
import { SelectField, type SelectOption } from '@/ui/components/SelectField';
import { TextField } from '@/ui/components/TextField';
import { WarningDialog } from '@/ui/components/WarningDialog';
import { firstGrapheme } from '@/ui/text/firstGrapheme';
import { colors, fonts, fontSize, radii, space } from '@/ui/theme/tokens';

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
  onSubmit: (input: AccountInput) => Promise<void>;
  onCancel?: () => void;
  /**
   * Edit only — when set, shows red Delete in the footer row (masters CRUD).
   * Parent runs PRD §9.4 two-warning flow before calling storage.
   */
  onDelete?: () => void;
  deleting?: boolean;
};

function fromAccount(
  account: Account,
  amountDisplayFormat: AmountDisplayFormat,
): AccountFormValues {
  return {
    name: account.name,
    type: account.type,
    openingBalance: minorToAmountInput(
      account.openingBalanceMinor,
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
    icon: account.icon,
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
    icon: null,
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
}: AccountFormProps) {
  const defaultType = accountTypes[0]?.name ?? null;
  const [values, setValues] = useState<AccountFormValues>(() =>
    initial
      ? fromAccount(initial, amountDisplayFormat)
      : emptyValues(defaultType),
  );
  const [localError, setLocalError] = useState<string | null>(null);

  // When types load after mount (async), set default for new accounts once.
  useEffect(() => {
    if (initial) return;
    if (values.type == null && defaultType) {
      setValues((prev) => ({ ...prev, type: defaultType }));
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
    const period = statementPeriodFromBillingCycleDay(day);
    return period ? `Statement period: ${period}` : null;
  }, [values.billingCycleDay]);

  /** Live helper: grace days after statement → concrete example due date. */
  const paymentGraceLabel = useMemo(() => {
    const cycle = parseBillingCycleDayInput(values.billingCycleDay);
    const grace = parsePaymentGraceDaysInput(values.paymentDueDay);
    if (cycle == null || grace == null) return null;
    return paymentDueFromGraceLabel(cycle, grace);
  }, [values.billingCycleDay, values.paymentDueDay]);

  const previewEmoji = values.icon?.trim() ? values.icon.trim() : '';

  function patch(partial: Partial<AccountFormValues>) {
    setValues((prev) => ({ ...prev, ...partial }));
    setLocalError(null);
  }

  async function handleSubmit() {
    setLocalError(null);
    try {
      const input = buildAccountInput(
        values,
        accountTypes,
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

  // Space above keyboard: sticky footer + a bit of field clearance (not too high).
  const footerReserve = BUTTON_HEIGHT + space[40];
  const fieldClearance = space[36];

  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <KeyboardAwareScrollView
        style={styles.flex}
        contentContainerStyle={styles.scroll}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        enableOnAndroid
        enableAutomaticScroll
        extraHeight={footerReserve + fieldClearance}
        extraScrollHeight={fieldClearance}
        keyboardOpeningTime={250}
        enableResetScrollToCoords={false}
      >
        <TextField
          label="Name"
          value={values.name}
          onChangeText={(name) => patch({ name })}
          placeholder="e.g. HDFC Salary"
          autoCapitalize="words"
          editable={!saving}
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
          hint={balanceHint}
          currencySymbol={currencySymbol}
          value={values.openingBalance}
          amountDisplayFormat={amountDisplayFormat}
          editable={!saving}
          onChangeValue={(openingBalance) => patch({ openingBalance })}
        />

        <DateField
          label="As-of date"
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
            />
            <TextField
              label="Billing cycle day"
              hint="1–31"
              value={values.billingCycleDay}
              onChangeText={(billingCycleDay) => patch({ billingCycleDay })}
              placeholder="e.g. 15"
              keyboardType="number-pad"
              editable={!saving}
            />
            {statementPeriodLabel ? (
              <Text
                style={styles.statementPeriod}
                accessibilityLiveRegion="polite"
              >
                {statementPeriodLabel}
              </Text>
            ) : null}
            <TextField
              label="Payment grace period"
              hint="days after statement, e.g. 18–20"
              value={values.paymentDueDay}
              onChangeText={(paymentDueDay) => patch({ paymentDueDay })}
              placeholder="e.g. 20"
              keyboardType="number-pad"
              editable={!saving}
            />
            {paymentGraceLabel ? (
              <Text
                style={styles.statementPeriod}
                accessibilityLiveRegion="polite"
              >
                {paymentGraceLabel}
              </Text>
            ) : null}
          </>
        ) : null}

        <View style={styles.iconSectionLabel}>
          <Text style={styles.sectionInline}>Icon</Text>
          <Text style={styles.sectionHint}> (Any emoji)</Text>
        </View>
        <View style={styles.emojiField}>
          <View style={styles.emojiWell}>
            {previewEmoji ? (
              <Text style={styles.emojiWellText}>{previewEmoji}</Text>
            ) : (
              <Text style={styles.emojiWellEmpty}>—</Text>
            )}
          </View>
          <TextInput
            value={values.icon ?? ''}
            onChangeText={(raw) => {
              // Safety net for paste; native maxLength blocks extra keys when full.
              const next = firstGrapheme(raw);
              patch({ icon: next.length > 0 ? next : null });
            }}
            placeholder="Type any emoji e.g. 🏦"
            placeholderTextColor={colors.textMuted}
            editable={!saving}
            // Empty: room for one multi-unit emoji. Once set: lock to that
            // character’s length so a second key never registers.
            maxLength={
              values.icon != null && values.icon.length > 0
                ? values.icon.length
                : 8
            }
            autoCapitalize="none"
            autoCorrect={false}
            style={styles.emojiInput}
          />
          {previewEmoji ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Remove icon"
              onPress={() => patch({ icon: null })}
              disabled={saving}
              hitSlop={8}
              style={styles.emojiClear}
            >
              <Ionicons name="close" size={20} color={colors.moneyNegative} />
            </Pressable>
          ) : null}
        </View>
      </KeyboardAwareScrollView>

      <View style={styles.footer}>
        <View style={styles.footerRow}>
          {onCancel ? (
            <Button
              label="Cancel"
              variant="warning"
              onPress={onCancel}
              disabled={saving || deleting}
              style={styles.footerBtn}
            />
          ) : null}
          {onDelete ? (
            <Button
              label="Delete"
              variant="danger"
              onPress={onDelete}
              loading={deleting}
              disabled={saving || deleting}
              style={styles.footerBtn}
            />
          ) : null}
          <Button
            label={submitLabel}
            variant="success"
            onPress={handleSubmit}
            loading={saving}
            disabled={saving || deleting}
            style={styles.footerBtn}
          />
        </View>
      </View>

      <WarningDialog
        visible={displayError != null}
        mode="notice"
        tone="danger"
        title={localError != null ? 'Check your details' : 'Could not complete'}
        message={displayError ?? ''}
        onCancel={dismissError}
      />
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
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
  statementPeriod: {
    marginTop: -space[10],
    marginBottom: space[14],
    fontFamily: fonts.medium,
    fontSize: fontSize.sm,
    color: colors.primaryBright,
  },
  emojiField: {
    flexDirection: 'row',
    alignItems: 'stretch',
    height: space[52],
    borderRadius: radii.md,
    backgroundColor: 'rgba(0, 8, 20, 0.45)',
    borderWidth: 1.5,
    borderColor: colors.strokeStrong,
    marginBottom: space[16],
    overflow: 'hidden',
  },
  emojiWell: {
    width: space[52],
    minWidth: space[52],
    alignSelf: 'stretch',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primarySoft,
    borderRightWidth: 3,
    borderRightColor: colors.primary,
  },
  emojiWellText: {
    // Base xl (18) + ~15% twice ≈ 24 for a clearer preview.
    // Explicit light color so letters/digits aren’t system black on dark UI.
    fontSize: 24,
    textAlign: 'center',
    lineHeight: 28,
    color: colors.textPrimary,
  },
  emojiWellEmpty: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.lg,
    color: colors.textMuted,
    lineHeight: fontSize['2xl'],
  },
  emojiInput: {
    flex: 1,
    minWidth: 0,
    height: '100%',
    paddingHorizontal: space[14],
    fontFamily: fonts.medium,
    fontSize: fontSize.body,
    color: colors.textPrimary,
    textAlignVertical: 'center',
    paddingVertical: 0,
    includeFontPadding: false,
  },
  emojiClear: {
    width: space[44],
    alignSelf: 'stretch',
    alignItems: 'center',
    justifyContent: 'center',
  },
  /**
   * Footer is only a layout shelf — no opaque fill that could mask buttons.
   * Even X gutters: margin on the button row only.
   */
  footer: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.stroke,
    backgroundColor: 'transparent',
    paddingTop: space[8],
    paddingBottom: space[8],
    gap: space[4],
    flexShrink: 0,
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space[16],
    marginHorizontal: space[16],
    height: BUTTON_HEIGHT,
    flexShrink: 0,
  },
  footerBtn: {
    flex: 1,
    minWidth: 0,
    height: BUTTON_HEIGHT,
  },
});
