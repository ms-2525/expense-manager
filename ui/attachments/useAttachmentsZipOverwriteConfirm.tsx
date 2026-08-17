import {
  ATTACHMENTS_ZIP_OVERWRITE_TITLE,
  attachmentsZipOverwriteMessage,
} from './attachmentsZipOverwriteCopy';
import { useCountWarningConfirm } from './useCountWarningConfirm';

export function useAttachmentsZipOverwriteConfirm() {
  const { confirm, dialog } = useCountWarningConfirm({
    title: ATTACHMENTS_ZIP_OVERWRITE_TITLE,
    message: attachmentsZipOverwriteMessage,
    confirmLabel: 'Overwrite',
    confirmDestructive: true,
  });
  return { confirmOverwrite: confirm, overwriteDialog: dialog };
}

