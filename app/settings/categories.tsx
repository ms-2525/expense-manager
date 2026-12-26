/**
 * Settings → Masters → Categories (PRD §12.7 / §12.9).
 * Subcategories managed under parent via nested route.
 * Option A: Account-wise → account picker first (ticket 06).
 */

import { useRouter, type Href } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import {
  Keyboard,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import type { CategoryKind } from '@/domain/masters';
import {
  countBudgetsForCategory,
  investmentBudgetWarning,
} from '@/features/budget';
import {
  countSubcategoriesByCategory,
  countTransactionsUsingCategory,
  createCategory,
  deleteCategory,
  listCategories,
  openAppDatabase,
  reorderCategories,
  updateCategory,
  type Category,
} from '@/storage/local';
import { useDataMode } from '@/storage/mode/DataModeContext';
import { recordMasterEmojiUsed } from '@/storage/prefs/masterEmojiPicker';
import { Button } from '@/ui/components/Button';
import { FilterChipStrip } from '@/ui/components/FilterChipStrip';
import { SearchQueryField } from '@/ui/components/SearchQueryField';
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
import { Toggle } from '@/ui/components/Toggle';
import {
  WarningDialog,
  type WarningDetail,
} from '@/ui/components/WarningDialog';
import { LoadingSpinner } from '@/ui/components/LoadingSpinner';
import { LoadErrorState } from '@/ui/components/LoadErrorState';
import { useManageSortableList } from '@/ui/hooks/useManageSortableList';
import { ManageListEmpty } from '@/ui/masters/ManageListEmpty';
import {
  isMasterKindFilterKey,
  MASTER_KIND_FILTER_CHIPS,
  type MasterKindFilter,
} from '@/ui/masters/kindFilterChips';
import { useManageListSearch } from '@/ui/masters/useManageListSearch';
import { useNoticeDialog } from '@/ui/hooks/useNoticeDialog';
import { normalizeMasterEmoji } from '@/ui/emoji/masterEmoji';
import { MasterScopeGateShell } from '@/ui/masters/MasterScopeGateShell';
import { useMasterScopeGate } from '@/ui/masters/useMasterScopeGate';
import { useOptionalAccountIdParam } from '@/ui/masters/useOptionalAccountIdParam';
import { afterOverlayClosed } from '@/ui/navigation/leaveAfterMutation';
import { useAccountScopedPathTitle } from '@/ui/navigation/useAccountPathTitle';
import { listRefreshPaint } from '@/ui/presentation/listRefreshPaint';
import { colors, fonts, fontSize, space } from '@/ui/theme/tokens';

type KindFilter = MasterKindFilter;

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
  const accountId = useOptionalAccountIdParam();

  const {
    loading: scopeLoading,
    needsAccountPicker,
    error: scopeError,
    hasPainted: scopePainted,
    reload: reloadScope,
  } = useMasterScopeGate('category', accountId);

  // Account-wise list: Categories › Account (shared path title).
  useAccountScopedPathTitle('Categories', accountId);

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
  const [editIsInvestment, setEditIsInvestment] = useState(false);
  /**
   * Editor-only busy (not list A→Z). Keeps Delete spinner on Delete and
   * avoids freezing the sortable list while impact counts load.
   */
  const [editorBusyAction, setEditorBusyAction] = useState<
    'save' | 'delete' | null
  >(null);
  const [pendingDelete, setPendingDelete] = useState<{
    row: Category;
    txnCount: number;
    subCount: number;
  } | null>(null);
  const [deleteConfirmBusy, setDeleteConfirmBusy] = useState(false);
  const [pendingInvestment, setPendingInvestment] = useState<{
    on: boolean;
    count: number;
    name: string;
  } | null>(null);

  const scopeOpts = accountId ? { accountId } : undefined;

  const fetchRows = useCallback(
    async (db: Parameters<typeof listCategories>[0], uid: string) => {
      const opts = {
        ...scopeOpts,
        ...(kindFilter === 'all'
          ? {}
          : { kind: kindFilter as CategoryKind }),
      };
      const [list, counts] = await Promise.all([
        listCategories(db, uid, opts),
        countSubcategoriesByCategory(db, uid, scopeOpts),
      ]);
      setSubCounts(counts);
      return list;
    },
    [kindFilter, accountId],
  );

  const getSortKey = useCallback((row: Category) => row.name, []);
  const partitionByKind = useCallback((row: Category) => row.kind, []);

  const {
    rows,
    loading,
    busy,
    error,
    setError,
    load,
    onDragEnd,
    runAz,
  } = useManageSortableList<Category>({
    userId,
    getId,
    getSortKey,
    // All filter: expense/income keep independent sort_order (PRD).
    getSortPartition: kindFilter === 'all' ? partitionByKind : undefined,
    fetchRows,
    reorder: reorderCategories,
    loadErrorFallback: 'Could not load categories.',
  });

  const getCategoryName = useCallback((row: Category) => row.name, []);
  const {
    searchOpen,
    searchQuery,
    setSearchQuery,
    visibleRows,
    searching,
    toggleSearch,
    closeSearch,
  } = useManageListSearch(rows, getCategoryName);

  const openCreate = useCallback(() => {
    setEditName('');
    setEditKind(kindFilter === 'income' ? 'income' : 'expense');
    setEditIcon('');
    setEditIsInvestment(false);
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
      setEditIsInvestment(row.isInvestment);
      setEditor({ mode: 'edit', row });
    },
    [showNotice],
  );

  // Stable list props so opening the editor does not re-render every row.
  const rowChrome = useCallback(
    (item: Category) => (item.isSystem ? 'system' as const : 'custom' as const),
    [],
  );
  const rowAccessibilityLabel = useCallback(
    (item: Category) =>
      [
        item.name,
        item.kind,
        item.isSystem ? 'System' : 'Custom',
        item.isInvestment ? 'Investment' : null,
        `${subCounts.get(item.id) ?? 0} subcategories`,
      ]
        .filter(Boolean)
        .join(', '),
    [subCounts],
  );
  const renderRowBody = useCallback(
    (item: Category) => {
      const n = subCounts.get(item.id) ?? 0;
      return (
        <>
          <ManageRowTitle
            title={item.name}
            icon={item.icon}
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
              variant={item.kind === 'income' ? 'income' : 'expense'}
            />
            {item.isInvestment ? (
              <ManageOriginChip label="Investment" variant="investment" />
            ) : null}
            {item.isSystem ? (
              <ManageOriginChip label="System" variant="system" />
            ) : null}
          </View>
        </>
      );
    },
    [subCounts],
  );

  async function requestInvestmentToggle(on: boolean) {
    if (!userId || editorBusyAction) return;
    if (editor?.mode !== 'edit' || editor.row.isInvestment === on) {
      setEditIsInvestment(on);
      return;
    }
    try {
      const db = await openAppDatabase();
      const count = await countBudgetsForCategory(db, userId, editor.row.id);
      if (count === 0) {
        setEditIsInvestment(on);
        return;
      }
      setPendingInvestment({ on, count, name: editor.row.name });
    } catch (e) {
      showError('Could not check budgets', e);
    }
  }

  async function saveEditor() {
    if (!userId || !editor || editorBusyAction) return;
    if (editor.mode === 'edit' && editor.row.isSystem) {
      setEditor(null);
      return;
    }
    const name = editName.trim();
    if (!name) {
      showNotice('Name required', 'Enter a category name.');
      return;
    }
    Keyboard.dismiss();
    setEditorBusyAction('save');
    setError(null);
    try {
      const db = await openAppDatabase();
      const payload = {
        name,
        kind: editKind,
        icon: normalizeMasterEmoji(editIcon),
        isInvestment: editKind === 'expense' ? editIsInvestment : false,
      };
      if (editor.mode === 'create') {
        await createCategory(
          db,
          userId,
          payload,
          accountId ? { accountId } : undefined,
        );
      } else {
        await updateCategory(db, userId, editor.row.id, payload);
      }
      void recordMasterEmojiUsed(payload.icon);
      // Reload under open modal, then unmount — Fabric-safe (no list+Modal race).
      await load();
      setEditor(null);
    } catch (e) {
      showError('Could not save', e);
    } finally {
      setEditorBusyAction(null);
    }
  }

  async function openDeleteWarning(row: Category) {
    if (row.isSystem || !userId || editorBusyAction || deleteConfirmBusy) {
      return;
    }
    setEditorBusyAction('delete');
    try {
      const db = await openAppDatabase();
      // List already has per-parent sub counts; only hit the ledger for txns.
      const txnCount = await countTransactionsUsingCategory(
        db,
        userId,
        row.id,
      );
      const subCount = subCounts.get(row.id) ?? 0;
      setPendingDelete({ row, txnCount, subCount });
    } catch (e) {
      showError('Could not prepare delete', e);
    } finally {
      setEditorBusyAction(null);
    }
  }

  async function doDelete() {
    if (!userId || !pendingDelete || deleteConfirmBusy) return;
    setDeleteConfirmBusy(true);
    try {
      const db = await openAppDatabase();
      await deleteCategory(db, userId, pendingDelete.row.id);
      await load();
      setPendingDelete(null);
      setEditor(null);
    } catch (e) {
      showError('Could not delete', e);
    } finally {
      setDeleteConfirmBusy(false);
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

  const emptyList = useMemo(
    () => (
      <ManageListEmpty
        searching={searching}
        icon="grid-outline"
        title={
          kindFilter === 'all'
            ? 'No categories yet'
            : `No ${kindFilter} categories`
        }
        body={
          kindFilter === 'all'
            ? 'Add Food, Salary, or another group you spend or earn in.'
            : 'Try All, or add a category of this kind.'
        }
        actionLabel="Add category"
        onAction={() => {
          if (!busy) openCreate();
        }}
      />
    ),
    [searching, kindFilter, busy, openCreate],
  );

  const paint = listRefreshPaint({
    loading,
    error,
    rowCount: rows.length,
  });

  // List still loading after scope is ready (not scope error / picker).
  if (!scopeLoading && !scopeError && !needsAccountPicker && paint === 'loading') {
    return (
      <Screen edges={['left', 'right', 'bottom']}>
        <View style={base.centered}>
          <LoadingSpinner />
        </View>
      </Screen>
    );
  }

  if (!scopeLoading && !scopeError && !needsAccountPicker && paint === 'error') {
    return (
      <Screen edges={['left', 'right', 'bottom']}>
        <View style={base.centered}>
          <LoadErrorState
            title="Could not load categories"
            body={error ?? 'Could not load categories.'}
            onRetry={() => void load()}
          />
        </View>
      </Screen>
    );
  }

  const subcategoriesHref = accountId
    ? (`/settings/subcategories?accountId=${encodeURIComponent(accountId)}` as Href)
    : ('/settings/subcategories' as Href);

  return (
    <MasterScopeGateShell
      loading={scopeLoading}
      error={scopeError}
      hasPainted={scopePainted}
      needsAccountPicker={needsAccountPicker}
      onRetry={reloadScope}
      picker={{
        entityLabel: 'categories',
        listPath: '/settings/categories',
        masterType: 'category',
        countSingular: 'category',
        countPlural: 'categories',
      }}
    >
    <Screen edges={['left', 'right', 'bottom']} contentStyle={base.body}>
      <FilterChipStrip
        chips={MASTER_KIND_FILTER_CHIPS}
        selectedKey={kindFilter}
        onSelect={(key) => {
          if (isMasterKindFilterKey(key)) setKindFilter(key);
        }}
        style={styles.filterRow}
      />

      <ManageListToolbar
        busy={busy}
        addAccessibilityLabel="Add category"
        onAz={() => void runAz('asc')}
        onZa={() => void runAz('desc')}
        onSearch={toggleSearch}
        searchActive={searchOpen}
        onAdd={() => {
          if (!busy) openCreate();
        }}
        secondaryIcon="list-outline"
        secondaryAccessibilityLabel="Manage subcategories"
        onSecondary={() => {
          if (!busy) {
            router.push(subcategoriesHref);
          }
        }}
      />
      {searchOpen ? (
        <SearchQueryField
          value={searchQuery}
          onChangeText={setSearchQuery}
          onClose={closeSearch}
        />
      ) : null}
      {error ? <Text style={base.error}>{error}</Text> : null}

      <ManageSortableList
        data={visibleRows}
        sortableEnabled={!searchOpen}
        empty={emptyList}
        keyExtractor={getId}
        busy={busy}
        onDragEnd={onDragEnd}
        onPressItem={openEdit}
        rowChrome={rowChrome}
        accessibilityLabel={rowAccessibilityLabel}
        renderBody={renderRowBody}
      />

      <MasterEditorModal
        visible={editor != null}
        title={editor?.mode === 'edit' ? 'Edit category' : 'New category'}
        name={editName}
        onChangeName={setEditName}
        namePlaceholder="e.g. Food"
        showIcon
        icon={editIcon}
        onChangeIcon={setEditIcon}
        extraSnapshot={{ kind: editKind, isInvestment: editIsInvestment }}
        busy={editorBusyAction != null}
        busyAction={editorBusyAction ?? 'save'}
        showDelete={editor?.mode === 'edit'}
        onCancel={() => {
          if (!editorBusyAction) setEditor(null);
        }}
        onSave={saveEditor}
        onDelete={
          editor?.mode === 'edit'
            ? () => openDeleteWarning(editor.row)
            : undefined
        }
      >
        <SelectField
          label="Kind"
          options={KIND_OPTIONS}
          value={editKind}
          onChange={(v) => {
            if (v === 'income' || v === 'expense') {
              setEditKind(v);
              if (v === 'income') setEditIsInvestment(false);
            }
          }}
          allowNone={false}
          disabled={busy || editor?.mode === 'edit'}
          sheetTitle="Category kind"
        />
        {editKind === 'expense' ? (
          <View style={styles.investmentRow}>
            <View style={styles.investmentText}>
              <Text style={styles.investmentTitle}>Investment</Text>
              <Text style={styles.investmentHint}>
                Report spends here as Investment on Home and Analysis (not
                lifestyle Expense). Still saved as expense transactions.
              </Text>
            </View>
            <Toggle
              value={editIsInvestment}
              onValueChange={(on) => {
                void requestInvestmentToggle(on);
              }}
              disabled={busy || editorBusyAction != null}
            />
          </View>
        ) : null}
        {editor?.mode === 'edit' && !editor.row.isSystem ? (
          <Button
            label="Add / view subcategories"
            variant="secondary"
            disabled={busy}
            onPress={() => {
              const id = editor.row.id;
              setEditor(null);
              // Close modal before push — same-frame navigate races Fabric.
              afterOverlayClosed(() => {
                const q = new URLSearchParams({ categoryId: id });
                if (accountId) q.set('accountId', accountId);
                router.push(
                  `/settings/subcategories?${q.toString()}` as Href,
                );
              });
            }}
          />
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
        loading={deleteConfirmBusy}
        onCancel={() => {
          if (!deleteConfirmBusy) setPendingDelete(null);
        }}
        onConfirm={doDelete}
      />

      <WarningDialog
        visible={pendingInvestment != null}
        tone="warning"
        title={
          pendingInvestment
            ? investmentBudgetWarning(
                pendingInvestment.name,
                pendingInvestment.count,
              ).title
            : ''
        }
        message={
          pendingInvestment
            ? investmentBudgetWarning(
                pendingInvestment.name,
                pendingInvestment.count,
              ).message
            : ''
        }
        cancelLabel="Cancel"
        confirmLabel="Continue"
        confirmDestructive={false}
        onCancel={() => setPendingInvestment(null)}
        onConfirm={() => {
          if (pendingInvestment) setEditIsInvestment(pendingInvestment.on);
          setPendingInvestment(null);
        }}
      />

      {noticeDialog}
    </Screen>
    </MasterScopeGateShell>
  );
}

const styles = StyleSheet.create({
  filterRow: {
    // Match ManageListToolbar marginBottom so filter→sort and sort→list gaps equal.
    marginBottom: space[10],
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: space[6],
  },
  investmentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[12],
    paddingVertical: space[4],
  },
  investmentText: {
    flex: 1,
    gap: space[4],
  },
  investmentTitle: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.sm,
    color: colors.textPrimary,
  },
  investmentHint: {
    fontFamily: fonts.regular,
    fontSize: fontSize.xs,
    color: colors.textMuted,
  },
});
