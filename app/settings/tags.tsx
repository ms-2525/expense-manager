/**
 * Settings → Masters → Tags (PRD §12.3 / §12.9).
 */

import { useCallback, useState } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';

import {
  countTransactionTagsUsingTag,
  createTag,
  deleteTag,
  listTags,
  openAppDatabase,
  reorderTags,
  sortTagsAlphabetically,
  updateTag,
  type Tag,
} from '@/storage/local';
import { useDataMode } from '@/storage/mode/DataModeContext';
import { ManageListToolbar } from '@/ui/components/ManageListToolbar';
import {
  ManageOriginChip,
  ManageRowTitle,
  ManageSortableList,
} from '@/ui/components/ManageSortableList';
import { manageListStyles as styles } from '@/ui/components/manageListStyles';
import { MasterEditorModal } from '@/ui/components/MasterEditorModal';
import { Screen } from '@/ui/components/Screen';
import {
  WarningDialog,
  type WarningDetail,
} from '@/ui/components/WarningDialog';
import { useManageSortableList } from '@/ui/hooks/useManageSortableList';
import { useNoticeDialog } from '@/ui/hooks/useNoticeDialog';
import { colors } from '@/ui/theme/tokens';

type EditorState =
  | { mode: 'create' }
  | { mode: 'edit'; row: Tag }
  | null;

const getId = (row: Tag) => row.id;

export default function TagsScreen() {
  const { userId } = useDataMode();
  const { showNotice, showError, noticeDialog } = useNoticeDialog();
  const [editor, setEditor] = useState<EditorState>(null);
  const [editName, setEditName] = useState('');
  const [pendingDelete, setPendingDelete] = useState<{
    row: Tag;
    linkCount: number;
  } | null>(null);

  const fetchRows = useCallback(
    (db: Parameters<typeof listTags>[0], uid: string) => listTags(db, uid),
    [],
  );

  const {
    rows,
    loading,
    busy,
    setBusy,
    error,
    setError,
    load,
    onDragEnd,
    runAz,
  } = useManageSortableList<Tag>({
    userId,
    getId,
    fetchRows,
    reorder: reorderTags,
    sortAlphabetically: sortTagsAlphabetically,
    loadErrorFallback: 'Could not load tags.',
  });

  const openCreate = useCallback(() => {
    setEditName('');
    setEditor({ mode: 'create' });
  }, []);

  const openEdit = useCallback((row: Tag) => {
    setEditName(row.name);
    setEditor({ mode: 'edit', row });
  }, []);

  async function saveEditor() {
    if (!userId || !editor) return;
    const name = editName.trim();
    if (!name) {
      showNotice('Name required', 'Enter a tag name.');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const db = await openAppDatabase();
      if (editor.mode === 'create') {
        await createTag(db, userId, { name });
      } else {
        await updateTag(db, userId, editor.row.id, { name });
      }
      setEditor(null);
      await load();
    } catch (e) {
      showError('Could not save', e);
    } finally {
      setBusy(false);
    }
  }

  async function openDeleteWarning(row: Tag) {
    if (!userId || busy) return;
    setBusy(true);
    try {
      const db = await openAppDatabase();
      const linkCount = await countTransactionTagsUsingTag(db, userId, row.id);
      setPendingDelete({ row, linkCount });
    } catch (e) {
      showError('Could not prepare delete', e);
    } finally {
      setBusy(false);
    }
  }

  async function doDelete() {
    if (!userId || !pendingDelete) return;
    setBusy(true);
    try {
      const db = await openAppDatabase();
      await deleteTag(db, userId, pendingDelete.row.id);
      setPendingDelete(null);
      setEditor(null);
      await load();
    } catch (e) {
      showError('Could not delete', e);
    } finally {
      setBusy(false);
    }
  }

  const deleteDetails: WarningDetail[] | undefined = pendingDelete
    ? [
        { label: 'Tag', value: pendingDelete.row.name },
        {
          label: 'Transaction links',
          value:
            pendingDelete.linkCount === 0
              ? 'None'
              : `${pendingDelete.linkCount} will be removed`,
        },
      ]
    : undefined;

  if (loading) {
    return (
      <Screen edges={['left', 'right', 'bottom']}>
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      </Screen>
    );
  }

  return (
    <Screen edges={['left', 'right', 'bottom']} contentStyle={styles.body}>
      <ManageListToolbar
        busy={busy}
        addAccessibilityLabel="Add tag"
        onAz={() => void runAz('asc')}
        onZa={() => void runAz('desc')}
        onAdd={() => {
          if (!busy) openCreate();
        }}
      />
      <Text style={styles.hint}>
        Drag ☰ to reorder. Tags appear as overflow pills on transactions later.
      </Text>
      {error ? <Text style={styles.error}>{error}</Text> : null}

      <ManageSortableList
        data={rows}
        keyExtractor={getId}
        busy={busy}
        onDragEnd={onDragEnd}
        onPressItem={openEdit}
        rowChrome={() => 'custom'}
        empty={
          <Text style={styles.empty}>
            No tags yet. Tap + to add your first tag.
          </Text>
        }
        renderBody={(item) => (
          <>
            <ManageRowTitle title={item.name} />
            <ManageOriginChip label="Global" variant="custom" />
          </>
        )}
      />

      <MasterEditorModal
        visible={editor != null}
        title={editor?.mode === 'edit' ? 'Edit tag' : 'New tag'}
        name={editName}
        onChangeName={setEditName}
        namePlaceholder="e.g. Personal"
        busy={busy}
        showDelete={editor?.mode === 'edit'}
        onCancel={() => setEditor(null)}
        onSave={() => void saveEditor()}
        onDelete={
          editor?.mode === 'edit'
            ? () => void openDeleteWarning(editor.row)
            : undefined
        }
      />

      <WarningDialog
        visible={pendingDelete != null}
        tone="danger"
        title="Delete this tag?"
        message={
          pendingDelete
            ? pendingDelete.linkCount === 0
              ? `Remove “${pendingDelete.row.name}”?`
              : `Remove “${pendingDelete.row.name}”? It will be unlinked from transactions.`
            : ''
        }
        details={deleteDetails}
        footnote="This cannot be undone."
        cancelLabel="Keep tag"
        confirmLabel="Delete tag"
        confirmDestructive
        loading={busy}
        onCancel={() => {
          if (!busy) setPendingDelete(null);
        }}
        onConfirm={() => void doDelete()}
      />

      {noticeDialog}
    </Screen>
  );
}
