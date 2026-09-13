import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Button } from '@/ui/components/Button';
import { CenteredOverlay } from '@/ui/components/CenteredOverlay';
import { OverlayAutofocusField } from '@/ui/components/OverlayAutofocusField';
import {
  OverlaySheetFooter,
  selectSheetStyles,
} from '@/ui/components/selectSheetStyles';
import { useOverlayFieldReady } from '@/ui/components/overlaySheetReady';
import {
  SmsStaticChip,
  type SmsKeywordChipVariant,
} from '@/ui/sms/SmsKeywordChips';
import { space } from '@/ui/theme/tokens';

type Props = {
  visible: boolean;
  /** e.g. "Add keyword for Expense keywords" — names the field being added to. */
  title: string;
  /** Chip preview + section colour (expense red, income green, …). */
  variant: SmsKeywordChipVariant;
  placeholder?: string;
  /** Keywords already in this list — duplicates are rejected (any case). */
  existing: readonly string[];
  onSubmit: (keyword: string) => void | Promise<void>;
  onDismiss: () => void;
};

export const SMS_KEYWORD_DUPLICATE_ERROR = 'Already added.';

/**
 * Add-keyword popup for SMS Helper (group sections + per-account editor).
 * Same A4 shape as Add alias: big field, live variant-colour chip preview,
 * inline error, Add disabled until valid. Draft resets on every open.
 */
export function SmsKeywordAddPopup({
  visible,
  title,
  variant,
  placeholder = 'e.g. UPI',
  existing,
  onSubmit,
  onDismiss,
}: Props) {
  const [draft, setDraft] = useState('');
  const fieldReady = useOverlayFieldReady(visible);

  useEffect(() => {
    if (visible) setDraft('');
  }, [visible]);

  const trimmed = draft.trim();
  const duplicate =
    trimmed.length > 0 &&
    existing.some((k) => k.toLowerCase() === trimmed.toLowerCase());
  const error = duplicate ? SMS_KEYWORD_DUPLICATE_ERROR : null;
  const canAdd = trimmed.length > 0 && !duplicate;

  function submit() {
    if (!canAdd) return;
    void onSubmit(trimmed);
    onDismiss();
  }

  return (
    <CenteredOverlay
      visible={visible}
      onDismiss={onDismiss}
      bodyStyle={selectSheetStyles.sheet}
      footer={
        <OverlaySheetFooter>
          <Button
            label="Cancel"
            variant="secondary"
            onPress={onDismiss}
          />
          <Button
            label="Add"
            variant="success"
            onPress={submit}
            disabled={!canAdd}
          />
        </OverlaySheetFooter>
      }
    >
      <Text style={selectSheetStyles.sheetTitle}>{title}</Text>
      <OverlayAutofocusField
        ready={fieldReady}
        dense
        label="Keyword"
        value={draft}
        onChangeText={setDraft}
        placeholder={placeholder}
        autoCapitalize="none"
        autoCorrect={false}
        returnKeyType="done"
        onSubmitEditing={submit}
        error={error}
      />
      {canAdd ? (
        <View style={styles.preview}>
          <SmsStaticChip label={trimmed} variant={variant} />
        </View>
      ) : null}
    </CenteredOverlay>
  );
}

const styles = StyleSheet.create({
  preview: {
    flexDirection: 'row',
    marginTop: space[8],
  },
});
