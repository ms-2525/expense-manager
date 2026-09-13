/**
 * Add/remove aliases — A4: an always-visible dashed "+ Add alias" row below
 * the chips opens a popup (CenteredOverlay) with a big field + inline
 * errors. Chips stay shared SMS Helper chrome (no second chip system).
 */

import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Button } from '@/ui/components/Button';
import { CenteredOverlay } from '@/ui/components/CenteredOverlay';
import { DashedFieldButton } from '@/ui/components/DashedFieldButton';
import { OverlayAutofocusField } from '@/ui/components/OverlayAutofocusField';
import {
  OverlaySheetFooter,
  selectSheetStyles,
} from '@/ui/components/selectSheetStyles';
import {
  SmsKeywordChip,
  SmsKeywordChipWell,
  smsKeywordAddAccent,
} from '@/ui/sms/SmsKeywordChips';
import { SmsTitleWithCount } from '@/ui/sms/SmsTitleWithCount';
import { useOverlayFieldReady } from '@/ui/components/overlaySheetReady';
import { space } from '@/ui/theme/tokens';

import {
  SMS_PAYEE_ALIAS_MAX_LENGTH,
  validateNewAlias,
  type PhrasePoolEntry,
} from '../domain';

type Props = {
  aliases: readonly string[];
  onChange: (next: string[]) => void;
  payeeName: string;
  payeeId: string | null;
  pool: readonly PhrasePoolEntry[];
  disabled?: boolean;
};

export function PayeeAliasEditor({
  aliases,
  onChange,
  payeeName,
  payeeId,
  pool,
  disabled = false,
}: Props) {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [draft, setDraft] = useState('');
  // Single-field popup: keyboard opens by itself once the sheet has landed
  // (shared gate — same for master Name, Rename file, Reversal amount).
  const fieldReady = useOverlayFieldReady(dialogOpen);

  function openDialog() {
    if (disabled) return;
    setDraft('');
    setDialogOpen(true);
  }

  function closeDialog() {
    setDialogOpen(false);
    setDraft('');
  }

  const blank = draft.trim().length === 0;
  const result = validateNewAlias(draft, {
    aliases,
    payeeName,
    payeeId,
    pool,
  });
  // Empty draft shows no error (Add stays disabled); typed text validates live.
  const error = blank || result.ok ? null : result.error;
  const canAdd = !blank && result.ok;

  function submit() {
    const checked = validateNewAlias(draft, {
      aliases,
      payeeName,
      payeeId,
      pool,
    });
    if (!checked.ok) return;
    onChange([...aliases, checked.value]);
    closeDialog();
  }

  function removeAlias(alias: string) {
    if (disabled) return;
    onChange(aliases.filter((item) => item !== alias));
  }

  return (
    <View style={styles.section}>
      <View style={styles.header}>
        <SmsTitleWithCount
          title="Aliases"
          count={aliases.length}
          style={styles.headerTitle}
        />
      </View>
      <SmsKeywordChipWell>
        {aliases.map((alias) => (
          <SmsKeywordChip
            key={alias}
            label={alias}
            variant="neutral"
            onRemove={() => removeAlias(alias)}
          />
        ))}
        <DashedFieldButton
          label="+ Add alias"
          accessibilityLabel="Add alias"
          accessibilityState={{ disabled }}
          onPress={openDialog}
          accent={smsKeywordAddAccent('neutral')}
          style={styles.addRow}
        />
      </SmsKeywordChipWell>

      <CenteredOverlay
        visible={dialogOpen}
        onDismiss={closeDialog}
        bodyStyle={selectSheetStyles.sheet}
        footer={
          <OverlaySheetFooter>
            <Button
              label="Cancel"
              variant="secondary"
              onPress={closeDialog}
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
        <Text style={selectSheetStyles.sheetTitle}>Add alias</Text>
        <Text style={selectSheetStyles.sheetHint}>
          Min 3 letters · no comma · must be unique across payee names and
          aliases.
        </Text>
        <OverlayAutofocusField
          ready={fieldReady}
          dense
          label="Alias"
          value={draft}
          onChangeText={setDraft}
          placeholder="e.g. APL"
          returnKeyType="done"
          onSubmitEditing={submit}
          maxLength={SMS_PAYEE_ALIAS_MAX_LENGTH}
          error={error}
        />
      </CenteredOverlay>
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    marginTop: space[4],
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: space[4],
  },
  headerTitle: {
    flex: 1,
    minWidth: 0,
  },
  /** Full-width row below the chips — the well wraps, so force a new line. */
  addRow: {
    flexBasis: '100%',
  },
});
