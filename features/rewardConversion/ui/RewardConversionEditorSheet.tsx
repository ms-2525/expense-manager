/**
 * One account's `1 pt = ₹X` editor (BudgetEditor overlay chrome):
 * `CenteredOverlay` + `selectSheetStyles.sheet` + `FormFooter`
 * `safeArea={false}` with the exclusive Save lock. Single-field popup, so the
 * keyboard opens by itself once the sheet has landed (`OverlayAutofocusField`).
 *
 * `Apply to existing cashback (N)` (hidden at 0) opens a WarningDialog stacked
 * on the still-open sheet — same sibling pattern as MasterEditorModal +
 * UnsavedChangesDialog. It parses the typed field; invalid shows the field
 * error and never opens the warning. Confirm is the only restamp path;
 * FormFooter Save stays the silent value-only write.
 */

import { useEffect, useState } from 'react';
import { StyleSheet, Text } from 'react-native';

import {
  formatMoneyMinor,
  minorToDisplay,
  type AmountDisplayFormat,
} from '@/domain/money';
import { Button } from '@/ui/components/Button';
import { CenteredOverlay } from '@/ui/components/CenteredOverlay';
import { FormFooter } from '@/ui/components/formFooterStyles';
import { OverlayAutofocusField } from '@/ui/components/OverlayAutofocusField';
import { useOverlayFieldReady } from '@/ui/components/overlaySheetReady';
import { selectSheetStyles } from '@/ui/components/selectSheetStyles';
import { WarningDialog } from '@/ui/components/WarningDialog';
import { space } from '@/ui/theme/tokens';
import type { Account } from '@/storage/local';

import {
  parseRewardPointValueInput,
  REWARD_POINT_VALUE_PAISE_DEFAULT,
} from '../domain/parseInput';

type Props = {
  visible: boolean;
  account: Account | null;
  saving: boolean;
  /** Warning confirm write is in flight (disables Keep editing too). */
  applying: boolean;
  /**
   * Transactions on this account with a cashback % (0% included).
   * Null while counting; 0 (including a failed count) hides the button.
   */
  applyCount: number | null;
  currencySymbol: string;
  amountFormat: AmountDisplayFormat;
  onDismiss: () => void;
  onSave: (paise: number) => void | Promise<void>;
  onApply: (paise: number) => void | Promise<void>;
};

/** Parsed at Apply tap: warning copy and the write share that value. */
type PendingApply = { count: number; paise: number };

export function RewardConversionEditorSheet({
  visible,
  account,
  saving,
  applying,
  applyCount,
  currencySymbol,
  amountFormat,
  onDismiss,
  onSave,
  onApply,
}: Props) {
  const [text, setText] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [pendingApply, setPendingApply] = useState<PendingApply | null>(null);
  // Single-field popup: keyboard opens by itself once the sheet has landed
  // (shared gate — same as Add alias / master Name / Rename file).
  const fieldReady = useOverlayFieldReady(visible);

  useEffect(() => {
    if (!visible || !account) return;
    // Default ₹1.00 stays blank so typing a value needs no clearing first.
    setText(
      account.rewardPointValuePaise === REWARD_POINT_VALUE_PAISE_DEFAULT
        ? ''
        : minorToDisplay(account.rewardPointValuePaise),
    );
    setError(null);
    setPendingApply(null);
  }, [visible, account]);

  if (!account) return null;

  async function handleSave() {
    const parsed = parseRewardPointValueInput(text);
    if (!parsed.ok) {
      setError(parsed.error);
      return;
    }
    setError(null);
    await onSave(parsed.paise);
  }

  function openApplyWarning() {
    const parsed = parseRewardPointValueInput(text);
    if (!parsed.ok) {
      setError(parsed.error);
      return;
    }
    if (applyCount == null || applyCount <= 0) return;
    setError(null);
    setPendingApply({ count: applyCount, paise: parsed.paise });
  }

  const pendingCountLabel = pendingApply
    ? `${pendingApply.count} transaction${pendingApply.count === 1 ? '' : 's'}`
    : '';
  const pendingValueLabel = pendingApply
    ? formatMoneyMinor(pendingApply.paise, currencySymbol, amountFormat).text
    : '';

  return (
    <>
      <CenteredOverlay
        visible={visible}
        onDismiss={onDismiss}
        bodyStyle={selectSheetStyles.sheet}
        footer={
          <FormFooter
            safeArea={false}
            onCancel={onDismiss}
            onSave={handleSave}
            saving={saving}
          />
        }
      >
        <Text style={selectSheetStyles.sheetTitle}>{account.name}</Text>
        <OverlayAutofocusField
          ready={fieldReady}
          dense
          label="1 point = ₹"
          value={text}
          onChangeText={(next) => {
            setText(next);
            if (error) setError(null);
          }}
          keyboardType="decimal-pad"
          placeholder="1.00"
          error={error}
        />
        {applyCount != null && applyCount > 0 ? (
          <Button
            label={`Apply to existing cashback (${applyCount})`}
            variant="success"
            disabled={saving}
            onPress={openApplyWarning}
            accessibilityLabel={`Apply to existing cashback (${applyCount})`}
            style={styles.applyButton}
          />
        ) : null}
      </CenteredOverlay>

      {visible && pendingApply ? (
        <WarningDialog
          visible
          tone="warning"
          title="Update existing cashback?"
          message={`${pendingCountLabel} on ${account.name} will be updated to 1 pt = ${pendingValueLabel}. Cashback amounts will change.`}
          cancelLabel="Keep editing"
          confirmLabel={`Update ${pendingApply.count}`}
          loading={applying}
          onCancel={() => setPendingApply(null)}
          onConfirm={() => onApply(pendingApply.paise)}
        />
      ) : null}
    </>
  );
}

const styles = StyleSheet.create({
  applyButton: {
    marginTop: space[14],
  },
});
