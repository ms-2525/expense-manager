/**
 * Settings → Intelligence → Recurring template form.
 * Reuses transaction field chrome (Amount, Date, Select, calculator).
 */

import { useEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppPressable } from '@/ui/components/AppPressable';

import {
  todayIsoLocal,
  type DateDisplayFormat,
  DEFAULT_DATE_DISPLAY_FORMAT,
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
  minorToAmountInput,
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
import { afterOverlayExit } from '@/ui/motion';
import { AmountCalculator } from '@/ui/components/AmountCalculator';
import { AmountField } from '@/ui/components/AmountField';
import { DateField } from '@/ui/components/DateField';
import { FieldLabel } from '@/ui/components/FieldLabel';
import {
  FormFooter,
  formFooterScrollClearance,
} from '@/ui/components/formFooterStyles';
import { KeyboardAwareScroll } from '@/ui/components/KeyboardAwareScroll';
import { SelectField, type SelectOption } from '@/ui/components/SelectField';
import { TextField } from '@/ui/components/TextField';
import { RemarksField } from '@/ui/components/RemarksField';
import { Toggle } from '@/ui/components/Toggle';
import { resolveAccountEmoji } from '@/ui/components/EmojiIcon';
import { resolveMasterEmoji } from '@/ui/emoji/masterEmoji';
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
import {
  colors,
  fonts,
  fontSize,
  moneyFlow,
  radii,
  space,
} from '@/ui/theme/tokens';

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
  categories: Category[];
  subcategories: Subcategory[];
  paymentModes: PaymentMode[];
  payees: Payee[];
  cashbackRates?: CashbackRate[];
  masterScopes?: MasterScopeMap;
  submitLabel?: string;
  saving: boolean;
  error: string | null;
  onClearError?: () => void;
  currencySymbol?: string;
  dateDisplayFormat?: DateDisplayFormat;
  amountDisplayFormat?: AmountDisplayFormat;
  onSubmit: (input: RecurringTemplateInput) => Promise<void>;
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
    endDate: null,
    isActive: true,
  };
}

function masterOptionLabel(icon: string | null | undefined, name: string): string {
  const emoji = resolveMasterEmoji(icon);
  return emoji ? `${emoji} ${name}` : name;
}

function accountOptionLabel(account: Account): string {
  return `${resolveAccountEmoji(account.icon, account.type)} ${account.name}`;
}

