/**
 * SMS Autofill settings body — used by `/settings/sms-autofill`.
 * Stack title supplies the screen name; this file is toggles + actions only.
 */

import { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useFocusEffect } from 'expo-router';

import {
  SMS_AUTOFILL_ALLOW_WEAK_TOKEN,
  SMS_AUTOFILL_MIN_AGREEMENT_PERCENT,
  SMS_AUTOFILL_MIN_SAMPLES_STRONG,
  SMS_AUTOFILL_MIN_SAMPLES_WEAK,
} from '../config';
import type { SmsAutofillSettings } from '../domain';
import { relearnSmsAutofillFromTransactions } from '../application/relearn';
import {
  clearSmsAutofillLearnings,
  countSmsAutofillObservations,
  getSmsAutofillSettings,
  updateSmsAutofillSettings,
} from '../storage/store';
import { openAppDatabase } from '@/storage/local';
import { AppPressable } from '@/ui/components/AppPressable';
import { Toggle } from '@/ui/components/Toggle';
import { WarningDialog } from '@/ui/components/WarningDialog';
import { smsHelperText } from '@/ui/sms/smsHelperStyles';
import {
  colors,
  radii,
  settingsSectionAccents,
  space,
} from '@/ui/theme/tokens';

type Props = {
  userId: string;
};

function errorMessage(e: unknown, fallback: string): string {
  return e instanceof Error && e.message ? e.message : fallback;
}

function sampleRequirementCopy(): string {
  const strong = `${SMS_AUTOFILL_MIN_SAMPLES_STRONG}+`;
  if (!SMS_AUTOFILL_ALLOW_WEAK_TOKEN) return strong;
  return `${strong}; weaker signal: ${SMS_AUTOFILL_MIN_SAMPLES_WEAK}+`;
}

type ToggleRowProps = {
  label: string;
  hint: string;
  value: boolean;
  disabled: boolean;
  last?: boolean;
  onChange: (next: boolean) => void;
};

function ToggleRow({
  label,
  hint,
  value,
  disabled,
  last,
  onChange,
}: ToggleRowProps) {
  return (
    <View style={[styles.toggleRow, last && styles.toggleRowLast]}>
      <View style={styles.toggleText}>
        <Text style={styles.toggleLabel}>{label}</Text>
        <Text style={styles.toggleHint}>{hint}</Text>
      </View>
      <Toggle value={value} onValueChange={onChange} disabled={disabled} />
    </View>
  );
}

