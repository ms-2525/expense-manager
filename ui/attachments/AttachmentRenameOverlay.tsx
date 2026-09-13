/**
 * Rename the attachment label. Extension is locked; disk path is unchanged.
 */

import { useEffect, useState } from 'react';
import { Text } from 'react-native';

import {
  applyAttachmentRename,
  filenameExtension,
  filenameStem,
} from '@/domain/attachments';
import { CenteredOverlay } from '@/ui/components/CenteredOverlay';
import { FormFooter } from '@/ui/components/formFooterStyles';
import { OverlayAutofocusField } from '@/ui/components/OverlayAutofocusField';
import { useOverlayFieldReady } from '@/ui/components/overlaySheetReady';
import { selectSheetStyles } from '@/ui/components/selectSheetStyles';

export function AttachmentRenameOverlay({
  visible,
  originalFilename,
  busy = false,
  onCancel,
  onSave,
}: {
  visible: boolean;
  originalFilename: string;
  busy?: boolean;
  onCancel: () => void;
  onSave: (filename: string) => void | Promise<void>;
}) {
  const [stem, setStem] = useState('');
  const [error, setError] = useState<string | null>(null);
  // Single-field popup: keyboard opens by itself once the sheet has landed
  // (shared gate — same for master Name, Add alias, Reversal amount).
  const fieldReady = useOverlayFieldReady(visible);
  const ext = filenameExtension(originalFilename);

  useEffect(() => {
    if (!visible) return;
    setStem(filenameStem(originalFilename));
    setError(null);
  }, [visible, originalFilename]);

  async function handleSave() {
    const result = applyAttachmentRename(originalFilename, stem);
    if (!result.ok) {
      setError(result.message);
      return;
    }
    await onSave(result.filename);
  }

  return (
    <CenteredOverlay
      visible={visible}
      onDismiss={() => {
        if (!busy) onCancel();
      }}
      bodyStyle={selectSheetStyles.sheet}
      footer={
        <FormFooter
          onCancel={onCancel}
          onSave={handleSave}
          saving={busy}
          saveDisabled={busy}
          cancelDisabled={busy}
          safeArea={false}
        />
      }
    >
      <Text style={selectSheetStyles.sheetTitle}>Rename file</Text>
      <OverlayAutofocusField
        ready={fieldReady}
        label="Name"
        value={stem}
        onChangeText={(value) => {
          setStem(value);
          if (error) setError(null);
        }}
        autoCapitalize="words"
        autoCorrect={false}
        suffix={ext ? ext.toUpperCase() : undefined}
        error={error}
        hint="Only the name in the app changes. The file type stays the same."
      />
    </CenteredOverlay>
  );
}
