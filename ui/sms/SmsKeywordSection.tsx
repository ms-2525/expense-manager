import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { DashedFieldButton } from '@/ui/components/DashedFieldButton';
import { SettingsDivider } from '@/ui/components/SettingsList';
import {
  SmsKeywordChip,
  SmsKeywordChipWell,
  SmsKeywordSectionHeader,
  smsKeywordAddAccent,
  type SmsKeywordChipVariant,
} from '@/ui/sms/SmsKeywordChips';
import {
  copyDefaultSmsKeywords,
  diffSmsKeywordsForReset,
  smsKeywordsMatchDefaults,
} from '@/ui/sms/smsKeywordDefaultsMatch';
import {
  smsKeywordRemoveCopyForSingle,
  smsKeywordResetCopyForRestore,
} from '@/ui/sms/smsKeywordResetCopy';
import { SmsKeywordResetConfirmDialog } from '@/ui/sms/SmsKeywordResetConfirmDialog';
import { smsHelperText } from '@/ui/sms/smsHelperStyles';
import { SmsKeywordAddPopup } from '@/ui/sms/SmsKeywordAddPopup';
import { colors, space } from '@/ui/theme/tokens';

type SmsKeywordSectionProps = {
  title: string;
  detail: string;
  keywords: string[];
  defaultKeywords: readonly string[];
  variant: SmsKeywordChipVariant;
  onChange: (keywords: string[]) => void;
};

export function SmsKeywordSection({
  title,
  detail,
  keywords,
  defaultKeywords,
  variant,
  onChange,
}: SmsKeywordSectionProps) {
  const [popupOpen, setPopupOpen] = useState(false);
  const [resetOpen, setResetOpen] = useState(false);
  const [pendingRemove, setPendingRemove] = useState<string | null>(null);

  function addKeyword(trimmed: string) {
    const next = trimmed.toLowerCase();
    if (keywords.some((k) => k.toLowerCase() === next)) return;
    onChange([...keywords, trimmed]);
  }

  function requestRemove(keyword: string) {
    setPopupOpen(false);
    setPendingRemove(keyword);
  }

  function confirmRemove() {
    if (pendingRemove == null) return;
    onChange(keywords.filter((k) => k !== pendingRemove));
    setPendingRemove(null);
  }

  function requestReset() {
    setPopupOpen(false);
    setResetOpen(true);
  }

  async function confirmReset() {
    setResetOpen(false);
    onChange(copyDefaultSmsKeywords(defaultKeywords));
  }

  const atDefaults = smsKeywordsMatchDefaults(keywords, defaultKeywords);
  const resetDiff = diffSmsKeywordsForReset(keywords, defaultKeywords);
  const resetCopy = smsKeywordResetCopyForRestore(
    title,
    resetDiff.toRemove.length,
    resetDiff.toAdd.length,
  );
  const removeCopy =
    pendingRemove != null
      ? smsKeywordRemoveCopyForSingle(pendingRemove, title)
      : null;

  return (
    <View style={styles.section}>
      <SmsKeywordSectionHeader
        title={title}
        count={keywords.length}
        onReset={requestReset}
        resetAccessibilityLabel={`Reset ${title.toLowerCase()} to defaults`}
        resetDisabled={atDefaults}
      />
      <Text style={styles.detail}>{detail}</Text>
      <SmsKeywordChipWell>
        {keywords.map((keyword) => (
          <SmsKeywordChip
            key={keyword}
            label={keyword}
            variant={variant}
            onRemove={() => requestRemove(keyword)}
          />
        ))}
        <DashedFieldButton
          label="+ Add keyword"
          accessibilityLabel={`Add ${title.toLowerCase()}`}
          onPress={() => setPopupOpen(true)}
          accent={smsKeywordAddAccent(variant)}
          style={styles.addRow}
        />
      </SmsKeywordChipWell>
      <SettingsDivider style={styles.divider} />
      <SmsKeywordAddPopup
        visible={popupOpen}
        title={`Add keyword for ${title}`}
        variant={variant}
        existing={keywords}
        onSubmit={addKeyword}
        onDismiss={() => setPopupOpen(false)}
      />
      <SmsKeywordResetConfirmDialog
        visible={resetOpen}
        copy={resetCopy}
        variant={variant}
        toRemove={resetDiff.toRemove}
        toAdd={resetDiff.toAdd}
        onCancel={() => setResetOpen(false)}
        onConfirm={confirmReset}
      />
      <SmsKeywordResetConfirmDialog
        visible={pendingRemove != null}
        copy={
          removeCopy ?? {
            title: '',
            message: '',
            confirmLabel: 'Remove',
            confirmDestructive: true,
          }
        }
        variant={variant}
        toRemove={pendingRemove != null ? [pendingRemove] : []}
        toAdd={[]}
        onCancel={() => setPendingRemove(null)}
        onConfirm={confirmRemove}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    marginBottom: space[16],
  },
  detail: {
    ...smsHelperText.body,
    marginBottom: space[8],
  },
  /** Full-width row below the chips — the well wraps, so force a new line. */
  addRow: {
    flexBasis: '100%',
  },
  /** Hairline between fields — white, spacing above only. */
  divider: {
    marginTop: space[12],
    backgroundColor: colors.whiteA72,
  },
});
