import { StyleSheet, View } from 'react-native';

import { Button } from '@/ui/components/Button';
import { colors, radii, space } from '@/ui/theme/tokens';

type SmsInboxRowActionsProps = {
  onCancel: () => void;
  onAdd: () => void;
  onAddTransfer: () => void;
  disabled?: boolean;
};

/** Footer actions attached to the candidate card — shared Button chrome. */
export function SmsInboxRowActions({
  onCancel,
  onAdd,
  onAddTransfer,
  disabled = false,
}: SmsInboxRowActionsProps) {
  return (
    <View style={styles.footer}>
      <View style={styles.row}>
        <Button
          label="Cancel"
          variant="warning"
          compact
          onPress={onCancel}
          disabled={disabled}
          accessibilityLabel="Cancel SMS candidate"
        />
        <Button
          label="Add transaction"
          variant="success"
          compact
          onPress={onAdd}
          onLongPress={onAddTransfer}
          delayLongPress={400}
          disabled={disabled}
          accessibilityLabel="Add transaction from SMS"
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  footer: {
    marginTop: -1.5,
    paddingHorizontal: space[10],
    paddingTop: space[8],
    paddingBottom: space[8],
    borderWidth: 1.5,
    borderTopWidth: StyleSheet.hairlineWidth * 2,
    borderTopColor: 'rgba(197, 208, 224, 0.28)',
    borderColor: colors.strokeStrong,
    borderBottomLeftRadius: radii.md,
    borderBottomRightRadius: radii.md,
    backgroundColor: colors.surface,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space[10],
  },
});
