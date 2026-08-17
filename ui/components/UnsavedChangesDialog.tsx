/**
 * Fixed-copy discard warning for unsaved create/edit surfaces.
 */

import { WarningDialog } from '@/ui/components/WarningDialog';

type UnsavedChangesDialogProps = {
  visible: boolean;
  onKeepEditing: () => void;
  onDiscard: () => void;
};

export function UnsavedChangesDialog({
  visible,
  onKeepEditing,
  onDiscard,
}: UnsavedChangesDialogProps) {
  return (
    <WarningDialog
      visible={visible}
      tone="warning"
      title="Discard changes?"
      message="You have unsaved changes. Discard them and leave, or keep editing?"
      cancelLabel="Keep editing"
      confirmLabel="Discard"
      cancelVariant="primary"
      confirmDestructive
      onCancel={onKeepEditing}
      onConfirm={onDiscard}
    />
  );
}
