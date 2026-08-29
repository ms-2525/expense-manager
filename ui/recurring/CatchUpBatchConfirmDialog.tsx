import { WarningDialog } from '@/ui/components/WarningDialog';
import { type ExclusiveAction } from '@/ui/components/exclusiveActionLock';
import {
  catchUpBatchConfirmCopy,
  type CatchUpBatchKind,
} from '@/ui/recurring/catchUpBatchCopy';

type CatchUpBatchConfirmDialogProps = {
  visible: boolean;
  kind: CatchUpBatchKind;
  pendingCount: number;
  templateCount: number;
  loading?: boolean;
  onCancel: ExclusiveAction;
  onConfirm: ExclusiveAction;
};

/** Confirm before catch-up Accept all / Cancel all (same WarningDialog chrome as SMS Cancel all). */
export function CatchUpBatchConfirmDialog({
  visible,
  kind,
  pendingCount,
  templateCount,
  loading = false,
  onCancel,
  onConfirm,
}: CatchUpBatchConfirmDialogProps) {
  const copy = catchUpBatchConfirmCopy(kind, pendingCount, templateCount);
  return (
    <WarningDialog
      visible={visible}
      tone="warning"
      title={copy.title}
      message={copy.message}
      details={copy.details}
      footnote={copy.footnote}
      cancelLabel="Keep"
      confirmLabel={copy.confirmLabel}
      confirmDestructive={copy.confirmDestructive}
      loading={loading}
      onCancel={onCancel}
      onConfirm={onConfirm}
    />
  );
}
