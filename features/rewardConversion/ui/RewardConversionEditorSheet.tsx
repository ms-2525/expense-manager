/**
 * One account's `1 pt = ₹X` editor (BudgetEditor overlay chrome):
 * `CenteredOverlay` + `selectSheetStyles.sheet` + `FormFooter`
 * `safeArea={false}` with the exclusive Save lock. Single-field popup, so the
 * keyboard opens by itself once the sheet has landed (`OverlayAutofocusField`).
 */

import { useEffect, useState } from 'react';
import { Text } from 'react-native';

import { minorToDisplay } from '@/domain/money';
import { CenteredOverlay } from '@/ui/components/CenteredOverlay';
import { FormFooter } from '@/ui/components/formFooterStyles';
import { OverlayAutofocusField } from '@/ui/components/OverlayAutofocusField';
import { useOverlayFieldReady } from '@/ui/components/overlaySheetReady';
import { selectSheetStyles } from '@/ui/components/selectSheetStyles';
import type { Account } from '@/storage/local';

import {
  parseRewardPointValueInput,
  REWARD_POINT_VALUE_PAISE_DEFAULT,
} from '../domain/parseInput';

type Props = {
  visible: boolean;
  account: Account | null;
  saving: boolean;
  onDismiss: () => void;
  onSave: (paise: number) => void | Promise<void>;
};

export function RewardConversionEditorSheet({
  visible,
  account,
  saving,
  onDismiss,
  onSave,
}: Props) {
  const [text, setText] = useState('');
  const [error, setError] = useState<string | null>(null);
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

  return (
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
    </CenteredOverlay>
  );
}
