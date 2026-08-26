/**
 * Add / Edit bill tracker master — name, emoji, billing day, grace.
 * Same field chrome as AccountForm card details (no limit / outstanding).
 */

import { useMemo, useState, type MutableRefObject } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  BILLING_CYCLE_DAY_HINT,
  parseBillingCycleDayInput,
  parsePaymentGraceDaysInput,
  PAYMENT_GRACE_PERIOD_HINT,
  paymentDueFromGraceLabel,
  requireBillingCycleDay,
  requirePaymentGraceDays,
  statementPeriodLiveLabel,
  type DateDisplayFormat,
} from '@/domain/dates';
import type { BillTracker, BillTrackerWriteInput } from '../domain';
import { recordMasterEmojiUsed } from '@/storage/prefs/masterEmojiPicker';
import { CycleLiveHint } from '@/ui/components/CycleLiveHint';
import { resolveAccountNamePreviewEmoji } from '@/ui/components/EmojiIcon';
import { EmojiIconField } from '@/ui/components/EmojiIconField';
import {
  FormFooter,
  formFooterScrollClearance,
} from '@/ui/components/formFooterStyles';
import { KeyboardAwareScroll } from '@/ui/components/KeyboardAwareScroll';
import { TextField } from '@/ui/components/TextField';
import { UnsavedChangesDialog } from '@/ui/components/UnsavedChangesDialog';
import { formFooterCancelLeave } from '@/ui/navigation/formFooterCancelLeave';
import { snapshotsEqual } from '@/ui/navigation/snapshotsEqual';
import {
  useUnsavedLeaveGuard,
  type UnsavedLeaveGuardApi,
} from '@/ui/navigation/useUnsavedLeaveGuard';
import { colors, fonts, fontSize, space } from '@/ui/theme/tokens';

type FormValues = {
  name: string;
  icon: string;
  billingCycleDay: string;
  paymentGraceDays: string;
};

function fromTracker(t: BillTracker): FormValues {
  return {
    name: t.name,
    icon: t.icon ?? '',
    billingCycleDay: String(t.billingCycleDay),
    paymentGraceDays: String(t.paymentGraceDays),
  };
}

const EMPTY: FormValues = {
  name: '',
  icon: '',
  billingCycleDay: '',
  paymentGraceDays: '',
};

type BillTrackerFormProps = {
  initial?: BillTracker | null;
  submitLabel: string;
  saving: boolean;
  deleting?: boolean;
  error: string | null;
  dateDisplayFormat: DateDisplayFormat;
  onSubmit: (input: BillTrackerWriteInput) => Promise<void>;
  onCancel: () => void;
  onDelete?: () => void;
  leaveGuardRef?: MutableRefObject<UnsavedLeaveGuardApi | null>;
};

