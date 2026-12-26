/**
 * All attachments index host — Settings → Backup & Restore → All attachments.
 */

import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useMemo, useRef, useState } from 'react';
import { FlatList, StyleSheet, Text, View } from 'react-native';

import {
  DEFAULT_AMOUNT_DISPLAY_FORMAT,
  type AmountDisplayFormat,
} from '@/domain/money';
import {
  attachmentAggregates,
  attachmentParentLabel,
  formatAttachmentBytes,
  sortAttachments,
  type AttachmentParentKind,
  type AttachmentSortKey,
} from '@/domain/attachments';
import {
  listAllBillTrackerNoteAttachments,
  listBillTrackerNoteAttachmentLabels,
  updateBillTrackerNoteAttachmentOriginalFilename,
} from '@/features/billTracker';
import {
  absoluteAttachmentUri,
  attachmentBytesExist,
  listAllAccountNoteAttachments,
  listAllAttachments,
  listAccountNoteAttachmentLabels,
  listTransactionAttachmentLabels,
  openAppDatabase,
  getUserProfile,
  updateAccountNoteAttachmentOriginalFilename,
  updateAttachmentOriginalFilename,
} from '@/storage/local';
import { useDataMode } from '@/storage/mode/DataModeContext';
import { AttachmentsAllListRow } from '@/ui/attachments/AttachmentsAllListRow';
import { AttachmentFullscreen } from '@/ui/attachments/AttachmentFullscreen';
import { attachmentParentHref } from '@/ui/attachments/attachmentParentHref';
import { useAttachmentRename } from '@/ui/attachments/useAttachmentRename';
import {
  attachmentsAllFilterEmptyCopy,
  filterAttachmentsAll,
  selectAttachmentsAllFilter,
  type AttachmentsAllFilterKey,
} from '@/ui/attachments/attachmentsAllFilter';
import {
  attachmentsAllLoadErrorMessage,
  attachmentsAllPaint,
} from '@/ui/attachments/attachmentsAllPaint';
import { CountSplitCard } from '@/ui/components/CountCell';
import { EmptyState } from '@/ui/components/EmptyState';
import { LoadErrorState } from '@/ui/components/LoadErrorState';
import { Screen } from '@/ui/components/Screen';
import { SelectField, type SelectOption } from '@/ui/components/SelectField';
import { LoadingSpinner } from '@/ui/components/LoadingSpinner';
import { Toggle } from '@/ui/components/Toggle';
import { useNoticeDialog } from '@/ui/hooks/useNoticeDialog';
import { useSoftRefreshLoading } from '@/ui/hooks/useSoftRefreshLoading';
import { colors, fonts, fontSize, layout, space } from '@/ui/theme/tokens';

