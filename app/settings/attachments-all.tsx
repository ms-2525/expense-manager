/**
 * All attachments index — count + size cards, sort dropdown, open fullscreen.
 */

import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import {
  attachmentAggregates,
  attachmentParentLabel,
  sortAttachments,
  type AttachmentSortKey,
} from '@/domain/attachments';
import {
  absoluteAttachmentUri,
  attachmentBytesExist,
  listAllAccountNoteAttachments,
  listAllAttachments,
  listAccountNoteAttachmentLabels,
  openAppDatabase,
} from '@/storage/local';
import { useDataMode } from '@/storage/mode/DataModeContext';
import { AttachmentFullscreen } from '@/ui/attachments/AttachmentFullscreen';
import { AppPressable } from '@/ui/components/AppPressable';
import { FieldLabel } from '@/ui/components/FieldLabel';
import { Screen } from '@/ui/components/Screen';
import { SelectField, type SelectOption } from '@/ui/components/SelectField';
import {
  colors,
  fonts,
  fontSize,
  radii,
  space,
} from '@/ui/theme/tokens';

type Row = {
  id: string;
  originalFilename: string;
  contentType: string | null;
  byteSize: number;
  localUri: string;
  linkedToLabel: string;
  bytesPresent: boolean;
};

const SORT_OPTIONS: SelectOption[] = [
  { value: 'name_asc', label: 'Name A→Z' },
  { value: 'name_desc', label: 'Name Z→A' },
  { value: 'extension_asc', label: 'Extension A→Z' },
  { value: 'extension_desc', label: 'Extension Z→A' },
  { value: 'size_desc', label: 'Size (largest)' },
  { value: 'size_asc', label: 'Size (smallest)' },
  { value: 'linked_to_asc', label: 'Linked to ↑' },
  { value: 'linked_to_desc', label: 'Linked to ↓' },
];

export default function AttachmentsAllScreen() {
  const { userId } = useDataMode();
  const [loading, setLoading] = useState(true);
  const [rows, setRows] = useState<Row[]>([]);
  const [sortKey, setSortKey] = useState<AttachmentSortKey>('name_asc');
  const [viewer, setViewer] = useState<Row | null>(null);

  const reload = useCallback(async () => {
    if (!userId) return;
    setLoading(true);
    try {
      const db = await openAppDatabase();
      const [attachments, noteAttachments, noteLabels] = await Promise.all([
        listAllAttachments(db, userId),
        listAllAccountNoteAttachments(db, userId),
        listAccountNoteAttachmentLabels(db, userId),
      ]);
      const next: Row[] = [];
      for (const a of attachments) {
        const tx = await db.getFirstAsync<{ display_id: string }>(
          `SELECT display_id FROM transactions WHERE id = ? AND user_id = ?`,
          a.transactionId,
          userId,
        );
        const present = await attachmentBytesExist(a.storageKey);
        next.push({
          id: a.id,
          originalFilename: a.originalFilename,
          contentType: a.contentType,
          byteSize: present ? a.byteSize : a.byteSize,
          localUri: absoluteAttachmentUri(a.storageKey),
          linkedToLabel: attachmentParentLabel(
            'transaction',
            tx?.display_id,
          ),
          bytesPresent: present,
        });
      }
      for (const a of noteAttachments) {
        const accountName = noteLabels.get(a.id) ?? 'Account';
        const present = await attachmentBytesExist(a.storageKey);
        next.push({
          id: a.id,
          originalFilename: a.originalFilename,
          contentType: a.contentType,
          byteSize: a.byteSize,
          localUri: absoluteAttachmentUri(a.storageKey),
          linkedToLabel: attachmentParentLabel(
            'account_note',
            accountName,
          ),
          bytesPresent: present,
        });
      }
      setRows(next);
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    void reload();
  }, [reload]);

  const sorted = useMemo(
    () => sortAttachments(rows, sortKey),
    [rows, sortKey],
  );

  const aggregates = useMemo(
    () =>
      attachmentAggregates(
        rows.map((r) => ({
          byteSize: r.byteSize,
          bytesPresent: r.bytesPresent,
        })),
      ),
    [rows],
  );

  if (loading) {
    return (
      <Screen>
        <View style={styles.center}>
          <ActivityIndicator color={colors.primary} />
        </View>
      </Screen>
    );
  }

  return (
    <Screen edges={['bottom', 'left', 'right']}>
      <View style={styles.pad}>
        <View style={styles.cards}>
          <View style={styles.card}>
            <FieldLabel label="Count" />
            <Text style={styles.stat}>{aggregates.count}</Text>
          </View>
          <View style={styles.card}>
            <FieldLabel label="Total size" />
            <Text style={styles.stat}>{formatBytes(aggregates.totalBytes)}</Text>
          </View>
        </View>

        <SelectField
          label="Sort"
          options={SORT_OPTIONS}
          value={sortKey}
          onChange={(v) => setSortKey((v as AttachmentSortKey) ?? 'name_asc')}
        />

        <FlatList
          data={sorted}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.list}
          ListEmptyComponent={
            <Text style={styles.empty}>No attachments yet.</Text>
          }
          renderItem={({ item }) => (
            <AppPressable
              accessibilityRole="button"
              accessibilityLabel={item.originalFilename}
              onPress={() => setViewer(item)}
              style={styles.row}
            >
              <View style={styles.rowText}>
                <Text style={styles.rowTitle} numberOfLines={1}>
                  {item.originalFilename}
                  {!item.bytesPresent ? ' (missing)' : ''}
                </Text>
                <Text style={styles.rowSub}>
                  {item.linkedToLabel} · {formatBytes(item.byteSize)}
                </Text>
              </View>
            </AppPressable>
          )}
        />
      </View>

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
        context="index"
        planTier="subscribed"
        onClose={() => setViewer(null)}
      />
    </Screen>
  );
}

function formatBytes(n: number): string {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / (1024 * 1024)).toFixed(1)} MB`;
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  pad: { flex: 1, paddingTop: space[8], paddingHorizontal: space[4] },
  cards: {
    flexDirection: 'row',
    gap: space[10],
    paddingHorizontal: space[12],
    marginBottom: space[12],
  },
  card: {
    flex: 1,
    padding: space[12],
    borderRadius: radii.md,
    borderWidth: 1.5,
    borderColor: colors.fieldBorder,
    backgroundColor: colors.surface,
  },
  stat: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.xl,
    color: colors.textPrimary,
    marginTop: space[4],
  },
  list: { paddingHorizontal: space[12], paddingBottom: space[32], gap: space[8] },
  row: {
    minHeight: 56,
    borderRadius: radii.md,
    borderWidth: 1.5,
    borderColor: colors.fieldBorder,
    backgroundColor: colors.surface,
    paddingHorizontal: space[12],
    paddingVertical: space[10],
    justifyContent: 'center',
  },
  rowText: { gap: 2 },
  rowTitle: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.body,
    color: colors.textPrimary,
  },
  rowSub: {
    fontFamily: fonts.medium,
    fontSize: fontSize.sm,
    color: colors.textMuted,
  },
  empty: {
    fontFamily: fonts.medium,
    fontSize: fontSize.body,
    color: colors.textMuted,
    textAlign: 'center',
    marginTop: space[24],
  },
});
