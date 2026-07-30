/**
 * Settings → Masters → Categories → Subcategories (parent-scoped).
 * Route: /settings/subcategories?categoryId=…
 */

import { useLocalSearchParams, useNavigation } from 'expo-router';
import { useCallback, useLayoutEffect, useState } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';

import {
  countTransactionsUsingSubcategory,
  createSubcategory,
  deleteSubcategory,
  getCategory,
  listSubcategories,
  openAppDatabase,
  reorderSubcategories,
  sortSubcategoriesAlphabetically,
  updateSubcategory,
  type Category,
  type Subcategory,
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
  | { mode: 'edit'; row: Subcategory }
  | null;

const getId = (row: Subcategory) => row.id;

export default function SubcategoriesScreen() {
  const navigation = useNavigation();
  const { userId } = useDataMode();
  const { showNotice, showError, noticeDialog } = useNoticeDialog();
  const params = useLocalSearchParams<{ categoryId?: string }>();
  const categoryId =
    typeof params.categoryId === 'string' ? params.categoryId : '';

  const [parent, setParent] = useState<Category | null>(null);
  const [editor, setEditor] = useState<EditorState>(null);
  const [editName, setEditName] = useState('');
  const [pendingDelete, setPendingDelete] = useState<{
    row: Subcategory;
    txnCount: number;
  } | null>(null);

  useLayoutEffect(() => {
    navigation.setOptions({
      title: parent ? `${parent.name} · Subs` : 'Subcategories',
    });
  }, [navigation, parent]);

  const fetchRows = useCallback(
    async (db: Parameters<typeof getCategory>[0], uid: string) => {
      if (!categoryId) {
        setParent(null);
        throw new Error(
          'Missing category. Open subcategories from a category.',
        );
      }
      const cat = await getCategory(db, uid, categoryId);
      if (!cat) {
        setParent(null);
        throw new Error('Category not found.');
      }
      setParent(cat);
      if (cat.isSystem) {
        throw new Error('Others cannot have subcategories.');
      }
      return listSubcategories(db, uid, categoryId);
    },
    [categoryId],
  );

  const sortAlphabetically = useCallback(
    async (
      db: Parameters<typeof sortSubcategoriesAlphabetically>[0],
      uid: string,
      direction: 'asc' | 'desc',
    ) => {
      if (!categoryId) return [];
      return sortSubcategoriesAlphabetically(db, uid, categoryId, direction);
    },
    [categoryId],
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
  } = useManageSortableList<Subcategory>({
    userId,
    getId,
    fetchRows,
    reorder: reorderSubcategories,
    sortAlphabetically,
    loadErrorFallback: 'Could not load subcategories.',
  });

  const openCreate = useCallback(() => {
    setEditName('');
    setEditor({ mode: 'create' });
  }, []);

  const openEdit = useCallback((row: Subcategory) => {
    setEditName(row.name);
    setEditor({ mode: 'edit', row });
  }, []);

  async function saveEditor() {
    if (!userId || !categoryId || !editor) return;
    const name = editName.trim();
    if (!name) {
      showNotice('Name required', 'Enter a subcategory name.');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const db = await openAppDatabase();
      if (editor.mode === 'create') {
        await createSubcategory(db, userId, categoryId, { name });
      } else {
        await updateSubcategory(db, userId, editor.row.id, { name });
      }
      setEditor(null);
      await load();
    } catch (e) {
      showError('Could not save', e);
    } finally {
      setBusy(false);
    }
  }

  async function openDeleteWarning(row: Subcategory) {
    if (!userId || busy) return;
    setBusy(true);
    try {
      const db = await openAppDatabase();
      const txnCount = await countTransactionsUsingSubcategory(
        db,
        userId,
        row.id,
      );
      setPendingDelete({ row, txnCount });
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
      await deleteSubcategory(db, userId, pendingDelete.row.id);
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
        { label: 'Subcategory', value: pendingDelete.row.name },
        {
          label: 'Transactions',
          value:
            pendingDelete.txnCount === 0
              ? 'None'
              : `${pendingDelete.txnCount} will clear subcategory`,
        },
      ]
    : undefined;

  // Lock toolbar/list only when parent is unusable — not on transient reorder errors.
  const locked = !categoryId || parent?.isSystem === true;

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
      {!locked ? (
        <ManageListToolbar
          busy={busy}
          addAccessibilityLabel="Add subcategory"
          onAz={() => void runAz('asc')}
          onZa={() => void runAz('desc')}
          onAdd={() => {
            if (!busy) openCreate();
          }}
        />
      ) : null}
      <Text style={styles.hint}>
        {parent
          ? `Subcategories of “${parent.name}” only. Order is within this parent.`
          : 'Category-specific subcategories.'}
      </Text>
      {error ? <Text style={styles.error}>{error}</Text> : null}

      {!locked ? (
        <ManageSortableList
          data={rows}
          keyExtractor={getId}
          busy={busy}
          onDragEnd={onDragEnd}
          onPressItem={openEdit}
          rowChrome={() => 'custom'}
          empty={
            <Text style={styles.empty}>
              No subcategories yet. Tap + to add one under this category.
            </Text>
          }
          renderBody={(item) => (
            <>
              <ManageRowTitle title={item.name} />
              <ManageOriginChip label="Under parent" variant="custom" />
            </>
          )}
        />
      ) : null}

      <MasterEditorModal
        visible={editor != null}
        title={
          editor?.mode === 'edit' ? 'Edit subcategory' : 'New subcategory'
        }
        name={editName}
        onChangeName={setEditName}
        namePlaceholder="e.g. Groceries"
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
        title="Delete this subcategory?"
        message={
          pendingDelete
            ? pendingDelete.txnCount === 0
              ? `Remove “${pendingDelete.row.name}”?`
              : `Remove “${pendingDelete.row.name}”? Transactions will clear this subcategory.`
            : ''
        }
        details={deleteDetails}
        footnote="This cannot be undone."
        cancelLabel="Keep subcategory"
        confirmLabel="Delete subcategory"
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
