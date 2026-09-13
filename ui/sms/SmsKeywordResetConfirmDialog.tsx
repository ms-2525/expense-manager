import { StyleSheet, Text, View } from 'react-native';

import { WarningDialog } from '@/ui/components/WarningDialog';
import { type ExclusiveAction } from '@/ui/components/exclusiveActionLock';
import {
  SmsKeywordChipWell,
  SmsStaticChip,
  type SmsKeywordChipVariant,
} from '@/ui/sms/SmsKeywordChips';
import type { SmsKeywordResetCopy } from '@/ui/sms/smsKeywordResetCopy';
import { smsHelperText } from '@/ui/sms/smsHelperStyles';
import { space } from '@/ui/theme/tokens';

type SmsKeywordResetConfirmDialogProps = {
  visible: boolean;
  copy: SmsKeywordResetCopy;
  variant: SmsKeywordChipVariant;
  /** Current items that will go away — same chip well UI as the field. */
  toRemove: readonly string[];
  /** Default items that will come back — same chip well UI as the field. */
  toAdd: readonly string[];
  loading?: boolean;
  onCancel: ExclusiveAction;
  onConfirm: ExclusiveAction;
};

/**
 * Shared reset-to-defaults confirm for every SMS Helper reset (↻) button:
 * global keyword groups + per-account editors.
 * Same `SmsKeywordChipWell` + chip chrome as the field — counts in the
 * group labels, e.g. "Will be removed · 2".
 * Always mounts `WarningDialog` with `visible` (same as `SmsRescanDialog`)
 * so the overlay portal + exit animation stay reliable.
 */
export function SmsKeywordResetConfirmDialog({
  visible,
  copy,
  variant,
  toRemove,
  toAdd,
  loading = false,
  onCancel,
  onConfirm,
}: SmsKeywordResetConfirmDialogProps) {
  return (
    <WarningDialog
      visible={visible}
      tone="warning"
      title={copy.title}
      message={copy.message}
      cancelLabel="Keep"
      confirmLabel={copy.confirmLabel}
      confirmDestructive={copy.confirmDestructive}
      loading={loading}
      onCancel={onCancel}
      onConfirm={onConfirm}
    >
      {toRemove.length > 0 ? (
        <View style={styles.group}>
          <Text style={styles.groupLabel}>
            {`Will be removed · ${toRemove.length}`}
          </Text>
          <SmsKeywordChipWell>
            {toRemove.map((item) => (
              <SmsStaticChip key={item} label={item} variant={variant} />
            ))}
          </SmsKeywordChipWell>
        </View>
      ) : null}
      {toAdd.length > 0 ? (
        <View style={styles.group}>
          <Text style={styles.groupLabel}>
            {`Will be added back · ${toAdd.length}`}
          </Text>
          <SmsKeywordChipWell>
            {toAdd.map((item) => (
              <SmsStaticChip key={item} label={item} variant={variant} />
            ))}
          </SmsKeywordChipWell>
        </View>
      ) : null}
    </WarningDialog>
  );
}

const styles = StyleSheet.create({
  group: {
    marginTop: space[12],
    gap: space[6],
  },
  groupLabel: {
    ...smsHelperText.groupLabel,
    marginLeft: space[2],
  },
});
