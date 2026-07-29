import { useEffect, useMemo, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { z } from 'zod';

import {
  assertIsoDate,
  DateFormatError,
  parseBillingCycleDayInput,
  parsePaymentGraceDaysInput,
  paymentDueFromGraceLabel,
  requireBillingCycleDay,
  requirePaymentGraceDays,
  statementPeriodFromBillingCycleDay,
  todayIsoLocal,
  type DateDisplayFormat,
  DEFAULT_DATE_DISPLAY_FORMAT,
} from '@/domain/dates';
import {
  DEFAULT_AMOUNT_DISPLAY_FORMAT,
  minorToAmountInput,
  MoneyFormatError,
  parseAmountToMinor,
  type AmountDisplayFormat,
} from '@/domain/money';
import { accountInputSchema, type Account, type AccountInput } from '@/storage/local';
import type { AccountTypeRow } from '@/storage/local/accountTypes';
import { AmountField } from '@/ui/components/AmountField';
import { Button } from '@/ui/components/Button';
import { DateField } from '@/ui/components/DateField';
import { SUGGESTED_ACCOUNT_EMOJI } from '@/ui/components/EmojiIcon';
import {
  OverflowPillRow,
  type OverflowPillOption,
} from '@/ui/components/OverflowPillRow';
import { TextField } from '@/ui/components/TextField';
import { colors, fonts, fontSize, radii, space } from '@/ui/theme/tokens';

export type AccountFormValues = {
  name: string;
  /** Type name or null for blank. */
  type: string | null;
  openingBalance: string;
  /** Storage ISO YYYY-MM-DD. */
  openingAsOfDate: string;
  creditLimit: string;
  billingCycleDay: string;
  paymentDueDay: string;
  icon: string | null;
};

type AccountFormProps = {
  initial?: Account | null;
  /** Ordered account types from storage (sort_order). */
  accountTypes: AccountTypeRow[];
  submitLabel: string;
  saving: boolean;
  error: string | null;
  currencySymbol?: string;
  dateDisplayFormat?: DateDisplayFormat;
  amountDisplayFormat?: AmountDisplayFormat;
  onSubmit: (input: AccountInput) => Promise<void>;
  onCancel?: () => void;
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

function isCardType(
  typeName: string | null,
  accountTypes: AccountTypeRow[],
): boolean {
  if (!typeName) return false;
  return accountTypes.find((t) => t.name === typeName)?.isCreditCard ?? false;
}

/** Zod form shape — required strings before domain conversion to minor/ISO. */
const accountFormValuesSchema = z.object({
  name: z.string().trim().min(1, 'Name is required.').max(80, 'Name is too long.'),
  type: z
    .string()
    .trim()
    .min(1)
    .max(40)
    .nullable(),
  openingBalance: z.string().trim().min(1, 'Opening balance is required.'),
  openingAsOfDate: z.string().trim().min(1, 'As-of date is required.'),
  creditLimit: z.string(),
  billingCycleDay: z.string(),
  paymentDueDay: z.string(),
  icon: z.string().trim().min(1).max(16).nullable(),
});

function firstZodMessage(error: z.ZodError): string {
  return error.issues[0]?.message ?? 'Could not save. Please try again.';
}

/**
 * Build storage input from form values.
 * One path: Zod form shape → domain parsers → accountInputSchema (storage).
 */
export function buildAccountInput(
  values: AccountFormValues,
  accountTypes: AccountTypeRow[] = [],
  _dateDisplayFormat: DateDisplayFormat = DEFAULT_DATE_DISPLAY_FORMAT,
  amountDisplayFormat: AmountDisplayFormat = DEFAULT_AMOUNT_DISPLAY_FORMAT,
): AccountInput {
  let form: z.infer<typeof accountFormValuesSchema>;
  try {
    form = accountFormValuesSchema.parse(values);
  } catch (e) {
    if (e instanceof z.ZodError) {
      throw new Error(firstZodMessage(e));
    }
    throw e;
  }

  let openingBalanceMinor: number;
  try {
    openingBalanceMinor = parseAmountToMinor(
      form.openingBalance,
      amountDisplayFormat,
    );
  } catch (e) {
    if (e instanceof MoneyFormatError) {
      throw new Error(e.message);
    }
    throw e;
  }

  let openingAsOfDate: string;
  try {
    openingAsOfDate = assertIsoDate(form.openingAsOfDate);
  } catch (e) {
    if (e instanceof DateFormatError) {
      throw new Error(e.message);
    }
    throw e;
  }

  const isCard = isCardType(form.type, accountTypes);

  let creditLimitMinor: number | null = null;
  if (isCard && form.creditLimit.trim()) {
    try {
      creditLimitMinor = parseAmountToMinor(
        form.creditLimit,
        amountDisplayFormat,
      );
    } catch (e) {
      if (e instanceof MoneyFormatError) {
        throw new Error(`Credit limit: ${e.message}`);
      }
      throw e;
    }
    if (creditLimitMinor < 0) {
      throw new Error('Credit limit cannot be negative.');
    }
  }

  // Domain require* helpers — same parsers as live helpers; empty → null.
  const billingCycleDay = isCard
    ? requireBillingCycleDay(form.billingCycleDay)
    : null;
  const paymentDueDay = isCard
    ? requirePaymentGraceDays(form.paymentDueDay)
    : null;

  try {
    return accountInputSchema.parse({
      name: form.name,
      type: form.type,
      openingBalanceMinor,
      openingAsOfDate,
      creditLimitMinor,
      billingCycleDay,
      paymentDueDay,
      icon: form.icon,
    });
  } catch (e) {
    if (e instanceof z.ZodError) {
      throw new Error(firstZodMessage(e));
    }
    throw e;
  }
}

export function AccountForm({
  initial,
  accountTypes,
  submitLabel,
  saving,
  error,
  currencySymbol = '₹',
  dateDisplayFormat = DEFAULT_DATE_DISPLAY_FORMAT,
  amountDisplayFormat = DEFAULT_AMOUNT_DISPLAY_FORMAT,
  onSubmit,
  onCancel,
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

  const typeOptions: OverflowPillOption[] = useMemo(
    () => accountTypes.map((t) => ({ value: t.name, label: t.name })),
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

  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        style={styles.flex}
        contentContainerStyle={styles.scroll}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.section}>Basics</Text>
        <TextField
          label="Name"
          value={values.name}
          onChangeText={(name) => patch({ name })}
          placeholder="e.g. HDFC Salary"
          autoCapitalize="words"
          editable={!saving}
        />

        <Text style={styles.fieldLabel}>Type</Text>
        <OverflowPillRow
          options={typeOptions}
          value={values.type}
          onChange={(type) => patch({ type })}
          allowNone
          noneLabel="None"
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
            {/* Same pattern as Icon: title + short helper in brackets */}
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
          <Text style={styles.sectionHint}> (Any emoji. Tap None for no icon)</Text>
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
              const next = raw.trim();
              patch({ icon: next.length > 0 ? next : null });
            }}
            placeholder="Type any emoji e.g. 🏦"
            placeholderTextColor={colors.textMuted}
            editable={!saving}
            maxLength={16}
            autoCapitalize="none"
            autoCorrect={false}
            style={styles.emojiInput}
          />
        </View>
        <View style={styles.iconRow}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Clear icon"
            onPress={() => patch({ icon: null })}
            style={[
              styles.iconChip,
              values.icon === null && styles.iconChipSelected,
            ]}
            disabled={saving}
          >
            <Text style={styles.iconChipNone}>None</Text>
          </Pressable>
          {SUGGESTED_ACCOUNT_EMOJI.map((emoji) => {
            const selected = values.icon === emoji;
            return (
              <Pressable
                key={emoji}
                accessibilityRole="button"
                accessibilityState={{ selected }}
                onPress={() => patch({ icon: emoji })}
                style={[styles.iconChip, selected && styles.iconChipSelected]}
                disabled={saving}
              >
                <Text style={styles.iconChipEmoji}>{emoji}</Text>
              </Pressable>
            );
          })}
        </View>
      </ScrollView>

      <View style={styles.footer}>
        {displayError ? (
          <Text style={styles.error} accessibilityLiveRegion="polite">
            {displayError}
          </Text>
        ) : null}
        <View style={styles.footerRow}>
          {onCancel ? (
            <Button
              label="Cancel"
              variant="danger"
              onPress={onCancel}
              disabled={saving}
              style={styles.footerBtn}
            />
          ) : null}
          <Button
            label={submitLabel}
            variant="success"
            onPress={handleSubmit}
            loading={saving}
            disabled={saving}
            style={styles.footerBtn}
          />
        </View>
      </View>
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
  section: {
    marginTop: space[8],
    marginBottom: space[12],
    fontFamily: fonts.bold,
    fontSize: fontSize.base,
    color: colors.textSoft,
    letterSpacing: -0.2,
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
  fieldLabel: {
    fontFamily: fonts.bold,
    fontSize: fontSize['2xs'],
    letterSpacing: 0.6,
    textTransform: 'uppercase',
    color: colors.textMuted,
    marginBottom: space[8],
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
    marginBottom: space[12],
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
    fontSize: fontSize.xl,
    textAlign: 'center',
    lineHeight: fontSize['2xl'],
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
  iconRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: space[8],
    marginBottom: space[16],
  },
  iconChip: {
    width: space[44],
    height: space[44],
    borderRadius: radii.md,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: colors.strokeStrong,
  },
  iconChipSelected: {
    borderColor: colors.primary,
    backgroundColor: colors.primarySoft,
  },
  iconChipNone: {
    fontFamily: fonts.semibold,
    fontSize: fontSize['2xs'],
    color: colors.textMuted,
  },
  iconChipEmoji: {
    fontSize: fontSize.xl,
  },
  /**
   * Footer is only a layout shelf — no opaque fill that could mask buttons.
   * Even X gutters: margin on the button row only.
   */
  footer: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.stroke,
    backgroundColor: 'transparent',
    paddingTop: space[6],
    paddingBottom: space[4],
    gap: space[4],
    overflow: 'visible',
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'stretch',
    justifyContent: 'space-between',
    gap: space[16],
    marginHorizontal: space[16],
    overflow: 'visible',
  },
  footerBtn: {
    flex: 1,
    minWidth: 0,
    minHeight: space[36],
  },
  error: {
    fontFamily: fonts.medium,
    fontSize: fontSize.base,
    color: colors.moneyNegative,
    textAlign: 'center',
  },
});