export function SmsAutofillSettingsSection({ userId }: Props) {
  const accent = settingsSectionAccents.intelligence;
  const [settings, setSettings] = useState<SmsAutofillSettings | null>(null);
  const [obsCount, setObsCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [statusLine, setStatusLine] = useState<string | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);
  const [confirmRelearn, setConfirmRelearn] = useState(false);

  const reload = useCallback(async () => {
    setLoading(true);
    try {
      const db = await openAppDatabase();
      const [s, count] = await Promise.all([
        getSmsAutofillSettings(db, userId),
        countSmsAutofillObservations(db, userId),
      ]);
      setSettings(s);
      setObsCount(count);
    } catch (e) {
      setStatusLine(errorMessage(e, 'Could not load autofill settings.'));
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useFocusEffect(
    useCallback(() => {
      void reload();
    }, [reload]),
  );

  async function runBusy(action: () => Promise<void>): Promise<void> {
    if (busy) return;
    setBusy(true);
    setStatusLine(null);
    try {
      await action();
    } catch (e) {
      setStatusLine(errorMessage(e, 'Something went wrong. Try again.'));
    } finally {
      setBusy(false);
    }
  }

  function patchToggles(
    patch: Partial<{
      categoryAutofillEnabled: boolean;
      payeeAutofillEnabled: boolean;
    }>,
  ) {
    void runBusy(async () => {
      const db = await openAppDatabase();
      setSettings(await updateSmsAutofillSettings(db, userId, patch));
    });
  }

  function runClear() {
    setConfirmClear(false);
    void runBusy(async () => {
      const db = await openAppDatabase();
      await clearSmsAutofillLearnings(db, userId);
      setObsCount(0);
      setStatusLine(
        'Learnings cleared. Future SMS saves will train from scratch.',
      );
    });
  }

  function runRelearn() {
    setConfirmRelearn(false);
    void runBusy(async () => {
      const db = await openAppDatabase();
      const result = await relearnSmsAutofillFromTransactions(db, userId);
      setObsCount(result.learned);
      const unit = result.scanned === 1 ? '' : 's';
      const skip =
        result.skippedNoSignal > 0
          ? ` (${result.skippedNoSignal} skipped — no merchant signal).`
          : '.';
      setStatusLine(
        `Relearned ${result.learned} of ${result.scanned} SMS transaction${unit}${skip}`,
      );
    });
  }

  return (
    <View style={styles.wrap}>
      <Text style={styles.detail}>
        Silently learns how you label SMS transactions. Prefills category,
        subcategory, and payee only when past labels agree (≥
        {SMS_AUTOFILL_MIN_AGREEMENT_PERCENT}%) and there are enough clear-merchant
        samples ({sampleRequirementCopy()}). Generic bank SMS with no merchant
        signal stay blank. Editing an SMS transaction updates that learning
        sample.
      </Text>

      {loading || !settings ? (
        <ActivityIndicator color={accent.solid} style={styles.loader} />
      ) : (
        <View style={styles.card}>
          <ToggleRow
            label="Category & subcategory"
            hint="Prefill when past SMS with the same merchant signal agree"
            value={settings.categoryAutofillEnabled}
            disabled={busy}
            onChange={(v) => patchToggles({ categoryAutofillEnabled: v })}
          />
          <ToggleRow
            label="Payee"
            hint="Prefill payee the same way (independent toggle)"
            value={settings.payeeAutofillEnabled}
            disabled={busy}
            last
            onChange={(v) => patchToggles({ payeeAutofillEnabled: v })}
          />

          <Text style={styles.memoryLine}>
            Memory: {obsCount} learned sample{obsCount === 1 ? '' : 's'}
          </Text>

          <View style={styles.actions}>
            <AppPressable
              style={[styles.actionBtn, busy && styles.actionDisabled]}
              onPress={() => setConfirmRelearn(true)}
              disabled={busy}
              accessibilityRole="button"
              accessibilityLabel="Relearn from existing SMS transactions"
            >
              <Text style={styles.actionText}>Relearn from SMS txs</Text>
            </AppPressable>
            <AppPressable
              style={[
                styles.actionBtn,
                styles.actionDanger,
                busy && styles.actionDisabled,
              ]}
              onPress={() => setConfirmClear(true)}
              disabled={busy}
              accessibilityRole="button"
              accessibilityLabel="Clear autofill learnings"
            >
              <Text style={[styles.actionText, styles.actionDangerText]}>
                Clear learnings
              </Text>
            </AppPressable>
          </View>

          {busy ? (
            <ActivityIndicator
              color={accent.solid}
              style={styles.busySpinner}
            />
          ) : null}
          {statusLine ? <Text style={styles.status}>{statusLine}</Text> : null}
        </View>
      )}

      <WarningDialog
        visible={confirmRelearn}
        title="Relearn from SMS transactions?"
        message="Rebuilds autofill memory from all transactions saved from SMS (with category or payee). Replaces current learnings."
        confirmLabel="Relearn"
        cancelLabel="Cancel"
        onConfirm={runRelearn}
        onCancel={() => setConfirmRelearn(false)}
      />
      <WarningDialog
        visible={confirmClear}
        title="Clear all learnings?"
        message="Removes remembered SMS patterns. Autofill stops until you label new SMS transactions (or relearn)."
        confirmLabel="Clear"
        cancelLabel="Cancel"
        confirmDestructive
        tone="danger"
        onConfirm={runClear}
        onCancel={() => setConfirmClear(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    marginBottom: space[8],
  },
  detail: {
    ...smsHelperText.body,
    marginBottom: space[10],
    paddingHorizontal: space[4],
    color: colors.textMuted,
  },
  loader: {
    marginVertical: space[12],
  },
  card: {
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.strokeStrong,
    backgroundColor: 'rgba(255, 255, 255, 0.03)',
    paddingHorizontal: space[12],
    paddingVertical: space[12],
  },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[12],
    paddingVertical: space[10],
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.strokeStrong,
  },
  toggleRowLast: {
    borderBottomWidth: 0,
  },
  toggleText: {
    flex: 1,
  },
  toggleLabel: {
    ...smsHelperText.bodyStrong,
    color: colors.textPrimary,
  },
  toggleHint: {
    ...smsHelperText.body,
    marginTop: 2,
    color: colors.textMuted,
    fontSize: 12,
  },
  memoryLine: {
    ...smsHelperText.body,
    marginTop: space[8],
    color: colors.textMuted,
  },
  actions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: space[8],
    marginTop: space[12],
  },
  actionBtn: {
    paddingHorizontal: space[12],
    paddingVertical: space[8],
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: settingsSectionAccents.intelligence.border,
    backgroundColor: settingsSectionAccents.intelligence.soft,
  },
  actionDanger: {
    borderColor: colors.btnDangerBorder,
    backgroundColor: colors.btnDangerBg,
  },
  actionDisabled: {
    opacity: 0.5,
  },
  actionText: {
    ...smsHelperText.bodyStrong,
    color: settingsSectionAccents.intelligence.solid,
    fontSize: 13,
  },
  actionDangerText: {
    color: colors.btnDangerLabel,
  },
  busySpinner: {
    marginTop: space[10],
  },
  status: {
    ...smsHelperText.body,
    marginTop: space[8],
    color: colors.textMuted,
  },
});
