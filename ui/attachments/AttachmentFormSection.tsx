/**
 * End-of-form Attachments section (PRD-attachments / A02).
 * Controlled draft — parent owns state (single source of truth for Save).
 */

import { useEffect, useRef, useState, type MutableRefObject } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

import {
  canMutateAttachments,
  MAX_ATTACHMENTS_PER_TRANSACTION,
  type AttachmentDraftItem,
  type PlanTier,
} from '@/domain/attachments';
import { absoluteAttachmentUri } from '@/storage/local/attachments';
import { discardAttachmentDraftTemps } from '@/storage/local/commitAttachmentDraft';
import { AttachSourceSheet } from '@/ui/attachments/AttachSourceSheet';
import { AttachmentStrip } from '@/ui/attachments/AttachmentStrip';
import {
  prepareAttachmentFromSource,
  type AttachSource,
} from '@/ui/attachments/prepareAttachment';
import { ClosedAffordanceField } from '@/ui/components/ClosedAffordanceField';
import { FieldAffordanceWell } from '@/ui/components/FieldAffordanceWell';
import { FieldLabel } from '@/ui/components/FieldLabel';
import { pickerSheetStyles } from '@/ui/components/pickerSheetStyles';
import { colors, space } from '@/ui/theme/tokens';

export type AttachmentFormSectionProps = {
  draft: AttachmentDraftItem[];
  onChange: (draft: AttachmentDraftItem[]) => void;
  disabled?: boolean;
  onError: (message: string) => void;
  onOpenItem?: (item: AttachmentDraftItem) => void;
  planTier?: PlanTier;
  /**
   * When true, unmount must not delete temp files (Save already promoted them).
   */
  committedRef?: MutableRefObject<boolean>;
  /** Drop outer margin when parent group owns spacing. */
  dense?: boolean;
};

export function AttachmentFormSection({
  draft,
  onChange,
  disabled = false,
  onError,
  onOpenItem,
  planTier = 'subscribed',
  committedRef,
  dense = false,
}: AttachmentFormSectionProps) {
  const [sheetOpen, setSheetOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const draftRef = useRef(draft);
  draftRef.current = draft;

  useEffect(() => {
    return () => {
      if (committedRef?.current) return;
      void discardAttachmentDraftTemps(draftRef.current);
    };
  }, [committedRef]);

  const canMutate = canMutateAttachments(planTier);
  const activeCount = draft.filter((d) => !d.pendingRemove).length;
  const atCap = activeCount >= MAX_ATTACHMENTS_PER_TRANSACTION;

  async function handleSelect(source: AttachSource) {
    if (!canMutate) {
      onError('Subscribe to add or remove attachments.');
      return;
    }
    setBusy(true);
    try {
      const result = await prepareAttachmentFromSource(source, draftRef.current);
      if (!result.ok) {
        if (result.canceled) return;
        if (result.message) onError(result.message);
        return;
      }
      onChange([...draftRef.current, result.item]);
    } finally {
      setBusy(false);
    }
  }

  function handleRemove(id: string) {
    if (!canMutate) {
      onError('Subscribe to add or remove attachments.');
      return;
    }
    const current = draftRef.current;
    const item = current.find((d) => d.id === id);
    if (!item) return;
    if (item.origin === 'new') {
      void discardAttachmentDraftTemps([item]);
      onChange(current.filter((d) => d.id !== id));
      return;
    }
    onChange(
      current.map((d) =>
        d.id === id ? { ...d, pendingRemove: true } : d,
      ),
    );
  }

  return (
    <View style={[styles.wrap, dense && styles.wrapDense]}>
      {/* Title→control gap is FieldLabel.marginBottom only — no parent gap. */}
      <FieldLabel label="Attachments" />
      <View style={styles.controls}>
        <AttachmentStrip
          items={draft}
          removable
          disabled={disabled || busy}
          onRemove={handleRemove}
          onPressItem={onOpenItem}
        />
        <ClosedAffordanceField
          accessibilityLabel="Attach file"
          disabled={disabled || busy || atCap || !canMutate}
          onPress={() => {
            if (!canMutate) {
              onError('Subscribe to add or remove attachments.');
              return;
            }
            setSheetOpen(true);
          }}
        >
          <FieldAffordanceWell icon="document-attach-outline" side="left" />
          <View style={pickerSheetStyles.closedValue}>
            {busy ? (
              <ActivityIndicator color={colors.textPrimary} />
            ) : (
              <Text
                style={[
                  pickerSheetStyles.closedValueText,
                  (!canMutate || atCap) && pickerSheetStyles.closedValueMuted,
                ]}
                numberOfLines={1}
              >
                {!canMutate
                  ? 'Subscribe to attach'
                  : atCap
                    ? `Limit ${MAX_ATTACHMENTS_PER_TRANSACTION} files`
                    : 'Attach file'}
              </Text>
            )}
          </View>
        </ClosedAffordanceField>
      </View>
      <AttachSourceSheet
        visible={sheetOpen}
        onDismiss={() => setSheetOpen(false)}
        onSelect={(source) => void handleSelect(source)}
      />
    </View>
  );
}

/** Map stored attachment rows into draft items for Edit. */
export function draftItemsFromStored(
  rows: {
    id: string;
    originalFilename: string;
    contentType: string | null;
    byteSize: number;
    storageKey: string;
  }[],
): AttachmentDraftItem[] {
  return rows.map((row) => ({
    id: row.id,
    originalFilename: row.originalFilename,
    contentType: row.contentType,
    byteSize: row.byteSize,
    localUri: absoluteAttachmentUri(row.storageKey),
    origin: 'existing' as const,
    pendingRemove: false,
  }));
}

const styles = StyleSheet.create({
  wrap: {
    marginBottom: space[16],
  },
  wrapDense: {
    marginBottom: 0,
  },
  /** Strip ↔ attach field only — not title↔control (FieldLabel owns that). */
  controls: {
    gap: space[10],
  },
});
