/**
 * Dialogs + attachment viewer + amount calculator hosts for TransactionForm.
 * Outside KeyboardAwareScroll — Fabric-safe Modal hosts.
 * Extract-only from TransactionForm (R4).
 */

import {
  attachmentIsMissing,
  type AttachmentDraftItem,
} from '@/domain/attachments';
import type { AmountDisplayFormat } from '@/domain/money';
import { AmountCalculator } from '@/ui/components/AmountCalculator';
import { AttachmentFullscreen } from '@/ui/attachments/AttachmentFullscreen';
import { useAttachmentRename } from '@/ui/attachments/useAttachmentRename';
import { noticeDialogTone } from '@/ui/components/noticeDialogTone';
import { UnsavedChangesDialog } from '@/ui/components/UnsavedChangesDialog';
import { WarningDialog } from '@/ui/components/WarningDialog';

type Props = {
  displayError: string | null;
  localError: string | null;
  postSaveWarning: string | null;
  leaveDialogVisible: boolean;
  viewerItem: AttachmentDraftItem | null;
  calcOpen: boolean;
  amountSeed: string;
  amountDisplayFormat: AmountDisplayFormat;
  currencySymbol: string;
  onDismissError: () => void;
  onFinishPostSaveWarning: () => void;
  onKeepEditing: () => void;
  onDiscard: () => void;
  onCloseViewer: () => void;
  onDeleteAttachment: (id: string) => void;
  onRenameAttachment: (id: string, filename: string) => void;
  onViewerError: (message: string) => void;
  onCalcConfirm: (next: string) => void;
  onCalcDiscard: () => void;
};

export function TransactionFormOverlays({
  displayError,
  localError,
  postSaveWarning,
  leaveDialogVisible,
  viewerItem,
  calcOpen,
  amountSeed,
  amountDisplayFormat,
  currencySymbol,
  onDismissError,
  onFinishPostSaveWarning,
  onKeepEditing,
  onDiscard,
  onCloseViewer,
  onDeleteAttachment,
  onRenameAttachment,
  onViewerError,
  onCalcConfirm,
  onCalcDiscard,
}: Props) {
  const { overlay: renameOverlay, openRename } = useAttachmentRename(
    onRenameAttachment,
  );

  return (
    <>
      <WarningDialog
        visible={displayError != null}
        mode="notice"
        tone={noticeDialogTone(localError != null ? 'notice' : 'error')}
        title={localError != null ? 'Check your details' : 'Could not complete'}
        message={displayError ?? ''}
        onCancel={onDismissError}
      />

      <WarningDialog
        visible={postSaveWarning != null}
        mode="notice"
        tone="warning"
        title="Transaction saved"
        message={postSaveWarning ?? ''}
        onCancel={onFinishPostSaveWarning}
      />

      <UnsavedChangesDialog
        visible={leaveDialogVisible}
        onKeepEditing={onKeepEditing}
        onDiscard={onDiscard}
      />

      <AttachmentFullscreen
        visible={viewerItem != null}
        item={
          viewerItem
            ? {
                id: viewerItem.id,
                originalFilename: viewerItem.originalFilename,
                contentType: viewerItem.contentType,
                localUri: viewerItem.localUri,
                bytesPresent: !attachmentIsMissing(viewerItem.bytesPresent),
              }
            : null
        }
        context="form"
        planTier="subscribed"
        onClose={onCloseViewer}
        onDelete={onDeleteAttachment}
        onRename={openRename}
        onError={onViewerError}
      />
      {renameOverlay}

      {/* Outside KeyboardAwareScroll — Fabric-safe Modal host. */}
      <AmountCalculator
        visible={calcOpen}
        seedValue={amountSeed}
        amountDisplayFormat={amountDisplayFormat}
        currencySymbol={currencySymbol}
        onConfirm={onCalcConfirm}
        onDiscard={onCalcDiscard}
      />
    </>
  );
}
