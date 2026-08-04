/**
 * Read-only attachments strip + fullscreen (detail / All attachments).
 * No delete. Missing placeholders open File not found hint.
 */

import { useCallback, useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import type {
  AttachmentDraftItem,
  PlanTier,
} from '@/domain/attachments';
import {
  absoluteAttachmentUri,
  attachmentBytesExist,
  listAttachmentsForTransaction,
  openAppDatabase,
} from '@/storage/local';
import { AttachmentFullscreen } from '@/ui/attachments/AttachmentFullscreen';
import { AttachmentStrip } from '@/ui/attachments/AttachmentStrip';
import { FieldLabel } from '@/ui/components/FieldLabel';
import { space } from '@/ui/theme/tokens';

export type AttachmentListItem = AttachmentDraftItem & {
  bytesPresent: boolean;
};

/** Minimal row shape for txn or account-note attachments. */
export type AttachmentListSourceRow = {
  id: string;
  originalFilename: string;
  contentType: string | null;
  byteSize: number;
  storageKey: string;
};

export async function toListItems(
  rows: readonly AttachmentListSourceRow[],
): Promise<AttachmentListItem[]> {
  const out: AttachmentListItem[] = [];
  for (const row of rows) {
    const present = await attachmentBytesExist(row.storageKey);
    out.push({
      id: row.id,
      originalFilename: row.originalFilename,
      contentType: row.contentType,
      byteSize: row.byteSize,
      localUri: absoluteAttachmentUri(row.storageKey),
      origin: 'existing',
      pendingRemove: false,
      bytesPresent: present,
    });
  }
  return out;
}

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

  const reload = useCallback(async () => {
    const db = await openAppDatabase();
    const rows = await listAttachmentsForTransaction(
      db,
      userId,
      transactionId,
    );
    setItems(await toListItems(rows));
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
      />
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
