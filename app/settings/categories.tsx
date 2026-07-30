/**
 * Settings → Masters → Categories (PRD §12.7 / §12.9).
 * Subcategories managed under parent via nested route.
 */

import { useRouter, type Href } from 'expo-router';
import { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import type { CategoryKind } from '@/domain/masters';
import {
  countSubcategoriesByCategory,
  countSubcategoriesForCategory,
  countTransactionsUsingCategory,
  createCategory,
  deleteCategory,
  listCategories,
  openAppDatabase,
  reorderCategories,
  sortCategoriesAlphabetically,
  updateCategory,
  type Category,
} from '@/storage/local';
import { useDataMode } from '@/storage/mode/DataModeContext';
import { ManageListToolbar } from '@/ui/components/ManageListToolbar';
import {
  ManageOriginChip,
  ManageRowTitle,
  ManageSortableList,
} from '@/ui/components/ManageSortableList';
import { manageListStyles as base } from '@/ui/components/manageListStyles';
import { MasterEditorModal } from '@/ui/components/MasterEditorModal';
import { Screen } from '@/ui/components/Screen';
import { SelectField } from '@/ui/components/SelectField';
import {
  WarningDialog,
  type WarningDetail,
} from '@/ui/components/WarningDialog';
import { useManageSortableList } from '@/ui/hooks/useManageSortableList';
import { useNoticeDialog } from '@/ui/hooks/useNoticeDialog';
import { colors, fonts, fontSize, radii, space } from '@/ui/theme/tokens';

type KindFilter = 'all' | CategoryKind;

type EditorState =
  | { mode: 'create' }
  | { mode: 'edit'; row: Category }
  | null;

const KIND_OPTIONS = [
  { value: 'expense', label: 'Expense' },
  { value: 'income', label: 'Income' },
];

const getId = (row: Category) => row.id;

export default function CategoriesScreen() {
  const router = useRouter();
  const { userId } = useDataMode();
  const { showNotice, showError, noticeDialog } = useNoticeDialog();
  const [kindFilter, setKindFilter] = useState<KindFilter>('all');
  const [subCounts, setSubCounts] = useState<Map<string, number>>(
    () => new Map(),
  );
  const [editor, setEditor] = useState<EditorState>(null);
  const [editName, setEditName] = useState('');
  const [editKind, setEditKind] = useState<CategoryKind>('expense');
  const [editIcon, setEditIcon] = useState('');
  const [pendingDelete, setPendingDelete] = useState<{
    row: Category;
    txnCount: number;
    subCount: number;
  } | null>(null);

  const fetchRows = useCallback(
    async (db: Parameters<typeof listCategories>[0], uid: string) => {
      const opts =
        kindFilter === 'all' ? undefined : { kind: kindFilter as CategoryKind };
      const [list, counts] = await Promise.all([
        listCategories(db, uid, opts),
        countSubcategoriesByCategory(db, uid),
      ]);
      setSubCounts(counts);
      return list;
    },
    [kindFilter],
  );

  const sortAlphabetically = useCallback(
    async (
      db: Parameters<typeof sortCategoriesAlphabetically>[0],
      uid: string,
      direction: 'asc' | 'desc',
    ) => {
      const opts =
        kindFilter === 'all' ? undefined : { kind: kindFilter as CategoryKind };
      return sortCategoriesAlphabetically(db, uid, direction, opts);
    },
    [kindFilter],
  );

  const {
    rows,
    loading,
    setLoading,
    busy,
    setBusy,
    error,
    setError,
    load,
    onDragEnd,
    runAz,
  } = useManageSortableList<Category>({
    userId,
    getId,
    fetchRows,
    reorder: reorderCategories,
    sortAlphabetically,
    loadErrorFallback: 'Could not load categories.',
  });

  const openCreate = useCallback(() => {
    setEditName('');
    setEditKind(kindFilter === 'income' ? 'income' : 'expense');
    setEditIcon('');
    setEditor({ mode: 'create' });
  }, [kindFilter]);

  const openEdit = useCallback(
    (row: Category) => {
      if (row.isSystem) {
        showNotice(
          'System Others',
          'Others is always available for catch-all. It can be reordered but not edited, deleted, or given subcategories.',
        );
        return;
      }
      setEditName(row.name);
      setEditKind(row.kind);
      setEditIcon(row.icon ?? '');
      setEditor({ mode: 'edit', row });
    },
    [showNotice],
  );

  async function saveEditor() {
    if (!userId || !editor) return;
    if (editor.mode === 'edit' && editor.row.isSystem) {
      setEditor(null);
      return;
    }
    const name = editName.trim();
    if (!name) {
      showNotice('Name required', 'Enter a category name.');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const db = await openAppDatabase();
      const payload = {
        name,
        kind: editKind,
        icon: editIcon.trim() || null,
      };
      if (editor.mode === 'create') {
        await createCategory(db, userId, payload);
      } else {
        await updateCategory(db, userId, editor.row.id, payload);
      }
      setEditor(null);
      await load();
    } catch (e) {
      showError('Could not save', e);
    } finally {
      setBusy(false);
    }
  }

  async function openDeleteWarning(row: Category) {
    if (row.isSystem || !userId || busy) return;
    setBusy(true);
    try {
      const db = await openAppDatabase();
      const [txnCount, subCount] = await Promise.all([
        countTransactionsUsingCategory(db, userId, row.id),
        countSubcategoriesForCategory(db, userId, row.id),
      ]);
      setPendingDelete({ row, txnCount, subCount });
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
      await deleteCategory(db, userId, pendingDelete.row.id);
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
        { label: 'Category', value: pendingDelete.row.name },
        { label: 'Kind', value: pendingDelete.row.kind },
        {
          label: 'Transactions',
          value:
            pendingDelete.txnCount === 0
              ? 'None'
              : `${pendingDelete.txnCount} → Others`,
        },
        {
          label: 'Subcategories',
          value:
            pendingDelete.subCount === 0
              ? 'None'
              : `${pendingDelete.subCount} will be deleted`,
        },
      ]
    : undefined;

  if (loading) {
    return (
      <Screen edges={['left', 'right', 'bottom']}>
        <View style={base.centered}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      </Screen>
    );
  }

  return (
    <Screen edges={['left', 'right', 'bottom']} contentStyle={base.body}>
      <View style={styles.filterRow}>
        {(['all', 'expense', 'income'] as KindFilter[]).map((k) => {
          const active = kindFilter === k;
          const label =
            k === 'all' ? 'All' : k === 'expense' ? 'Expense' : 'Income';
          return (
            <Pressable
              key={k}
              onPress={() => {
                setLoading(true);
                setKindFilter(k);
              }}
              style={[styles.filterChip, active && styles.filterChipActive]}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
            >
              <Text
                style={[
                  styles.filterChipText,
                  active && styles.filterChipTextActive,
                ]}
              >
                {label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <ManageListToolbar
        busy={busy}
        addAccessibilityLabel="Add category"
        onAz={() => void runAz('asc')}
        onZa={() => void runAz('desc')}
        onAdd={() => {
          if (!busy) openCreate();
        }}
      />
      <Text style={base.hint}>
        Drag ☰ to reorder. System Others is always available and cannot be
        deleted. Open a category to manage its subcategories.
      </Text>
      {error ? <Text style={base.error}>{error}</Text> : null}

      <ManageSortableList
        data={rows}
        keyExtractor={getId}
        busy={busy}
        onDragEnd={onDragEnd}
        onPressItem={openEdit}
        rowChrome={(item) => (item.isSystem ? 'system' : 'custom')}
        accessibilityLabel={(item) =>
          [
            item.name,
            item.kind,
            item.isSystem ? 'System' : 'Custom',
            `${subCounts.get(item.id) ?? 0} subcategories`,
          ].join(', ')
        }
        renderBody={(item) => {
          const n = subCounts.get(item.id) ?? 0;
          return (
            <>
              <ManageRowTitle
                title={item.name}
                iconKey={item.icon}
                subtitle={
                  item.isSystem
                    ? 'No subcategories'
                    : n === 0
                      ? 'No subcategories'
                      : `${n} subcategor${n === 1 ? 'y' : 'ies'}`
                }
              />
              <View style={styles.chipRow}>
                <ManageOriginChip
                  label={item.kind === 'income' ? 'Income' : 'Expense'}
                  variant="kind"
                />
                <ManageOriginChip
                  label={item.isSystem ? 'System' : 'Custom'}
                  variant={item.isSystem ? 'system' : 'custom'}
                />
              </View>
            </>
          );
        }}
      />

      <MasterEditorModal
        visible={editor != null}
        title={editor?.mode === 'edit' ? 'Edit category' : 'New category'}
        name={editName}
        onChangeName={setEditName}
        namePlaceholder="e.g. Food"
        showIconKey
        iconKey={editIcon}
        onChangeIconKey={setEditIcon}
        iconKeyPlaceholder="e.g. restaurant-outline"
        busy={busy}
        showDelete={editor?.mode === 'edit'}
        onCancel={() => setEditor(null)}
        onSave={() => void saveEditor()}
        onDelete={
          editor?.mode === 'edit'
            ? () => void openDeleteWarning(editor.row)
            : undefined
        }
      >
        <SelectField
          label="Kind"
          options={KIND_OPTIONS}
          value={editKind}
          onChange={(v) => {
            if (v === 'income' || v === 'expense') setEditKind(v);
          }}
          allowNone={false}
          disabled={busy || editor?.mode === 'edit'}
          sheetTitle="Category kind"
        />
        {editor?.mode === 'edit' ? (
          <Pressable
            accessibilityRole="button"
            onPress={() => {
              const id = editor.row.id;
              setEditor(null);
              router.push(
                `/settings/subcategories?categoryId=${encodeURIComponent(id)}` as Href,
              );
            }}
            style={styles.subsLink}
          >
            <Text style={styles.subsLinkText}>Manage subcategories →</Text>
          </Pressable>
        ) : null}
      </MasterEditorModal>

      <WarningDialog
        visible={pendingDelete != null}
        tone="danger"
        title="Delete this category?"
        message={
          pendingDelete
            ? pendingDelete.txnCount === 0
              ? `Remove “${pendingDelete.row.name}”?`
              : `Remove “${pendingDelete.row.name}”? Transactions will move to Others (${pendingDelete.row.kind}).`
            : ''
        }
        details={deleteDetails}
        footnote="Subcategories under this category are deleted. This cannot be undone."
        cancelLabel="Keep category"
        confirmLabel="Delete category"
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

const styles = StyleSheet.create({
  filterRow: {
    flexDirection: 'row',
    gap: space[8],
    marginBottom: space[10],
  },
  filterChip: {
    paddingHorizontal: space[12],
    paddingVertical: space[8],
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.strokeStrong,
    backgroundColor: colors.surface,
  },
  filterChipActive: {
    borderColor: colors.primaryBright,
    backgroundColor: colors.primarySoft,
  },
  filterChipText: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.sm,
    color: colors.textMuted,
  },
  filterChipTextActive: {
    color: colors.primaryBright,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: space[6],
  },
  subsLink: {
    paddingVertical: space[8],
  },
  subsLinkText: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.base,
    color: colors.primaryBright,
  },
});