type Row = {
  id: string;
  originalFilename: string;
  contentType: string | null;
  byteSize: number;
  localUri: string;
  linkedToLabel: string;
  parentKind: AttachmentParentKind;
  parentId: string | null;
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

export function AttachmentsAllScreen() {
  const router = useRouter();
  const { userId } = useDataMode();
  const { showError, noticeDialog } = useNoticeDialog();
  const { loading, setLoading, beginSoftLoad, markSoftPainted } =
    useSoftRefreshLoading(true);
  const [error, setError] = useState<string | null>(null);
  const [rows, setRows] = useState<Row[]>([]);
  const [sortKey, setSortKey] = useState<AttachmentSortKey>('name_asc');
  const [filterKey, setFilterKey] =
    useState<AttachmentsAllFilterKey>('all');
  const [wrapFullName, setWrapFullName] = useState(false);
  const [amountDisplayFormat, setAmountDisplayFormat] =
    useState<AmountDisplayFormat>(DEFAULT_AMOUNT_DISPLAY_FORMAT);
  const [viewer, setViewer] = useState<Row | null>(null);
  const rowsRef = useRef(rows);
  rowsRef.current = rows;

  const { overlay: renameOverlay, openRename } = useAttachmentRename(
    async (id, filename) => {
      if (!userId) return;
      const row = rowsRef.current.find((r) => r.id === id);
      if (!row) return;
      try {
        const db = await openAppDatabase();
        if (row.parentKind === 'transaction') {
          await updateAttachmentOriginalFilename(db, userId, id, filename);
        } else if (row.parentKind === 'bill_tracker_note') {
          await updateBillTrackerNoteAttachmentOriginalFilename(
            db,
            userId,
            id,
            filename,
          );
        } else {
          await updateAccountNoteAttachmentOriginalFilename(
            db,
            userId,
            id,
            filename,
          );
        }
        setRows((prev) =>
          prev.map((r) =>
            r.id === id ? { ...r, originalFilename: filename } : r,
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
    if (!userId) return;
    beginSoftLoad(userId);
    setError(null);
    try {
      const db = await openAppDatabase();
      const [
        attachments,
        noteAttachments,
        noteLabels,
        txLabels,
        trackerNoteAttachments,
        trackerNoteLabels,
        profile,
      ] = await Promise.all([
        listAllAttachments(db, userId),
        listAllAccountNoteAttachments(db, userId),
        listAccountNoteAttachmentLabels(db, userId),
        listTransactionAttachmentLabels(db, userId),
        listAllBillTrackerNoteAttachments(db, userId),
        listBillTrackerNoteAttachmentLabels(db, userId),
        getUserProfile(db, userId),
      ]);
      if (profile) setAmountDisplayFormat(profile.amountDisplayFormat);
      const next: Row[] = [];
      for (const a of attachments) {
        const tx = txLabels.get(a.id);
        const present = await attachmentBytesExist(a.storageKey);
        next.push({
          id: a.id,
          originalFilename: a.originalFilename,
          contentType: a.contentType,
          byteSize: a.byteSize,
          localUri: absoluteAttachmentUri(a.storageKey),
          linkedToLabel: attachmentParentLabel(
            'transaction',
            tx?.displayId,
          ),
          parentKind: 'transaction',
          parentId: tx?.transactionId ?? null,
          bytesPresent: present,
        });
      }
      for (const a of noteAttachments) {
        const noteParent = noteLabels.get(a.id);
        const present = await attachmentBytesExist(a.storageKey);
        next.push({
          id: a.id,
          originalFilename: a.originalFilename,
          contentType: a.contentType,
          byteSize: a.byteSize,
          localUri: absoluteAttachmentUri(a.storageKey),
          linkedToLabel: attachmentParentLabel(
            'account_note',
            noteParent?.accountName,
          ),
          parentKind: 'account_note',
          parentId: noteParent?.accountId ?? null,
          bytesPresent: present,
        });
      }
      for (const a of trackerNoteAttachments) {
        const parent = trackerNoteLabels.get(a.id);
        const present = await attachmentBytesExist(a.storageKey);
        next.push({
          id: a.id,
          originalFilename: a.originalFilename,
          contentType: a.contentType,
          byteSize: a.byteSize,
          localUri: absoluteAttachmentUri(a.storageKey),
          linkedToLabel: attachmentParentLabel(
            'bill_tracker_note',
            parent?.trackerName,
          ),
          parentKind: 'bill_tracker_note',
          parentId: parent?.trackerId ?? null,
          bytesPresent: present,
        });
      }
      setRows(next);
      markSoftPainted(userId);
    } catch (e) {
      const message = attachmentsAllLoadErrorMessage(e);
      setError(message);
      showError('Could not load attachments', e, message);
    } finally {
      setLoading(false);
    }
  }, [userId, showError, beginSoftLoad, markSoftPainted, setLoading]);

  useFocusEffect(
    useCallback(() => {
      void reload();
    }, [reload]),
  );

  const sorted = useMemo(
    () => sortAttachments(filterAttachmentsAll(rows, filterKey), sortKey),
    [rows, filterKey, sortKey],
  );

  const aggregates = useMemo(
    () =>
      attachmentAggregates(
        rows.map((r) => ({
          byteSize: r.byteSize,
          bytesPresent: r.bytesPresent,
          parentKind: r.parentKind,
          parentId: r.parentId,
        })),
      ),
    [rows],
  );

  const filterEmpty = attachmentsAllFilterEmptyCopy(filterKey);

  const onFilterCard = useCallback((next: AttachmentsAllFilterKey) => {
    setFilterKey((current) => selectAttachmentsAllFilter(current, next));
  }, []);

  const paint = attachmentsAllPaint({
    loading,
    error,
    rowCount: rows.length,
  });

  if (paint === 'loading') {
    return (
      <Screen>
        <View style={styles.center}>
          <LoadingSpinner />
        </View>
        {noticeDialog}
      </Screen>
    );
  }

  if (paint === 'error') {
    return (
      <Screen edges={['bottom', 'left', 'right']}>
        <View style={styles.errorWrap}>
          <LoadErrorState
            title="Could not load attachments"
            body={error ?? 'Could not load attachments.'}
            onRetry={() => void reload()}
          />
        </View>
        {noticeDialog}
      </Screen>
    );
  }

  return (
    <Screen edges={['bottom', 'left', 'right']}>
      <FlatList
        style={styles.listFill}
        showsVerticalScrollIndicator={false}
        overScrollMode="never"
        data={sorted}
        keyExtractor={(item) => item.id}
        extraData={`${wrapFullName}:${filterKey}:${sortKey}`}
        contentContainerStyle={styles.list}
        ListHeaderComponent={
          <View style={styles.header}>
            {error ? <Text style={styles.error}>{error}</Text> : null}
            <View style={styles.toggleRow}>
              <Text style={styles.toggleLabel}>Full file names</Text>
              <Toggle value={wrapFullName} onValueChange={setWrapFullName} />
            </View>
            <View style={styles.cards}>
              <CountSplitCard
                selected={filterKey === 'all'}
                amountDisplayFormat={amountDisplayFormat}
                onPress={() => onFilterCard('all')}
                accessibilityLabel={
                  filterKey === 'all'
                    ? `All attachments, ${aggregates.transactionCount} transactions, ${aggregates.count} files`
                    : `Show all attachments, ${aggregates.transactionCount} transactions, ${aggregates.count} files`
                }
                items={[
                  {
                    n: aggregates.transactionCount,
                    label: 'Transactions',
                  },
                  { n: aggregates.count, label: 'Files' },
                ]}
              />
              <CountSplitCard
                tone="ok"
                selected={filterKey === 'present'}
                amountDisplayFormat={amountDisplayFormat}
                onPress={() => onFilterCard('present')}
                accessibilityLabel={
                  filterKey === 'present'
                    ? `Found, ${aggregates.foundCount} files, filter on, tap to show all`
                    : `Found, ${aggregates.foundCount} files, show files on this phone`
                }
                items={[
                  {
                    n: aggregates.foundCount,
                    label: 'Found',
                    tone: 'ok',
                  },
                  {
                    n: aggregates.foundTransactionCount,
                    label: 'Transactions',
                  },
                  {
                    n: formatAttachmentBytes(aggregates.totalBytes),
                    label: 'Total size',
                  },
                ]}
              />
              <CountSplitCard
                tone="warn"
                selected={filterKey === 'missing'}
                amountDisplayFormat={amountDisplayFormat}
                onPress={() => onFilterCard('missing')}
                accessibilityLabel={
                  filterKey === 'missing'
                    ? `Not found, ${aggregates.notFoundCount} files, filter on, tap to show all`
                    : `Not found, ${aggregates.notFoundCount} files, show missing files`
                }
                items={[
                  {
                    n: aggregates.notFoundCount,
                    label: 'Not found',
                    tone: 'warn',
                  },
                  {
                    n: aggregates.notFoundTransactionCount,
                    label: 'Transactions',
                  },
                ]}
              />
            </View>
            <SelectField
              label="Sort"
              options={SORT_OPTIONS}
              value={sortKey}
              onChange={(v) =>
                setSortKey((v as AttachmentSortKey) ?? 'name_asc')
              }
            />
          </View>
        }
        ListEmptyComponent={
          rows.length === 0 ? (
            <EmptyState
              icon="document-attach-outline"
              title="No attachments yet"
              body="Files you add on a transaction or account note show up here."
            />
          ) : (
            <EmptyState
              icon="filter-outline"
              title={filterEmpty.title}
              body={filterEmpty.body}
            />
          )
        }
        renderItem={({ item }) => (
          <AttachmentsAllListRow
            item={item}
            wrapFullName={wrapFullName}
            onOpenFile={() => setViewer(item)}
            onOpenParent={() => {
              if (!item.parentId) return;
              router.push(
                attachmentParentHref(item.parentKind, item.parentId),
              );
            }}
          />
        )}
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
        context="index"
        planTier="subscribed"
        onClose={() => setViewer(null)}
        onRename={openRename}
      />
      {renameOverlay}
      {noticeDialog}
    </Screen>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space[12],
    marginBottom: space[12],
    minHeight: 30,
  },
  toggleLabel: {
    flex: 1,
    fontFamily: fonts.semibold,
    fontSize: fontSize.body,
    color: colors.textPrimary,
  },
  header: { marginBottom: space[4] },
  error: {
    fontFamily: fonts.medium,
    fontSize: fontSize.sm,
    color: colors.moneyNegative,
    marginBottom: space[8],
  },
  cards: {
    gap: space[8],
    marginBottom: space[8],
  },
  listFill: { flex: 1 },
  list: { paddingTop: space[8], paddingBottom: layout.screenBottomPadding, gap: space[8] },
  errorWrap: {
    flex: 1,
    justifyContent: 'center',
    width: '100%',
  },
});
