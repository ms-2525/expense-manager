import {
  smsCancelAllFootnoteIntro,
  smsCancelAllMessage,
} from '@/ui/sms/smsRescanCopy';
import { WarningDialog } from '@/ui/components/WarningDialog';
import { SmsRescanStatusWord } from '@/ui/sms/SmsRescanStatusWord';
import { Text } from 'react-native';

type SmsCancelAllDialogProps = {
  visible: boolean;
  pendingCount: number;
  scopeLabel: string;
  loading?: boolean;
  onCancel: () => void;
  onConfirm: () => void;
};

/** Confirm before batch-cancel SMS candidates (same WarningDialog chrome as the rest of the app). */
export function SmsCancelAllDialog({
  visible,
  pendingCount,
  scopeLabel,
  loading = false,
  onCancel,
  onConfirm,
}: SmsCancelAllDialogProps) {
  return (
    <WarningDialog
      visible={visible}
      tone="warning"
      title="Cancel all SMS candidates?"
      message={smsCancelAllMessage}
      details={[
        { label: 'Pending', value: String(pendingCount) },
        { label: 'Scope', value: scopeLabel },
      ]}
      footnote={
        <Text>
          {smsCancelAllFootnoteIntro}{' '}
          <SmsRescanStatusWord visibility="shown">Cancelled</SmsRescanStatusWord>
          {' messages will appear again. '}
          <SmsRescanStatusWord visibility="hidden">Added</SmsRescanStatusWord>
          {' transactions never return. Soft refresh keeps cancelled hidden.'}
        </Text>
      }
      cancelLabel="Keep"
      confirmLabel="Cancel all"
      confirmDestructive
      loading={loading}
      onCancel={onCancel}
      onConfirm={onConfirm}
    />
  );
}
