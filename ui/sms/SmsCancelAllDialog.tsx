import {
  smsDismissAllFootnoteIntro,
  smsDismissAllLabel,
  smsDismissAllMessage,
  smsDismissAllTitle,
  smsDismissedStatusWord,
} from '@/ui/sms/smsRescanCopy';
import { WarningDialog } from '@/ui/components/WarningDialog';
import { type ExclusiveAction } from '@/ui/components/exclusiveActionLock';
import { SmsRescanStatusWord } from '@/ui/sms/SmsRescanStatusWord';
import { Text } from 'react-native';

type SmsCancelAllDialogProps = {
  visible: boolean;
  pendingCount: number;
  scopeLabel: string;
  loading?: boolean;
  onCancel: ExclusiveAction;
  onConfirm: ExclusiveAction;
};

/** Confirm before batch-dismiss SMS candidates (same WarningDialog chrome as the rest of the app). */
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
      title={smsDismissAllTitle}
      message={smsDismissAllMessage}
      details={[
        { label: 'Pending', value: String(pendingCount) },
        { label: 'Scope', value: scopeLabel },
      ]}
      footnote={
        <Text>
          {smsDismissAllFootnoteIntro}{' '}
          <SmsRescanStatusWord visibility="shown">
            {smsDismissedStatusWord}
          </SmsRescanStatusWord>
          {' SMS will be shown again. '}
          <SmsRescanStatusWord visibility="hidden">Added</SmsRescanStatusWord>
          {' transactions never return. Soft refresh keeps dismissed hidden.'}
        </Text>
      }
      cancelLabel="Keep"
      confirmLabel={smsDismissAllLabel}
      confirmDestructive
      loading={loading}
      onCancel={onCancel}
      onConfirm={onConfirm}
    />
  );
}