export function RecurringTemplateForm({
  initial,
  accounts,
  categories,
  subcategories,
  paymentModes,
  payees,
  cashbackRates = [],
  masterScopes = DEFAULT_SCOPES,
  submitLabel = 'Save',
  saving,
  error,
  onClearError,
  currencySymbol = '₹',
  dateDisplayFormat = DEFAULT_DATE_DISPLAY_FORMAT,
  amountDisplayFormat = DEFAULT_AMOUNT_DISPLAY_FORMAT,
  onSubmit,
  onCancel,
  onDelete,
  deleting,
}: Props) {
  const insets = useSafeAreaInsets();
  const [values, setValues] = useState<RecurringTemplateFormValues>(() =>
    initial ? fromTemplate(initial, amountDisplayFormat) : emptyValues(),
  );
  const [hasEndDate, setHasEndDate] = useState(
    () => initial?.endDate != null,
  );
  const [calcOpen, setCalcOpen] = useState(false);
  const [subOpenRequestId, setSubOpenRequestId] = useState(0);
  const cancelSubOpenRef = useRef<(() => void) | null>(null);
  useEffect(
    () => () => {
      cancelSubOpenRef.current?.();
      cancelSubOpenRef.current = null;
    },
    [],
  );
  const [localError, setLocalError] = useState<string | null>(null);

  const displayError = error ?? localError;
  const flow =
    values.type === 'income'
      ? moneyFlow.income
      : values.type === 'expense'
        ? moneyFlow.expense
        : moneyFlow.transfer;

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

  const accountOptions: SelectOption[] = accounts.map((a) => ({
    value: a.id,
    label: accountOptionLabel(a),
  }));

  const kindForCategories =
    values.type === 'transfer' ? null : values.type;

  const categoryOptions: SelectOption[] = kindForCategories
    ? scopedCategories
        .filter((c) => c.kind === kindForCategories)
        .map((c) => ({
          value: c.id,
          label: masterOptionLabel(c.icon, c.name),
        }))
    : [];

  const subOptions: SelectOption[] = values.categoryId
    ? scopedSubs
        .filter((s) => s.categoryId === values.categoryId)
        .map((s) => ({
          value: s.id,
          label: masterOptionLabel(s.icon, s.name),
        }))
    : [];

  const modeOptions: SelectOption[] = scopedModes.map((m) => ({
    value: m.id,
    label: masterOptionLabel(m.icon, m.name),
  }));

  const payeeOptions: SelectOption[] = scopedPayees.map((p) => ({
    value: p.id,
    label: masterOptionLabel(p.icon, p.name),
  }));

  function patch(partial: Partial<RecurringTemplateFormValues>) {
    onClearError?.();
    setLocalError(null);
    setValues((prev) => ({ ...prev, ...partial }));
  }

  /** After category pick: open subcategory sheet when that parent has children. */
  function onCategoryChange(categoryId: string | null) {
    patch({ categoryId, subcategoryId: null });
    cancelSubOpenRef.current?.();
    cancelSubOpenRef.current = null;
    if (
      categoryId &&
      scopedSubs.some((s) => s.categoryId === categoryId)
    ) {
      // Wait for category sheet exit so two overlay Modals do not animate at once.
      cancelSubOpenRef.current = afterOverlayExit(() => {
        cancelSubOpenRef.current = null;
        setSubOpenRequestId((n) => n + 1);
      });
    }
  }

  async function handleSave() {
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

  return (
    <View style={styles.root}>
      <View
        style={[styles.wash, { backgroundColor: flow.screenTint }]}
        pointerEvents="none"
      />
      <View style={styles.scrollHost} collapsable={false}>
      <KeyboardAwareScroll
        style={styles.scrollFlex}
        contentContainerStyle={{
          paddingHorizontal: space[16],
          paddingTop: space[12],
          paddingBottom: formFooterScrollClearance(insets.bottom),
        }}
        extraScrollHeight={formFooterScrollClearance(insets.bottom)}
        keyboardShouldPersistTaps="handled"
      >
        <TextField
          label="Name (optional)"
          value={values.name}
          onChangeText={(name) => patch({ name })}
          placeholder="e.g. Rent, Salary"
          autoCapitalize="sentences"
        />

        <FieldLabel label="Type" />
        <View style={styles.typeRow}>
          {TYPE_OPTIONS.map((opt) => {
            const on = values.type === opt.key;
            const tFlow =
              opt.key === 'income'
                ? moneyFlow.income
                : opt.key === 'expense'
                  ? moneyFlow.expense
                  : moneyFlow.transfer;
            return (
              <AppPressable
                key={opt.key}
                accessibilityRole="button"
                accessibilityState={{ selected: on }}
                onPress={() =>
                  patch({
                    type: opt.key,
                    categoryId: null,
                    subcategoryId: null,
                  })
                }
                style={[
                  styles.typeChip,
                  on && {
                    backgroundColor: tFlow.soft,
                    borderColor: tFlow.border,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.typeChipLabel,
                    on && { color: tFlow.solid },
                  ]}
                >
                  {opt.label}
                </Text>
              </AppPressable>
            );
          })}
        </View>

        <SelectField
          label={values.type === 'transfer' ? 'From account' : 'Account'}
          required
          value={values.accountId}
          options={accountOptions}
          onChange={(accountId) =>
            patch({
              accountId,
              subcategoryId: null,
            })
          }
          placeholder="Select account"
          sheetTitle="Account"
        />

        {values.type === 'transfer' ? (
          <SelectField
            label="To account"
            required
            value={values.transferToAccountId}
            options={accountOptions.filter(
              (o) => o.value !== values.accountId,
            )}
            onChange={(transferToAccountId) =>
              patch({ transferToAccountId })
            }
            placeholder="Select account"
            sheetTitle="To account"
          />
        ) : (
          <>
            <SelectField
              label="Category"
              required
              value={values.categoryId}
              options={categoryOptions}
              onChange={onCategoryChange}
              placeholder="Select category"
              sheetTitle="Category"
            />
            <SelectField
              label="Subcategory (optional)"
              value={values.subcategoryId}
              options={subOptions}
              onChange={(subcategoryId) => patch({ subcategoryId })}
              placeholder="None"
              allowNone
              noneLabel="None"
              sheetTitle="Subcategory"
              openRequestId={subOpenRequestId}
            />
          </>
        )}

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

        {values.type !== 'transfer' ? (
          <>
            <SelectField
              label="Payment mode (optional)"
              value={values.paymentModeId}
              options={modeOptions}
              onChange={(paymentModeId) => patch({ paymentModeId })}
              placeholder="None"
              allowNone
              noneLabel="None"
              sheetTitle="Payment mode"
            />
            <SelectField
              label={
                values.type === 'income'
                  ? 'Payer / Source (optional)'
                  : 'Payee / Merchant (optional)'
              }
              value={values.payeeId}
              options={payeeOptions}
              onChange={(payeeId) => patch({ payeeId })}
              placeholder="None"
              allowNone
              noneLabel="None"
              sheetTitle="Payee"
            />
            <TextField
              label="Cashback % (optional)"
              value={values.cashbackPercent}
              onChangeText={(cashbackPercent) => patch({ cashbackPercent })}
              placeholder="e.g. 5"
              keyboardType="decimal-pad"
            />
            {scopedCashback.length > 0 ? (
              <View style={styles.chipRow}>
                {scopedCashback.slice(0, 6).map((r) => {
                  const label = formatBpAsPercent(r.percentBp);
                  return (
                    <AppPressable
                      key={r.id}
                      onPress={() => patch({ cashbackPercent: label })}
                      style={styles.miniChip}
                    >
                      <Text style={styles.miniChipLabel}>{label}%</Text>
                    </AppPressable>
                  );
                })}
              </View>
            ) : null}
          </>
        ) : null}

        <RemarksField
          label="Notes (optional)"
          value={values.remarks}
          onChangeText={(remarks) => patch({ remarks })}
          accountId={values.accountId}
          categoryId={
            values.type === 'transfer' ? null : values.categoryId
          }
          placeholder="Optional notes"
        />

        <Text style={styles.sectionTitle}>Schedule</Text>

        <SelectField
          label="Repeat"
          required
          value={values.pattern}
          options={RECURRING_PATTERN_OPTIONS.map((o) => ({
            value: o.value,
            label: o.label,
          }))}
          onChange={(pattern) =>
            patch({ pattern: (pattern ?? 'monthly_once') as RecurringPattern })
          }
          placeholder="Pattern"
          sheetTitle="Repeat"
        />

        {values.pattern === 'weekly_once' ? (
          <SelectField
            label="Weekday"
            required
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
          />
        ) : null}

        {values.pattern === 'weekly_multi' ? (
          <>
            <FieldLabel label="Weekdays" />
            <View style={styles.chipRow}>
              {WEEKDAY_OPTIONS.map((d) => {
                const day = Number(d.value);
                const on = weekdayMaskHas(values.weeklyDaysMask, day);
                return (
                  <AppPressable
                    key={d.value}
                    accessibilityRole="button"
                    accessibilityState={{ selected: on }}
                    onPress={() =>
                      patch({
                        weeklyDaysMask: setWeekdayMaskBit(
                          values.weeklyDaysMask,
                          day,
                          !on,
                        ),
                      })
                    }
                    style={[styles.miniChip, on && styles.miniChipOn]}
                  >
                    <Text
                      style={[
                        styles.miniChipLabel,
                        on && styles.miniChipLabelOn,
                      ]}
                    >
                      {d.label}
                    </Text>
                  </AppPressable>
                );
              })}
            </View>
          </>
        ) : null}

        {values.pattern === 'monthly_once' ? (
          <>
            <SelectField
              label="Day of month"
              required
              value={
                values.monthDay != null ? String(values.monthDay) : null
              }
              options={MONTH_DAY_OPTIONS}
              onChange={(v) =>
                patch({ monthDay: v != null ? Number(v) : null })
              }
              placeholder="Day"
              sheetTitle="Day of month"
            />
            <Text style={styles.hint}>
              Day 31 lands on the last day of shorter months.
            </Text>
          </>
        ) : null}

        {values.pattern === 'annually_once' ? (
          <>
            <SelectField
              label="Month"
              required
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
            />
            <SelectField
              label="Day"
              required
              value={
                values.annualDay != null ? String(values.annualDay) : null
              }
              options={MONTH_DAY_OPTIONS}
              onChange={(v) =>
                patch({ annualDay: v != null ? Number(v) : null })
              }
              placeholder="Day"
              sheetTitle="Day"
            />
          </>
        ) : null}

        <DateField
          label="Start date"
          required
          valueIso={values.startDate}
          dateDisplayFormat={dateDisplayFormat}
          accentColor={flow.solid}
          accentSoft={flow.soft}
          editable={!saving}
          onChangeIso={(startDate) => patch({ startDate })}
        />

        <View style={styles.toggleRow}>
          <View style={styles.toggleCopy}>
            <Text style={styles.toggleTitle}>End date</Text>
            <Text style={styles.toggleDetail}>
              Optional — leave off for no end.
            </Text>
          </View>
          <Toggle
            value={hasEndDate}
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
            editable={!saving}
            onChangeIso={(endDate) => patch({ endDate })}
          />
        ) : null}

        <View style={styles.toggleRow}>
          <View style={styles.toggleCopy}>
            <Text style={styles.toggleTitle}>Active</Text>
            <Text style={styles.toggleDetail}>
              Pause to stop new posts; history stays.
            </Text>
          </View>
          <Toggle
            value={values.isActive}
            onValueChange={(isActive) => patch({ isActive })}
          />
        </View>

        {displayError ? (
          <Text style={styles.error}>{displayError}</Text>
        ) : null}
      </KeyboardAwareScroll>
      </View>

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
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  scrollHost: {
    flex: 1,
    minHeight: 0,
    overflow: 'hidden',
  },
  scrollFlex: { flex: 1 },
  wash: {
    ...StyleSheet.absoluteFill,
  },
  typeRow: {
    flexDirection: 'row',
    gap: space[8],
    marginBottom: space[12],
  },
  typeChip: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: space[10],
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.fieldBorder,
    backgroundColor: colors.surface,
  },
  typeChipLabel: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.sm,
    color: colors.textMuted,
  },
  sectionTitle: {
    marginTop: space[16],
    marginBottom: space[8],
    fontFamily: fonts.bold,
    fontSize: fontSize.md,
    color: colors.textPrimary,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: space[8],
    marginBottom: space[12],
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
    marginBottom: space[12],
    fontFamily: fonts.regular,
    fontSize: fontSize.xs,
    color: colors.textMuted,
  },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[12],
    marginTop: space[8],
    marginBottom: space[12],
    padding: space[14],
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.strokeStrong,
    backgroundColor: colors.surface,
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
  error: {
    marginBottom: space[12],
    fontFamily: fonts.medium,
    fontSize: fontSize.sm,
    color: colors.moneyNegative,
  },
});
