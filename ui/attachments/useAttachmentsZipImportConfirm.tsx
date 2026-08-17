import {
  ATTACHMENTS_ZIP_IMPORT_CONFIRM,
  ATTACHMENTS_ZIP_IMPORT_TITLE,
  attachmentsZipImportMessage,
} from './attachmentsZipImportCopy';
import { useCountWarningConfirm } from './useCountWarningConfirm';

export function useAttachmentsZipImportConfirm() {
  const { confirm, dialog } = useCountWarningConfirm({
    title: ATTACHMENTS_ZIP_IMPORT_TITLE,
    message: attachmentsZipImportMessage,
    confirmLabel: ATTACHMENTS_ZIP_IMPORT_CONFIRM,
  });
  return { confirmImport: confirm, importDialog: dialog };
}