export function BillTrackerForm({
  initial,
  submitLabel,
  saving,
  deleting = false,
  error,
  dateDisplayFormat,
  onSubmit,
  onCancel,
  onDelete,
  leaveGuardRef,
}: BillTrackerFormProps) {
  const insets = useSafeAreaInsets();
  const [values, setValues] = useState<FormValues>(
    initial ? fromTracker(initial) : EMPTY,
  );
  const [baseline] = useState(initial ? fromTracker(initial) : EMPTY);
  const [localError, setLocalError] = useState<string | null>(null);

  const isDirty = !snapshotsEqual(values, baseline);
  const leave = useUnsavedLeaveGuard({
    isDirty,
    enabled: true,
    leaveGuardRef,
  });

  const busy = saving || deleting;
  const cycleDay = parseBillingCycleDayInput(values.billingCycleDay);
  const graceDays = parsePaymentGraceDaysInput(values.paymentGraceDays);
  const periodLabel = cycleDay
    ? statementPeriodLiveLabel(cycleDay, dateDisplayFormat)
    : null;
  const graceLabel =
    cycleDay != null && graceDays != null
      ? paymentDueFromGraceLabel(cycleDay, graceDays, dateDisplayFormat)
      : null;

  const footerClearance = useMemo(
    () => formFooterScrollClearance(insets.bottom),
    [insets.bottom],
  );

  async function handleSave() {
    setLocalError(null);
    try {
      const day = requireBillingCycleDay(values.billingCycleDay);
      const grace = requirePaymentGraceDays(values.paymentGraceDays);
      if (day == null) {
        throw new Error('Billing cycle day is required.');
      }
      if (grace == null) {
        throw new Error('Payment grace period is required.');
      }
      if (values.icon) {
        recordMasterEmojiUsed(values.icon);
      }
      await onSubmit({
        name: values.name,
        icon: values.icon || null,
        billingCycleDay: day,
        paymentGraceDays: grace,
      });
    } catch (e) {
      setLocalError(e instanceof Error ? e.message : 'Could not save.');
    }
  }

  const shownError = localError ?? error;

  return (
    <View style={styles.wrap}>
      {/*
        Same clip + scroll chrome as AccountForm so Screen’s 12px inset is
        the only horizontal pad and KASV cannot steal FormFooter hits.
      */}
      <View style={styles.scrollHost} collapsable={false}>
      <KeyboardAwareScroll
        style={styles.flex}
        contentContainerStyle={styles.scroll}
        extraScrollHeight={footerClearance}
        keyboardShouldPersistTaps="handled"
      >
        {shownError ? <Text style={styles.error}>{shownError}</Text> : null}
        <TextField
          label="Name"
          required
          value={values.name}
          onChangeText={(name) => setValues((v) => ({ ...v, name }))}
          placeholder="e.g. HDFC credit card 2"
          editable={!busy}
          autoCapitalize="words"
          listRowPreview
          leadingEmoji={resolveAccountNamePreviewEmoji(values.icon)}
        />
        <EmojiIconField
          value={values.icon}
          onChange={(icon) => setValues((v) => ({ ...v, icon }))}
          editable={!busy}
        />
        <TextField
          label="Billing cycle day"
          required
          hint={BILLING_CYCLE_DAY_HINT}
          value={values.billingCycleDay}
          onChangeText={(billingCycleDay) =>
            setValues((v) => ({ ...v, billingCycleDay }))
          }
          placeholder="e.g. 15"
          keyboardType="number-pad"
          editable={!busy}
        />
        <CycleLiveHint>{periodLabel}</CycleLiveHint>
        <TextField
          label="Payment grace period"
          required
          hint={PAYMENT_GRACE_PERIOD_HINT}
          value={values.paymentGraceDays}
          onChangeText={(paymentGraceDays) =>
            setValues((v) => ({ ...v, paymentGraceDays }))
          }
          placeholder="e.g. 20"
          keyboardType="number-pad"
          editable={!busy}
        />
        <CycleLiveHint>{graceLabel}</CycleLiveHint>
      </KeyboardAwareScroll>
      </View>
      <FormFooter
        onCancel={() =>
          formFooterCancelLeave({
            requestLeave: leave.requestLeave,
            goBack: onCancel,
          })
        }
        onDelete={onDelete}
        deleting={deleting}
        saveLabel={submitLabel}
        onSave={() => void handleSave()}
        saving={saving}
      />
      <UnsavedChangesDialog
        visible={leave.dialogVisible}
        onKeepEditing={leave.keepEditing}
        onDiscard={leave.discardAndLeave}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1 },
  flex: { flex: 1 },
  scrollHost: {
    flex: 1,
    minHeight: 0,
    overflow: 'hidden',
  },
  scroll: {
    paddingTop: space[8],
    paddingBottom: space[24],
  },
  error: {
    fontFamily: fonts.medium,
    fontSize: fontSize.sm,
    color: colors.moneyNegative,
    marginBottom: space[12],
  },
});
