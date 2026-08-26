/**
 * Shared rename overlay host. Parents persist (All attachments) or patch draft (forms).
 */

import { useCallback, useState } from 'react';

import { AttachmentRenameOverlay } from '@/ui/attachments/AttachmentRenameOverlay';

export type AttachmentRenameTarget = {
  id: string;
  originalFilename: string;
};

export function useAttachmentRename(
  onApply: (id: string, filename: string) => void | Promise<void>,
) {
  const [target, setTarget] = useState<AttachmentRenameTarget | null>(null);
  const [busy, setBusy] = useState(false);

  const openRename = useCallback((item: AttachmentRenameTarget) => {
    setTarget(item);
  }, []);

  const overlay = (
    <AttachmentRenameOverlay
      visible={target != null}
      originalFilename={target?.originalFilename ?? ''}
      busy={busy}
      onCancel={() => {
        if (!busy) setTarget(null);
      }}
      onSave={async (filename) => {
        if (!target) return;
        setBusy(true);
        try {
          await onApply(target.id, filename);
          setTarget(null);
        } catch {
          // Parent already showed a notice; keep the overlay open.
        } finally {
          setBusy(false);
        }
      }}
    />
  );

  return { overlay, openRename };
}
