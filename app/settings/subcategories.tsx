/**
 * Settings → Masters → Subcategories (grouped by parent category).
 * Drag ☰ works like other masters (warm Sortable handles). On blur we detach
 * Sortables so Android back is not blocked by dozens of gesture trees.
 */

import { useFocusEffect, useLocalSearchParams, useRouter, type Href } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Keyboard,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Animated, {
  runOnUI,
  scrollTo,
  useAnimatedRef,
} from 'react-native-reanimated';
import type { SortableGridDragEndParams } from 'react-native-sortables';

import { planAlphabeticalListOrder } from '@/domain/listOrder';
import type { CategoryKind } from '@/domain/masters';
import {
  countTransactionsUsingSubcategory,
  createSubcategory,
  deleteSubcategory,
  getMasterScope,
  listAllSubcategories,
  listCategories,
  openAppDatabase,
  reorderSubcategories,
  updateSubcategory,
  type Category,
  type Subcategory,
} from '@/storage/local';
import { useDataMode } from '@/storage/mode/DataModeContext';
import { recordMasterEmojiUsed } from '@/storage/prefs/masterEmojiPicker';
import { AppPressable } from '@/ui/components/AppPressable';
import { ManageListSearchField } from '@/ui/components/ManageListSearchField';
import { ManageListToolbar } from '@/ui/components/ManageListToolbar';
import {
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
import { LoadingSpinner } from '@/ui/components/LoadingSpinner';
import { resolveMasterEmoji } from '@/ui/emoji/masterEmoji';
import { useNoticeDialog } from '@/ui/hooks/useNoticeDialog';
import { useReorderWriteChain } from '@/ui/hooks/useReorderWriteChain';
import {
  ManageListEmpty,
  MANAGE_LIST_NO_MATCHES,
} from '@/ui/masters/ManageListEmpty';
import { MasterScopeGateShell } from '@/ui/masters/MasterScopeGateShell';
import {
  filterSubcategoryGroupsByQuery,
  flattenSubcategorySearchHits,
} from '@/ui/masters/filterManageListByQuery';
import {
  SubcategoryGroupCard,
  type SubcategoryGroup,
} from '@/ui/masters/SubcategoryGroupCard';
import { useManageListSearch } from '@/ui/masters/useManageListSearch';
import { useOptionalAccountIdParam } from '@/ui/masters/useOptionalAccountIdParam';
import type { StackPathSegment } from '@/ui/navigation/StackPathTitle';
import { useAccountPathSegment } from '@/ui/navigation/useAccountPathTitle';
import { useStackPathTitle } from '@/ui/navigation/useStackPathTitle';
import {
  colors,
  fonts,
  fontSize,
  radii,
  space,
} from '@/ui/theme/tokens';

type KindFilter = 'all' | CategoryKind;

type EditorState =
  | { mode: 'create'; categoryId: string }
  | { mode: 'edit'; row: Subcategory }
  | null;

const getId = (row: Subcategory) => row.id;

function ignoreSearchListDrag() {
  // Search results are a flat static list — no reorder.
}

export default function SubcategoriesScreen() {
  const router = useRouter();
  const { userId } = useDataMode();
  const { showNotice, showError, noticeDialog } = useNoticeDialog();
  const params = useLocalSearchParams<{
    categoryId?: string;
  }>();
  const paramCategoryId =
    typeof params.categoryId === 'string' ? params.categoryId : '';
  const accountId = useOptionalAccountIdParam();
  const scrollableRef = useAnimatedRef<Animated.ScrollView>();
  /** Content Y offsets for category boxes (for scroll-into-view from Categories). */
  const groupYRef = useRef<Record<string, number>>({});
  const pendingScrollIdRef = useRef<string | null>(null);
  const hasLoadedRef = useRef(false);

  const [kindFilter, setKindFilter] = useState<KindFilter>('all');
  const [categories, setCategories] = useState<Category[]>([]);
  const [subs, setSubs] = useState<Subcategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [needsAccountPicker, setNeedsAccountPicker] = useState(false);
  const [editor, setEditor] = useState<EditorState>(null);
  const [editName, setEditName] = useState('');
  const [editIcon, setEditIcon] = useState('');
  /** Parent category for create/edit (changeable; kind comes from parent). */
  const [editCategoryId, setEditCategoryId] = useState('');
  const [highlightCategoryId, setHighlightCategoryId] = useState<string | null>(
    null,
  );
  /** Editor-only busy so Delete-prep spins Delete, not Save. */
  const [editorBusyAction, setEditorBusyAction] = useState<
    'save' | 'delete' | null
  >(null);
  const [pendingDelete, setPendingDelete] = useState<{
    row: Subcategory;
    txnCount: number;
  } | null>(null);
  const [deleteConfirmBusy, setDeleteConfirmBusy] = useState(false);
  /** False on blur — SubcategoryGroupCard drops Sortable.Grid trees. */
  const [sortableEnabled, setSortableEnabled] = useState(true);

  // Nested under Categories: Categories › [Account] › Subcategories
  const accountPathSeg = useAccountPathSegment(accountId);
  const pathSegments = useMemo((): StackPathSegment[] => {
    if (needsAccountPicker) return [{ label: 'Subcategories' }];
    const segs: StackPathSegment[] = [{ label: 'Categories' }];
    if (accountPathSeg) segs.push(accountPathSeg);
    segs.push({ label: 'Subcategories' });
    return segs;
  }, [needsAccountPicker, accountPathSeg]);

  useStackPathTitle(pathSegments);

  const load = useCallback(async () => {
    if (!userId) return;
    setError(null);
    try {
      const db = await openAppDatabase();
      const [catScope, subScope] = await Promise.all([
        getMasterScope(db, userId, 'category'),
        getMasterScope(db, userId, 'subcategory'),
      ]);
      const isAccountWise =
        catScope === 'account_wise' || subScope === 'account_wise';
      if (isAccountWise && !accountId) {
        setNeedsAccountPicker(true);
        setCategories([]);
        setSubs([]);
        return;
      }
      setNeedsAccountPicker(false);
      const catListOpts =
        catScope === 'account_wise' && accountId
          ? { accountId }
          : undefined;
      const subListOpts =
        (subScope === 'account_wise' || catScope === 'account_wise') &&
        accountId
          ? { accountId }
          : undefined;
      const [cats, allSubs] = await Promise.all([
        listCategories(db, userId, catListOpts),
        listAllSubcategories(db, userId, subListOpts),
      ]);
      setCategories(cats);
      setSubs(allSubs);
      hasLoadedRef.current = true;
    } catch (e) {
      setError(
        e instanceof Error ? e.message : 'Could not load subcategories.',
      );
    } finally {
      setLoading(false);
    }
  }, [userId, accountId]);

  useFocusEffect(
    useCallback(() => {
      // Keep previous UI on re-focus — blanking the screen felt like a hang.
      if (!hasLoadedRef.current) {
        setLoading(true);
      }
      setSortableEnabled(true);
      void load();
      return () => {
        // Drop Sortables before leave so Android back is not blocked by
        // unmounting dozens of gesture trees during the pop animation.
        setSortableEnabled(false);
      };
    }, [load]),
  );

  const onReorderError = useCallback((message: string) => {
    setError(message);
  }, []);

  const { persistOrder, awaitPendingWrites } = useReorderWriteChain({
    userId,
    reorder: reorderSubcategories,
    onError: onReorderError,
    reload: load,
    /** Multi-group list — do not coalesce across parents. */
    coalesceLatest: false,
  });

  /**
   * Non-system parents in Categories order; each holds its own sorted subs.
   * Kind filter matches Categories screen (All / Expense / Income).
   */
  const groups: SubcategoryGroup[] = useMemo(() => {
    const byParent = new Map<string, Subcategory[]>();
    for (const s of subs) {
      const list = byParent.get(s.categoryId) ?? [];
      list.push(s);
      byParent.set(s.categoryId, list);
    }
    return categories
      .filter((c) => !c.isSystem)
      .filter((c) => kindFilter === 'all' || c.kind === kindFilter)
      .map((category) => ({
        category,
        subs: byParent.get(category.id) ?? [],
      }));
  }, [categories, subs, kindFilter]);

  const getSubName = useCallback((row: Subcategory) => row.name, []);
  const {
    searchOpen,
    searchQuery,
    setSearchQuery,
    searching,
    toggleSearch,
    closeSearch,
  } = useManageListSearch(subs, getSubName);

  const visibleGroups = useMemo(
    () => filterSubcategoryGroupsByQuery(groups, searchQuery),
    [groups, searchQuery],
  );

  const searchHits = useMemo(
    () => (searching ? flattenSubcategorySearchHits(visibleGroups) : []),
    [searching, visibleGroups],
  );

  const tryScrollToCategory = useCallback(
    (categoryId: string) => {
      if (pendingScrollIdRef.current !== categoryId) return;
      const y = groupYRef.current[categoryId];
      if (y == null) return;
      pendingScrollIdRef.current = null;
      const targetY = Math.max(0, y - space[8]);
      runOnUI(() => {
        'worklet';
        scrollTo(scrollableRef, 0, targetY, true);
      })();
      setHighlightCategoryId(categoryId);
      setTimeout(() => {
        setHighlightCategoryId((cur) => (cur === categoryId ? null : cur));
      }, 2200);
    },
    [scrollableRef],
  );

  // Deep link from Categories edit: All filter + scroll to that category box.
  useEffect(() => {
    if (!paramCategoryId || loading) {
      if (!paramCategoryId) pendingScrollIdRef.current = null;
      return;
    }
    pendingScrollIdRef.current = paramCategoryId;
    setKindFilter('all');
    const t = setTimeout(() => tryScrollToCategory(paramCategoryId), 100);
    return () => clearTimeout(t);
  }, [paramCategoryId, loading, groups, tryScrollToCategory]);

  const openCreate = useCallback((categoryId: string) => {
    setEditName('');
    setEditIcon('');
    setEditCategoryId(categoryId);
    setEditor({ mode: 'create', categoryId });
  }, []);

  const openEdit = useCallback((row: Subcategory) => {
    setEditName(row.name);
    setEditIcon(row.icon ?? '');
    setEditCategoryId(row.categoryId);
    setEditor({ mode: 'edit', row });
  }, []);

  /**
   * New: all non-system categories (income + expense).
   * Edit: only same kind as the subcategory’s current parent (no kind flip via reparent).
   */
  const categorySelectOptions = useMemo(() => {
    let list = categories.filter((c) => !c.isSystem);
    if (editor?.mode === 'edit') {
      const currentParent = categories.find(
        (c) => c.id === editor.row.categoryId,
      );
      const kind = currentParent?.kind;
      if (kind) {
        list = list.filter((c) => c.kind === kind);
      }
    }
    return list.map((c) => {
      const emoji = resolveMasterEmoji(c.icon);
      const kindLabel = c.kind === 'income' ? 'Income' : 'Expense';
      return {
        value: c.id,
        label: emoji
          ? `${emoji}  ${c.name}  ·  ${kindLabel}`
          : `${c.name}  ·  ${kindLabel}`,
      };
    });
  }, [categories, editor]);

  const replaceGroupSubs = useCallback(
    (categoryId: string, next: Subcategory[]) => {
      setSubs((prev) => {
        const rest = prev.filter((s) => s.categoryId !== categoryId);
        return [...rest, ...next];
      });
    },
    [],
  );

  const onGroupDragEnd = useCallback(
    (
      categoryId: string,
      { data, fromIndex, toIndex }: SortableGridDragEndParams<Subcategory>,
    ) => {
      if (!userId || fromIndex === toIndex) return;
      replaceGroupSubs(categoryId, data);
      persistOrder(data.map(getId));
    },
    [userId, replaceGroupSubs, persistOrder],
  );

  const onMeasureGroupY = useCallback(
    (categoryId: string, y: number) => {
      groupYRef.current[categoryId] = y;
      if (pendingScrollIdRef.current === categoryId) {
        tryScrollToCategory(categoryId);
      }
    },
    [tryScrollToCategory],
  );

  async function runAz(direction: 'asc' | 'desc') {
    if (!userId || busy) return;
    setError(null);

    const visibleParentIds = new Set(groups.map((g) => g.category.id));
    const visibleSubs = subs.filter((s) => visibleParentIds.has(s.categoryId));
    const hiddenSubs = subs.filter((s) => !visibleParentIds.has(s.categoryId));
    const plan = planAlphabeticalListOrder(visibleSubs, {
      getId: (s) => s.id,
      getSortKey: (s) => s.name,
      direction,
      getPartitionKey: (s) => s.categoryId,
    });
    setSubs([...hiddenSubs, ...plan.rows]);

    setBusy(true);
    try {
      await awaitPendingWrites();
      const db = await openAppDatabase();
      for (const ids of plan.orderedIdGroups) {
        if (ids.length === 0) continue;
        await reorderSubcategories(db, userId, ids);
      }
    } catch (e) {
      showError('Could not sort', e);
      await load();
    } finally {
      setBusy(false);
    }
  }

  async function saveEditor() {
    if (!userId || !editor || editorBusyAction) return;
    const name = editName.trim();
    if (!name) {
      showNotice('Name required', 'Enter a subcategory name.');
      return;
    }
    if (!editCategoryId) {
      showNotice('Category required', 'Choose a parent category.');
      return;
    }
    Keyboard.dismiss();
    setEditorBusyAction('save');
    setError(null);
    try {
      const db = await openAppDatabase();
      const payload = { name, icon: editIcon };
      if (editor.mode === 'create') {
        await createSubcategory(
          db,
          userId,
          editCategoryId,
          payload,
          accountId ? { accountId } : undefined,
        );
      } else {
        await updateSubcategory(db, userId, editor.row.id, {
          ...payload,
          categoryId: editCategoryId,
        });
      }
      void recordMasterEmojiUsed(payload.icon);
      await load();
      setEditor(null);
    } catch (e) {
      showError('Could not save', e);
    } finally {
      setEditorBusyAction(null);
    }
  }

  async function openDeleteWarning(row: Subcategory) {
    if (!userId || editorBusyAction || deleteConfirmBusy) return;
    setEditorBusyAction('delete');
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
      setEditorBusyAction(null);
    }
  }

  async function doDelete() {
    if (!userId || !pendingDelete || deleteConfirmBusy) return;
    setDeleteConfirmBusy(true);
    try {
      const db = await openAppDatabase();
      await deleteSubcategory(db, userId, pendingDelete.row.id);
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

  // Only full-screen spinner on cold load — not every focus.
  if (loading && !hasLoadedRef.current && !needsAccountPicker) {
    return (
      <Screen edges={['left', 'right', 'bottom']}>
        <View style={base.centered}>
          <LoadingSpinner />
        </View>
      </Screen>
    );
  }

  return (
    <MasterScopeGateShell
      loading={false}
      error={null}
      needsAccountPicker={needsAccountPicker}
      onRetry={() => void load()}
      picker={{
        entityLabel: 'subcategories',
        listPath: '/settings/subcategories',
        masterType: 'subcategory',
        countSingular: 'subcategory',
        countPlural: 'subcategories',
      }}
    >
      <Screen edges={['left', 'right', 'bottom']} contentStyle={base.body}>
        <View style={styles.filterRow}>
          {(['all', 'expense', 'income'] as KindFilter[]).map((k) => {
            const active = kindFilter === k;
            const label =
              k === 'all' ? 'All' : k === 'expense' ? 'Expense' : 'Income';
            const activeChip =
              k === 'expense'
                ? styles.filterChipExpenseActive
                : k === 'income'
                  ? styles.filterChipIncomeActive
                  : styles.filterChipAllActive;
            const activeText =
              k === 'expense'
                ? styles.filterChipTextExpenseActive
                : k === 'income'
                  ? styles.filterChipTextIncomeActive
                  : styles.filterChipTextAllActive;
            return (
              <AppPressable
                key={k}
                onPress={() => setKindFilter(k)}
                style={[styles.filterChip, active && activeChip]}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
              >
                <Text style={[styles.filterChipText, active && activeText]}>
                  {label}
                </Text>
              </AppPressable>
            );
          })}
        </View>

        <ManageListToolbar
          busy={busy}
          onAz={() => void runAz('asc')}
          onZa={() => void runAz('desc')}
          onSearch={toggleSearch}
          searchActive={searchOpen}
          hideAdd
        />
        {searchOpen ? (
          <ManageListSearchField
            value={searchQuery}
            onChangeText={setSearchQuery}
            onClose={closeSearch}
          />
        ) : null}
        {error ? <Text style={base.error}>{error}</Text> : null}

        <Animated.ScrollView
          ref={scrollableRef}
          style={styles.scroll}
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          removeClippedSubviews={false}
        >
          {groups.length === 0 ? (
            <ManageListEmpty
              searching={false}
              icon="grid-outline"
              title={
                kindFilter === 'all'
                  ? 'No categories yet'
                  : `No ${kindFilter} categories`
              }
              body={
                kindFilter === 'all'
                  ? 'Add categories first, then add subcategories here.'
                  : 'Try All, or add a category of this kind first.'
              }
              actionLabel="Add category"
              onAction={() => {
                const href = accountId
                  ? (`/settings/categories?accountId=${encodeURIComponent(accountId)}` as Href)
                  : ('/settings/categories' as Href);
                router.push(href);
              }}
            />
          ) : searching && searchHits.length === 0 ? (
            <Text style={base.empty}>{MANAGE_LIST_NO_MATCHES}</Text>
          ) : searching ? (
            <ManageSortableList
              embedded
              compact
              sortableEnabled={false}
              scrollableRef={scrollableRef}
              data={searchHits}
              keyExtractor={(hit) => hit.sub.id}
              busy={busy}
              onDragEnd={ignoreSearchListDrag}
              onPressItem={(hit) => openEdit(hit.sub)}
              rowChrome={() => 'custom'}
              renderBody={(hit) => (
                <ManageRowTitle
                  title={hit.sub.name}
                  icon={hit.sub.icon}
                  subtitle={hit.category.name}
                />
              )}
            />
          ) : (
            visibleGroups.map((g) => (
              <SubcategoryGroupCard
                key={g.category.id}
                group={g}
                highlighted={highlightCategoryId === g.category.id}
                listBusy={busy}
                sortableEnabled={sortableEnabled && !searchOpen}
                scrollableRef={scrollableRef}
                onMeasureY={onMeasureGroupY}
                onAdd={openCreate}
                onPressSub={openEdit}
                onDragEnd={onGroupDragEnd}
              />
            ))
          )}
        </Animated.ScrollView>

        <MasterEditorModal
          visible={editor != null}
          title={
            editor?.mode === 'edit' ? 'Edit subcategory' : 'New subcategory'
          }
          name={editName}
          onChangeName={setEditName}
          namePlaceholder="e.g. Groceries"
          showIcon
          icon={editIcon}
          onChangeIcon={setEditIcon}
          extraSnapshot={{ categoryId: editCategoryId }}
          busy={editorBusyAction != null}
          busyAction={editorBusyAction ?? 'save'}
          showDelete={editor?.mode === 'edit'}
          onCancel={() => {
            if (!editorBusyAction) setEditor(null);
          }}
          onSave={() => void saveEditor()}
          onDelete={
            editor?.mode === 'edit'
              ? () => void openDeleteWarning(editor.row)
              : undefined
          }
        >
          <SelectField
            label="Category"
            hint={
              editor?.mode === 'edit'
                ? 'Move only among categories of the same kind (income or expense).'
                : 'Choose any income or expense category.'
            }
            options={categorySelectOptions}
            value={editCategoryId || null}
            onChange={(v) => {
              if (v) setEditCategoryId(v);
            }}
            allowNone={false}
            disabled={editorBusyAction != null}
            sheetTitle="Parent category"
            placeholder="Select category…"
            searchThreshold={5}
          />
        </MasterEditorModal>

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
          loading={deleteConfirmBusy}
          onCancel={() => {
            if (!deleteConfirmBusy) setPendingDelete(null);
          }}
          onConfirm={() => void doDelete()}
        />

        {noticeDialog}
      </Screen>
    </MasterScopeGateShell>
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
  filterChipAllActive: {
    borderColor: colors.primaryBright,
    backgroundColor: colors.primarySoft,
  },
  filterChipExpenseActive: {
    borderColor: 'rgba(255, 122, 138, 0.55)',
    backgroundColor: colors.dangerSoft,
  },
  filterChipIncomeActive: {
    borderColor: 'rgba(61, 222, 122, 0.55)',
    backgroundColor: colors.successSoft,
  },
  filterChipText: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.sm,
    color: colors.textMuted,
  },
  filterChipTextAllActive: {
    color: colors.primaryBright,
  },
  filterChipTextExpenseActive: {
    color: colors.moneyNegative,
  },
  filterChipTextIncomeActive: {
    color: colors.moneyPositive,
  },
  scroll: { flex: 1 },
  scrollContent: {
    paddingBottom: space[32],
    gap: space[14],
  },
});
