/**
 * Settings → Masters → Subcategories (grouped by parent category).
 * Reuses shared list/editor/reorder primitives (04b/04c); grouping +
 * categoryId scroll/highlight stay local.
 */

import { useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Keyboard,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Animated, {
  runOnUI,
  scrollTo,
  useAnimatedRef,
} from 'react-native-reanimated';
import type { SortableGridDragEndParams } from 'react-native-sortables';
import { AppPressable } from '@/ui/components/AppPressable';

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
import { LeadingEmoji } from '@/ui/components/LeadingEmoji';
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
import { Subtext, TitleAboveSubtext } from '@/ui/components/Subtext';
import {
  WarningDialog,
  type WarningDetail,
} from '@/ui/components/WarningDialog';
import { resolveMasterEmoji } from '@/ui/emoji/masterEmoji';
import { useNoticeDialog } from '@/ui/hooks/useNoticeDialog';
import { useReorderWriteChain } from '@/ui/hooks/useReorderWriteChain';
import { MasterScopeGateShell } from '@/ui/masters/MasterScopeGateShell';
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

type Group = {
  category: Category;
  subs: Subcategory[];
};

const getId = (row: Subcategory) => row.id;

export default function SubcategoriesScreen() {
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
  const [pendingDelete, setPendingDelete] = useState<{
    row: Subcategory;
    txnCount: number;
  } | null>(null);

  // Nested under Categories: Categories › [Account] › Subcategories
  const accountPathSeg = useAccountPathSegment(accountId);
  const pathSegments = useMemo((): StackPathSegment[] => {
    // Account picker is the root of this hop — keep single title.
    if (needsAccountPicker) return [{ label: 'Subcategories' }];
    const segs: StackPathSegment[] = [{ label: 'Categories' }];
    if (accountPathSeg) segs.push(accountPathSeg);
    segs.push({ label: 'Subcategories' });
    return segs;
  }, [needsAccountPicker, accountPathSeg]);

  useStackPathTitle(pathSegments);

  const scopeOpts = accountId ? { accountId } : undefined;

  const load = useCallback(async () => {
    if (!userId) return;
    setError(null);
    try {
      const db = await openAppDatabase();
      // Prefer category scope for Option A parent path; subcategory scope alone
      // also requires account when Account-wise.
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
      // Parents follow category scope; subs follow subcategory (or category when
      // category conversion cloned subs with account_id).
      const catListOpts =
        catScope === 'account_wise' && accountId
          ? { accountId }
          : undefined;
      const subListOpts =
        (subScope === 'account_wise' || catScope === 'account_wise') && accountId
          ? { accountId }
          : undefined;
      const [cats, allSubs] = await Promise.all([
        listCategories(db, userId, catListOpts),
        listAllSubcategories(db, userId, subListOpts),
      ]);
      setCategories(cats);
      setSubs(allSubs);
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
      setLoading(true);
      void load();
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
  const groups: Group[] = useMemo(() => {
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

  const makeDragEnd = useCallback(
    (categoryId: string) =>
      ({ data, fromIndex, toIndex }: SortableGridDragEndParams<Subcategory>) => {
        if (!userId || fromIndex === toIndex) return;
        replaceGroupSubs(categoryId, data);
        persistOrder(data.map(getId));
      },
    [userId, replaceGroupSubs, persistOrder],
  );

  async function runAz(direction: 'asc' | 'desc') {
    if (!userId || busy) return;
    setError(null);

    // Visible parents only; each parent is its own sort partition (app-wide plan).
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
    if (!userId || !editor) return;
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
    setBusy(true);
    setError(null);
    try {
      const db = await openAppDatabase();
      // Icon normalize is storage write boundary (04a); pass raw field value.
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
      // Reload under open modal, then unmount — Fabric-safe (no list+Modal race).
      await load();
      setEditor(null);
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
      await load();
      setPendingDelete(null);
      setEditor(null);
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

  if (loading && !needsAccountPicker) {
    return (
      <Screen edges={['left', 'right', 'bottom']}>
        <View style={base.centered}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      </Screen>
    );
  }

  return (
    <MasterScopeGateShell
      loading={false}
      error={null}
      needsAccountPicker={needsAccountPicker}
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
        hideAdd
      />
      <Text style={base.hint}>
        Each category is a box. Drag ☰ on a subcategory tile to reorder within
        that category. Tap + on a box to add. Filters match Categories.
      </Text>
      {error ? <Text style={base.error}>{error}</Text> : null}

      <Animated.ScrollView
        ref={scrollableRef}
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        removeClippedSubviews={false}
      >
        {groups.length === 0 ? (
          <Text style={base.empty}>
            {kindFilter === 'all'
              ? 'No categories yet. Add categories first, then subcategories here.'
              : `No ${kindFilter} categories to show.`}
          </Text>
        ) : (
          groups.map((g) => {
            const categoryEmoji = resolveMasterEmoji(g.category.icon);
            const subCountLabel =
              g.subs.length === 0
                ? 'No subcategories'
                : `${g.subs.length} subcategor${g.subs.length === 1 ? 'y' : 'ies'}`;
            return (
            <View
              key={g.category.id}
              style={[
                styles.categoryBox,
                highlightCategoryId === g.category.id &&
                  styles.categoryBoxHighlight,
              ]}
              onLayout={(e) => {
                groupYRef.current[g.category.id] = e.nativeEvent.layout.y;
                if (pendingScrollIdRef.current === g.category.id) {
                  tryScrollToCategory(g.category.id);
                }
              }}
            >
              <View style={styles.categoryHeader}>
                <View style={styles.categoryHeaderBody}>
                  {/* Title 15 + subtext 12 — same pair as Categories manage rows */}
                  <View style={styles.categoryTitleBlock}>
                    <View style={styles.categoryTitleRow}>
                      {categoryEmoji ? (
                        <LeadingEmoji emoji={categoryEmoji} />
                      ) : null}
                      <TitleAboveSubtext
                        style={styles.categoryTitle}
                        numberOfLines={1}
                      >
                        {g.category.name}
                      </TitleAboveSubtext>
                    </View>
                    <Subtext style={styles.categorySubCount} numberOfLines={1}>
                      {subCountLabel}
                    </Subtext>
                  </View>
                  <ManageOriginChip
                    label={
                      g.category.kind === 'income' ? 'Income' : 'Expense'
                    }
                    variant={
                      g.category.kind === 'income' ? 'income' : 'expense'
                    }
                  />
                </View>
                <AppPressable
                  accessibilityRole="button"
                  accessibilityLabel={`Add subcategory under ${g.category.name}`}
                  onPress={() => {
                    if (!busy) openCreate(g.category.id);
                  }}
                  disabled={busy}
                  hitSlop={8}
                  style={({ pressed }) => [
                    styles.groupAddBtn,
                    pressed && styles.groupAddBtnPressed,
                  ]}
                >
                  <View style={styles.groupAddRing} pointerEvents="none">
                    <Ionicons
                      name="add"
                      size={20}
                      color={colors.primaryBright}
                    />
                  </View>
                </AppPressable>
              </View>

              <ManageSortableList
                embedded
                compact
                scrollableRef={scrollableRef}
                data={g.subs}
                keyExtractor={getId}
                busy={busy}
                onDragEnd={makeDragEnd(g.category.id)}
                onPressItem={openEdit}
                rowChrome={() => 'custom'}
                empty={
                  <Subtext style={styles.groupEmpty}>
                    No subcategories yet. Tap + to add under this category.
                  </Subtext>
                }
                renderBody={(item) => (
                  <ManageRowTitle title={item.name} icon={item.icon} />
                )}
              />
            </View>
            );
          })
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
          disabled={busy}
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
        loading={busy}
        onCancel={() => {
          if (!busy) setPendingDelete(null);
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
    // Match ManageListToolbar marginBottom so filter→sort and sort→list gaps equal.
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
  /** Same surface language as other manage cards / rows. */
  categoryBox: {
    backgroundColor: colors.surface,
    borderRadius: radii.card,
    borderWidth: 1.5,
    borderColor: colors.strokeStrong,
    padding: space[12],
    gap: space[10],
  },
  categoryBoxHighlight: {
    borderColor: colors.primaryBright,
    backgroundColor: colors.primarySoft,
  },
  categoryHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[10],
    paddingBottom: space[4],
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.strokeStrong,
  },
  categoryHeaderBody: {
    flex: 1,
    minWidth: 0,
    gap: space[6],
  },
  categoryTitleBlock: {
    gap: space[4],
    minWidth: 0,
  },
  categoryTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[8],
    minWidth: 0,
  },
  /** Layout only — type from TitleAboveSubtext (15). */
  categoryTitle: {
    flexShrink: 1,
    lineHeight: 20,
  },
  /** Layout only — type from Subtext (12). */
  categorySubCount: {
    lineHeight: 16,
  },
  groupAddBtn: {
    flexShrink: 0,
  },
  groupAddBtnPressed: {
    opacity: 0.75,
  },
  groupAddRing: {
    width: space[36],
    height: space[36],
    borderRadius: radii.pill,
    borderWidth: 1.5,
    borderColor: colors.primaryBright,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  groupEmpty: {
    paddingVertical: space[8],
    paddingHorizontal: space[4],
  },
});

