/**
 * Edit reversal override for one cap bucket period.
 */

import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { displayToMinor, formatMoneyMinor, minorToDisplay } from '@/domain/money';
import type { AmountDisplayFormat } from '@/domain/money';
import type { CashbackCapBucket } from '../domain';
import { autoReversalMinor } from '../domain';
import { CenteredOverlay } from '@/ui/components/CenteredOverlay';
import { FormFooter } from '@/ui/components/formFooterStyles';
import { OverlayAutofocusField } from '@/ui/components/OverlayAutofocusField';
import { useOverlayFieldReady } from '@/ui/components/overlaySheetReady';
import { selectSheetStyles } from '@/ui/components/selectSheetStyles';
import { colors, fonts, fontSize, space } from '@/ui/theme/tokens';

type Props = {
  visible: boolean;
  bucket: CashbackCapBucket | null;
  currencySymbol: string;
  amountDisplayFormat: AmountDisplayFormat;
  saving: boolean;
  onDismiss: () => void;
  onSave: (reversalOverrideMinor: number | null) => void | Promise<void>;
};

export function CashbackCapReversalEditorSheet({
  visible,
  bucket,
  currencySymbol,
  amountDisplayFormat,
  saving,
  onDismiss,
  onSave,
}: Props) {
  const [text, setText] = useState('');
  const [error, setError] = useState<string | null>(null);
  // Single-field popup: keyboard opens by itself once the sheet has landed
  // (shared gate — same for master Name, Add alias, Rename file).
  // Above the `!bucket` early return — hooks run on every paint.
  const fieldReady = useOverlayFieldReady(visible);

  useEffect(() => {
    if (!visible || !bucket) return;
    setText(minorToDisplay(bucket.reversalMinor));
    setError(null);
  }, [visible, bucket]);

  if (!bucket) return null;

  const auto = autoReversalMinor(bucket.rawMinor, bucket.capMinor);

  async function handleSave() {
    const t = text.trim();
    if (!t) {
      setError(null);
      await onSave(null);
      return;
    }
    let minor: number;
    try {
      minor = displayToMinor(t);
    } catch {
      setError('Reversal must be a number (e.g. 50.00).');
      return;
    }
    if (minor < 0) {
      setError('Reversal must be zero or more.');
      return;
    }
    setError(null);
    if (minor === auto) {
      await onSave(null);
      return;
    }
    await onSave(minor);
  }

  return (
    <CenteredOverlay
      visible={visible}
      onDismiss={onDismiss}
      bodyStyle={selectSheetStyles.sheet}
      footer={
        <FormFooter
          safeArea={false}
          saving={saving}
          onCancel={onDismiss}
          onSave={handleSave}
        />
      }
    >
      <Text style={selectSheetStyles.sheetTitle}>Reversal amount</Text>
      <View style={styles.body}>
        <Text style={styles.meta}>
          Auto reversal:{' '}
          {formatMoneyMinor(auto, currencySymbol, amountDisplayFormat).text}
        </Text>
        <OverlayAutofocusField
          ready={fieldReady}
          label="Reversal"
          value={text}
          onChangeText={(next) => {
            setText(next);
            if (error) setError(null);
          }}
          keyboardType="decimal-pad"
          placeholder="0.00"
        />
        {error ? <Text style={styles.error}>{error}</Text> : null}
        <Text style={styles.hint}>
          Clear to match auto, or enter what the bank withheld. Net = raw −
          reversal.
        </Text>
      </View>
    </CenteredOverlay>
  );
}

const styles = StyleSheet.create({
  body: {
    gap: space[12],
  },
  meta: {
    fontFamily: fonts.regular,
    fontSize: fontSize.sm,
    color: colors.textMuted,
  },
  hint: {
    fontFamily: fonts.regular,
    fontSize: fontSize.sm,
    color: colors.textMuted,
  },
  error: {
    fontFamily: fonts.regular,
    fontSize: fontSize.sm,
    color: colors.moneyNegative,
  },
});
