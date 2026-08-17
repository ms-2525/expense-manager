import { StyleSheet } from 'react-native';

import { Button } from '@/ui/components/Button';
import { LedgerCardActionFooter } from '@/ui/components/LedgerCardActionFooter';
import {
  smsDismissAccessibilityLabel,
  smsDismissLabel,
} from '@/ui/sms/smsRescanCopy';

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
    <LedgerCardActionFooter>
      <Button
        label={smsDismissLabel}
        variant="warning"
        compact
        onPress={onCancel}
        disabled={disabled}
        accessibilityLabel={smsDismissAccessibilityLabel}
        style={styles.flexBtn}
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
        accessibilityHint="Long press to add as transfer"
        style={styles.flexBtn}
      />
    </LedgerCardActionFooter>
  );
}

const styles = StyleSheet.create({
  flexBtn: { flex: 1 },
});
