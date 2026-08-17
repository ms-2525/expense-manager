import { APP_SHORT_NAME } from '@/ui/branding';
import { WarningDialog } from '@/ui/components/WarningDialog';
import { useSms } from '@/ui/sms/SmsProvider';

export function SmsPermissionAskDialog() {
  const { showPermissionAsk, acceptInAppPermissionAsk, declineInAppPermissionAsk } =
    useSms();

  return (
    <WarningDialog
      visible={showPermissionAsk}
      title="SMS access required"
      message={`${APP_SHORT_NAME} reads bank SMS on this device to suggest transactions. Messages stay on your phone.`}
      footnote="You can change this anytime in Android system settings."
      cancelLabel="No"
      confirmLabel="Yes"
      onCancel={() => {
        void declineInAppPermissionAsk();
      }}
      onConfirm={() => {
        void acceptInAppPermissionAsk();
      }}
    />
  );
}
