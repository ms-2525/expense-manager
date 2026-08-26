/**
 * Read-only attachments strip + fullscreen (transaction detail).
 * No delete. Rename on preview persists immediately. Missing → File not found.
 */

import { useCallback, useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import type { PlanTier } from '@/domain/attachments';
import {
  listAttachmentsForTransaction,
  openAppDatabase,
  updateAttachmentOriginalFilename,
} from '@/storage/local';
import { AttachmentFullscreen } from '@/ui/attachments/AttachmentFullscreen';
import { AttachmentStrip } from '@/ui/attachments/AttachmentStrip';
import { useAttachmentRename } from '@/ui/attachments/useAttachmentRename';
import {
  toAttachmentDraftItems,
  type AttachmentListItem,
} from '@/ui/attachments/toAttachmentDraftItems';
import { FieldLabel } from '@/ui/components/FieldLabel';
import { useNoticeDialog } from '@/ui/hooks/useNoticeDialog';
import { space } from '@/ui/theme/tokens';

export type { AttachmentListItem, AttachmentListSourceRow } from '@/ui/attachments/toAttachmentDraftItems';

type AttachmentReadSectionProps = {
  userId: string;
  transactionId: string;
  planTier?: PlanTier;
  /** Drop outer margin when parent group owns spacing. */
  dense?: boolean;
};

export function AttachmentReadSection({
  userId,
  transactionId,
  planTier = 'subscribed',
  dense = false,
}: AttachmentReadSectionProps) {
  const [items, setItems] = useState<AttachmentListItem[]>([]);
  const [viewer, setViewer] = useState<AttachmentListItem | null>(null);
  const { showError, noticeDialog } = useNoticeDialog();

  const { overlay: renameOverlay, openRename } = useAttachmentRename(
    async (id, filename) => {
      try {
        const db = await openAppDatabase();
        await updateAttachmentOriginalFilename(db, userId, id, filename);
        setItems((prev) =>
          prev.map((item) =>
            item.id === id ? { ...item, originalFilename: filename } : item,
          ),
        );
        setViewer((prev) =>
          prev && prev.id === id
            ? { ...prev, originalFilename: filename }
            : prev,
        );
      } catch (e) {
        showError('Could not rename file', e);
        throw e;
      }
    },
  );

  const reload = useCallback(async () => {
    const db = await openAppDatabase();
    const rows = await listAttachmentsForTransaction(
      db,
      userId,
      transactionId,
    );
    setItems(await toAttachmentDraftItems(rows));
  }, [userId, transactionId]);

  useEffect(() => {
    void reload();
  }, [reload]);

  if (items.length === 0) return null;

  return (
    <View style={[styles.wrap, dense && styles.wrapDense]}>
      <FieldLabel label="Attachments" />
      <AttachmentStrip
        items={items}
        removable={false}
        onPressItem={(item) => {
          const full = items.find((i) => i.id === item.id) ?? null;
          setViewer(full);
        }}
      />
      <AttachmentFullscreen
        visible={viewer != null}
        item={
          viewer
            ? {
                id: viewer.id,
                originalFilename: viewer.originalFilename,
                contentType: viewer.contentType,
                localUri: viewer.localUri,
                bytesPresent: viewer.bytesPresent,
              }
            : null
        }
        context="detail"
        planTier={planTier}
        onClose={() => setViewer(null)}
        onRename={openRename}
      />
      {renameOverlay}
      {noticeDialog}
    </View>
  );
}

const styles = StyleSheet.create({
  /** No gap — FieldLabel.marginBottom is the only title→control spacing. */
  wrap: {
    marginBottom: space[16],
  },
  wrapDense: {
    marginBottom: 0,
  },
});
