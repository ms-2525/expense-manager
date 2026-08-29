import { useFocusEffect, useRouter, type Href } from 'expo-router';
import { useCallback, useMemo, useRef, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { AppHeader, HeaderIconButton } from '@/ui/components/AppHeader';
import { tabBarAccent } from '@/ui/components/tabBarPaint';
import { Button } from '@/ui/components/Button';
import { EmptyState } from '@/ui/components/EmptyState';
import { FilterChipStrip } from '@/ui/components/FilterChipStrip';
import { useTabBarScrollPadding } from '@/ui/components/FloatingTabBar';
import { LoadErrorState } from '@/ui/components/LoadErrorState';
import { Screen } from '@/ui/components/Screen';
import { LoadingSpinner } from '@/ui/components/LoadingSpinner';
import { AnalysisTransactionSheet } from '@/ui/analysis/AnalysisTransactionSheet';
import { useNoticeDialog } from '@/ui/hooks/useNoticeDialog';
import { useOverlayHandoff } from '@/ui/motion';
import { listRefreshPaint } from '@/ui/presentation/listRefreshPaint';
import { masterOptionLabel } from '@/ui/components/transactionFormOptionLabels';
import { useDataMode } from '@/storage/mode/DataModeContext';
import { colors, fonts, fontSize, layout, space } from '@/ui/theme/tokens';

import { ZodError } from 'zod';

import {
  BudgetConstraintError,
  formatBudgetGrainLabel,
  leftoverCardId,
  type BudgetGrain,
} from '../domain';
import type { BudgetWriteInput } from '../storage/store';
import { BudgetCard } from './BudgetCard';
import {
  budgetBreakupTxnTarget,
  budgetCardOpensBreakup,
  budgetCardSheetSubtitle,
  budgetCardShowsEdit,
} from './budgetCardLines';
import { budgetCategoryBoards } from './budgetCategoryBoards';
import {
  BUDGET_CATEGORY_FILTER_CHIP,
  buildBudgetCategoryFilterOptions,
  buildBudgetCategoryFilterTrigger,
  filterBudgetBoardsByCategory,
  filterBudgetSectionsByCategory,
  resolveBudgetCategoryFilter,
  toggleBudgetCategoryFilter,
} from './budgetCategoryFilter';
import { BudgetCategoryFilterSheet } from './BudgetCategoryFilterSheet';
import {
  buildBudgetPageFilterChips,
  isBudgetFlowChipKey,
} from './budgetFlowChips';
import type { BudgetPaintCard } from './budgetPaint';
import { BudgetCategorySection } from './BudgetCategorySection';
import { BudgetEditor, type BudgetEditorTarget } from './BudgetEditor';
import { BudgetGrainSection } from './BudgetGrainSection';
import { BudgetLinkedSheet } from './BudgetLinkedSheet';
import { BudgetBreakupSheet } from './BudgetBreakupSheet';
import { BudgetPaceSheet } from './BudgetPaceSheet';
import { BudgetParentMenuSheet } from './BudgetParentMenuSheet';
import {
  budgetPageViewToggle,
  DEFAULT_BUDGET_PAGE_VIEW,
} from './budgetPageView';
import {
  budgetParentMenuItems,
  budgetShowsLinkedMark,
} from './budgetParentMenu';
import { budgetLinkedScrollY } from './budgetLinkedScroll';
import { budgetWriteNotice } from './budgetNotices';
import { useBudgetPage } from './useBudgetPage';

/** Same flash length as Settings → Subcategories deep-link highlight. */
const LINKED_HIGHLIGHT_MS = 2200;

export function BudgetScreen() {
  const router = useRouter();
  const { userId } = useDataMode();
  const tabBarScrollPad = useTabBarScrollPadding();
  const page = useBudgetPage(userId, true);
  const { showNotice, showError, noticeDialog } = useNoticeDialog();
  const handoff = useOverlayHandoff();
  const [editor, setEditor] = useState<BudgetEditorTarget | null>(null);
  const [saving, setSaving] = useState(false);
  const [linkedCategoryId, setLinkedCategoryId] = useState<string | null>(null);
  const [txnSheetId, setTxnSheetId] = useState<string | null>(null);
  const [txnSheetOpen, setTxnSheetOpen] = useState(false);
  const [txnSheetSubId, setTxnSheetSubId] = useState<string | null>(null);
  const [breakupCard, setBreakupCard] = useState<BudgetPaintCard | null>(null);
  const [highlightCardId, setHighlightCardId] = useState<string | null>(null);
  const [paceCard, setPaceCard] = useState<BudgetPaintCard | null>(null);
  const [menuCard, setMenuCard] = useState<BudgetPaintCard | null>(null);
  const [pageView, setPageView] = useState(DEFAULT_BUDGET_PAGE_VIEW);
  const [categoryFilter, setCategoryFilter] = useState<string[]>([]);
  const [categoryFilterOpen, setCategoryFilterOpen] = useState(false);
  const [categoryGrain, setCategoryGrain] = useState<
    Partial<Record<string, BudgetGrain>>
  >({});
  const scrollRef = useRef<ScrollView>(null);
  const scrollYRef = useRef(0);
  const cardHostRefs = useRef(new Map<string, View>());
  const pendingScrollIdRef = useRef<string | null>(null);

  useFocusEffect(
    useCallback(() => {
      void page.reload();
    }, [page.reload]),
  );

  async function save(input: BudgetWriteInput) {
    const id = editor?.mode === 'edit' ? editor.row.id : null;
    setSaving(true);
    try {
      await page.saveRow(id, input);
      setEditor(null);
    } catch (e) {
      if (e instanceof ZodError) {
        showNotice('Check your details', e.issues[0]?.message ?? 'Please check the form.');
        return;
      }
      if (e instanceof BudgetConstraintError) {
        const name =
          page.categoryOptions.find((o) => o.value === input.categoryId)?.label ??
          'This category';
        const copy = budgetWriteNotice(
          e,
          name,
          page.currencySymbol,
          page.amountFormat,
        );
        showNotice(copy.title, copy.message);
      } else {
        showError('Could not save', e);
      }
    } finally {
      setSaving(false);
    }
  }

  async function remove() {
    if (editor?.mode !== 'edit') return;
    setSaving(true);
    try {
      await page.removeRow(editor.row.id);
      setEditor(null);
    } catch (e) {
      showError('Could not delete', e);
    } finally {
      setSaving(false);
    }
  }

  function findPaintCard(id: string): BudgetPaintCard | null {
    for (const section of page.sections) {
      for (const group of section.groups) {
        if (group.parent.id === id) return group.parent;
        const child = group.children.find((row) => row.id === id);
        if (child) return child;
      }
    }
    return null;
  }

  function dismissSheets() {
    setCategoryFilterOpen(false);
    setMenuCard(null);
    setLinkedCategoryId(null);
    setPaceCard(null);
    setBreakupCard(null);
    setTxnSheetOpen(false);
    setTxnSheetId(null);
    setTxnSheetSubId(null);
  }

  function anySheetOpen() {
    return (
      categoryFilterOpen ||
      menuCard != null ||
      linkedCategoryId != null ||
      paceCard != null ||
      breakupCard != null ||
      txnSheetOpen
    );
  }

  function openCreate() {
    const replacing = anySheetOpen() || editor != null;
    dismissSheets();
    setEditor(null);
    handoff(replacing, () =>
      setEditor({ mode: 'create', flow: page.flow }),
    );
  }

  function openEditor(card: BudgetPaintCard) {
    const row = page.rows.find((r) => r.id === card.id);
    if (!row) return;
    const parent = row.parentBudgetId
      ? page.rows.find((r) => r.id === row.parentBudgetId) ?? null
      : null;
    const replacing = anySheetOpen();
    dismissSheets();
    handoff(replacing, () => {
      setEditor({ mode: 'edit', row, flow: page.flow, parent });
    });
  }

  function openTransactions(
    card: BudgetPaintCard,
    subcategoryId: string | null = null,
  ) {
    const replacing = linkedCategoryId != null || breakupCard != null;
    setLinkedCategoryId(null);
    setBreakupCard(null);
    setTxnSheetSubId(subcategoryId);
    setTxnSheetId(card.id);
    handoff(replacing, () => setTxnSheetOpen(true));
  }

  function onPressBudgetCard(card: BudgetPaintCard) {
    if (
      budgetCardOpensBreakup({
        isLeftover: card.isLeftover,
        parentBudgetId: card.parentBudgetId,
      })
    ) {
      const replacing =
        linkedCategoryId != null || paceCard != null || txnSheetOpen;
      setLinkedCategoryId(null);
      setPaceCard(null);
      setTxnSheetOpen(false);
      setTxnSheetId(null);
      setTxnSheetSubId(null);
      handoff(replacing, () => setBreakupCard(card));
      return;
    }
    openTransactions(card);
  }

  function openBreakupSub(row: {
    storedCardId: string | null;
    subcategoryId: string;
  }) {
    const source = breakupCard;
    if (!source) return;
    const leftoverPaint = source.isLeftover
      ? source
      : findPaintCard(leftoverCardId(source.id));
    const target = budgetBreakupTxnTarget({
      storedCardId: row.storedCardId,
      subcategoryId: row.subcategoryId,
      sourceId: source.id,
      leftoverPaintId: leftoverPaint?.id ?? null,
    });
    const card =
      findPaintCard(target.cardId) ??
      (target.cardId === source.id ? source : null);
    if (!card) {
      openTransactions(source, row.subcategoryId);
      return;
    }
    openTransactions(card, target.subcategoryId);
  }

  function tryScrollToLinkedCard(id: string) {
    if (pendingScrollIdRef.current !== id) return;
    const host = cardHostRefs.current.get(id);
    const scroll = scrollRef.current;
    if (!host || !scroll) return;
    host.measureInWindow((_x, cardY) => {
      (scroll as unknown as View).measureInWindow((_sx, scrollY) => {
        if (pendingScrollIdRef.current !== id) return;
        pendingScrollIdRef.current = null;
        const y = budgetLinkedScrollY(scrollYRef.current, cardY, scrollY);
        scroll.scrollTo({ y, animated: true });
      });
    });
  }

  function focusLinkedCard(card: BudgetPaintCard) {
    setLinkedCategoryId(null);
    pendingScrollIdRef.current = card.id;
    setCategoryFilter((cur) =>
      cur.length === 0 || cur.includes(card.categoryId)
        ? cur
        : [...cur, card.categoryId],
    );
    setCategoryGrain((prev) => ({
      ...prev,
      [card.categoryId]: card.grain,
    }));
    page.ensureGrainOpen(card.grain);
    setHighlightCardId(card.id);
    setTimeout(() => tryScrollToLinkedCard(card.id), 100);
    setTimeout(() => {
      setHighlightCardId((cur) => (cur === card.id ? null : cur));
    }, LINKED_HIGHLIGHT_MS);
  }

  const txnSheetCard = txnSheetId ? findPaintCard(txnSheetId) : null;
  const txnSheetLinesRaw = txnSheetCard
    ? page.linesForCard(txnSheetCard)
    : [];
  const txnSheetLines = txnSheetSubId
    ? txnSheetLinesRaw.filter((line) => line.subcategoryId === txnSheetSubId)
    : txnSheetLinesRaw;
  const txnSheetTitle = txnSheetSubId
    ? (page.subcategories.find((sub) => sub.id === txnSheetSubId)?.name ??
      txnSheetCard?.name ??
      '')
    : (txnSheetCard?.name ?? '');
  const txnSheetTitleIcon =
    (txnSheetSubId
      ? page.subcategories.find((sub) => sub.id === txnSheetSubId)?.icon
      : null) ??
    txnSheetCard?.icon ??
    page.categories.find((c) => c.id === txnSheetCard?.categoryId)?.icon ??
    null;
  const txnSheetSubtitle =
    txnSheetCard?.clipStartIso && txnSheetCard.clipEndIso
      ? budgetCardSheetSubtitle({
          flow: txnSheetCard.flow,
          grain: txnSheetCard.grain,
          startIso: txnSheetCard.clipStartIso,
          endIso: txnSheetCard.clipEndIso,
          dateFormat: page.dateFormat,
        })
      : 'Not active in this box';

  function openAddSub(card: BudgetPaintCard) {
    const row = page.rows.find((r) => r.id === card.id);
    if (!row) return;
    setEditor({ mode: 'create-sub', parent: row, flow: page.flow });
  }

  function parentCount(categoryId: string): number {
    return page.rows.filter(
      (r) => r.categoryId === categoryId && r.parentBudgetId == null,
    ).length;
  }

  function linkedRows(categoryId: string): BudgetPaintCard[] {
    const ids = new Set(
      page.rows
        .filter((r) => r.categoryId === categoryId && r.parentBudgetId == null)
        .map((r) => r.id),
    );
    const out: BudgetPaintCard[] = [];
    for (const section of page.sections) {
      for (const group of section.groups) {
        if (ids.has(group.parent.id)) out.push(group.parent);
      }
    }
    return out;
  }

  const editorParentId =
    editor?.mode === 'create-sub'
      ? editor.parent.id
      : editor?.mode === 'edit'
        ? editor.row.parentBudgetId ?? editor.row.id
        : null;
  const editorCategoryId =
    editor?.mode === 'create-sub'
      ? editor.parent.categoryId
      : editor?.mode === 'edit'
        ? editor.row.categoryId
        : null;
  const slicedSubIds = new Set(
    page.rows
      .filter((r) => r.parentBudgetId === editorParentId && r.subcategoryId)
      .map((r) => r.subcategoryId as string),
  );
  if (editor?.mode === 'edit' && editor.row.subcategoryId) {
    slicedSubIds.delete(editor.row.subcategoryId);
  }
  const subcategoryOptions = page.subcategories
    .filter(
      (sub) =>
        sub.categoryId === editorCategoryId && !slicedSubIds.has(sub.id),
    )
    .map((sub) => ({
      value: sub.id,
      label: masterOptionLabel(sub.icon, sub.name),
    }));

  const hasCards = page.sections.some((s) => s.groups.length > 0);
  const boards = useMemo(
    () => budgetCategoryBoards(page.sections, page.categories),
    [page.sections, page.categories],
  );
  const categoryFilterIds = resolveBudgetCategoryFilter(
    categoryFilter,
    boards,
  );
  const categoryFilterChips = useMemo(
    () => buildBudgetCategoryFilterOptions(boards),
    [boards],
  );
  const categoryChip = useMemo(
    () => buildBudgetCategoryFilterTrigger(boards, categoryFilterIds),
    [boards, categoryFilterIds],
  );
  const pageChips = useMemo(() => {
    const chips = buildBudgetPageFilterChips({
      flowChips: page.flowChips,
      flow: page.flow,
      categoryChip,
    });
    if (!categoryChip.selected) return chips;
    return chips.map((chip) =>
      chip.key === BUDGET_CATEGORY_FILTER_CHIP
        ? {
            ...chip,
            onClear: () => setCategoryFilter([]),
            clearAccessibilityLabel: 'Clear category filter',
          }
        : chip,
    );
  }, [page.flowChips, page.flow, categoryChip]);
  const visibleBoards = useMemo(
    () => filterBudgetBoardsByCategory(boards, categoryFilterIds),
    [boards, categoryFilterIds],
  );
  const visibleSections = useMemo(
    () => filterBudgetSectionsByCategory(page.sections, categoryFilterIds),
    [page.sections, categoryFilterIds],
  );
  const hasVisibleCards =
    pageView === 'category'
      ? visibleBoards.length > 0
      : visibleSections.some((section) => section.groups.length > 0);
  const viewToggle = budgetPageViewToggle(pageView);

  const paint = listRefreshPaint({
    loading: page.loading,
    error: page.error,
    rowCount: page.rows.length,
  });

  const headerRight = (
    <>
      <HeaderIconButton
        icon={viewToggle.icon}
        accessibilityLabel={viewToggle.accessibilityLabel}
        onPress={() =>
          setPageView((cur) => (cur === 'time' ? 'category' : 'time'))
        }
      />
      <HeaderIconButton
        icon="add-outline"
        accessibilityLabel="Add budget"
        onPress={openCreate}
      />
    </>
  );

  if (paint === 'loading') {
    return (
      <Screen edges={['top', 'left', 'right']}>
        <AppHeader
          title="Budget"
          titleColor={tabBarAccent('budget')}
          right={headerRight}
        />
        <View style={styles.center}>
          <LoadingSpinner />
        </View>
      </Screen>
    );
  }

  if (paint === 'error') {
    return (
      <Screen edges={['top', 'left', 'right']}>
        <AppHeader title="Budget" titleColor={tabBarAccent('budget')} />
        <LoadErrorState
          title="Could not load budgets"
          body={page.error ?? 'Could not load budgets.'}
          onRetry={() => void page.reload()}
        />
      </Screen>
    );
  }

  return (
    <Screen edges={['top', 'left', 'right']}>
      <AppHeader
        title="Budget"
        titleColor={tabBarAccent('budget')}
        right={headerRight}
      />
      <FilterChipStrip
        chips={pageChips}
        onSelect={(key) => {
          if (isBudgetFlowChipKey(key)) {
            page.setFlow(key);
            return;
          }
          if (key === BUDGET_CATEGORY_FILTER_CHIP) {
            setCategoryFilterOpen(true);
          }
        }}
        style={styles.chips}
      />
      {page.error ? <Text style={styles.error}>{page.error}</Text> : null}
      <ScrollView
        ref={scrollRef}
        style={styles.flex}
        contentContainerStyle={[styles.scroll, { paddingBottom: tabBarScrollPad }]}
        showsVerticalScrollIndicator={false}
        removeClippedSubviews={false}
        scrollEventThrottle={16}
        onScroll={(e) => {
          scrollYRef.current = e.nativeEvent.contentOffset.y;
        }}
      >
        {!hasCards ? (
          <EmptyState
            icon="pie-chart-outline"
            title="No budgets yet"
            body="Set a category amount for a day, week, month, quarter, half-year, or year. Postings in that box fill the bar."
            actionLabel="Add budget"
            onAction={openCreate}
          />
        ) : null}
        {hasCards && !hasVisibleCards ? (
          <EmptyState
            icon="filter-outline"
            title="No budgets in this filter"
            body="Open Categories and pick one or more, or clear the filter to see every card."
          />
        ) : null}
        {pageView === 'category'
          ? visibleBoards.map((board) => (
              <BudgetCategorySection
                key={board.categoryId}
                board={board}
                selectedGrain={categoryGrain[board.categoryId]}
                onSelectGrain={(grain) =>
                  setCategoryGrain((prev) => ({
                    ...prev,
                    [board.categoryId]: grain,
                  }))
                }
                onStepOlder={(grain) => page.stepGrain(grain, 1)}
                onStepNewer={(grain) => page.stepGrain(grain, -1)}
                onPressMenu={setMenuCard}
                showLinkedMark={budgetShowsLinkedMark(
                  parentCount(board.categoryId),
                )}
              >
                {(slot, grainChips) => (
                  <View
                    key={slot.group.parent.id}
                    collapsable={false}
                    ref={(node) => {
                      const id = slot.group.parent.id;
                      if (node) cardHostRefs.current.set(id, node);
                      else cardHostRefs.current.delete(id);
                    }}
                    onLayout={() =>
                      tryScrollToLinkedCard(slot.group.parent.id)
                    }
                  >
                    <BudgetCard
                      group={slot.group}
                      grainChips={grainChips}
                      showLeadingEmoji={false}
                      currencySymbol={page.currencySymbol}
                      amountFormat={page.amountFormat}
                      dateFormat={page.dateFormat}
                      onPressParent={onPressBudgetCard}
                      onPressChild={onPressBudgetCard}
                      highlighted={
                        highlightCardId === slot.group.parent.id
                      }
                      onPressPercent={setPaceCard}
                    />
                  </View>
                )}
              </BudgetCategorySection>
            ))
          : visibleSections.map((section) => {
          const collapsed = page.collapsed.has(section.grain);
          const empty = section.groups.length === 0;
          return (
            <BudgetGrainSection
              key={section.grain}
              grain={section.grain}
              label={section.label}
              range={section.range}
              ok={section.ok}
              warning={section.warning}
              red={section.red}
              exceeded={section.exceeded}
              collapsed={collapsed}
              canStepOlder={section.canStepOlder}
              canStepNewer={section.canStepNewer}
              empty={empty}
              onToggle={() => page.toggleCollapsed(section.grain)}
              onStepOlder={() => page.stepGrain(section.grain, 1)}
              onStepNewer={() => page.stepGrain(section.grain, -1)}
            >
              {section.groups.map((group) => (
                <View
                  key={group.parent.id}
                  collapsable={false}
                  ref={(node) => {
                    if (node) cardHostRefs.current.set(group.parent.id, node);
                    else cardHostRefs.current.delete(group.parent.id);
                  }}
                  onLayout={() => tryScrollToLinkedCard(group.parent.id)}
                >
                  <BudgetCard
                    group={group}
                    currencySymbol={page.currencySymbol}
                    amountFormat={page.amountFormat}
                    dateFormat={page.dateFormat}
                    onPressParent={onPressBudgetCard}
                    onPressChild={onPressBudgetCard}
                    onPressMenu={setMenuCard}
                    highlighted={highlightCardId === group.parent.id}
                    onPressPercent={setPaceCard}
                    showLinkedMark={budgetShowsLinkedMark(
                      parentCount(group.parent.categoryId),
                    )}
                  />
                </View>
              ))}
            </BudgetGrainSection>
          );
        })}
      </ScrollView>
      <BudgetEditor
        key={
          editor == null
            ? 'closed'
            : editor.mode === 'edit'
              ? `edit-${editor.row.id}`
              : editor.mode === 'create-sub'
                ? `sub-${editor.parent.id}`
                : `create-${editor.flow}`
        }
        visible={editor != null}
        target={editor}
        categoryOptions={page.categoryOptions}
        subcategoryOptions={subcategoryOptions}
        fyStartMonth={page.fyStartMonth}
        amountFormat={page.amountFormat}
        dateFormat={page.dateFormat}
        currencySymbol={page.currencySymbol}
        saving={saving}
        onDismiss={() => setEditor(null)}
        onSave={save}
        onDelete={remove}
      />
      <BudgetCategoryFilterSheet
        visible={categoryFilterOpen}
        chips={categoryFilterChips}
        selectedKeys={categoryFilterIds}
        onToggle={(key) =>
          setCategoryFilter((cur) => toggleBudgetCategoryFilter(cur, key))
        }
        onDismiss={() => setCategoryFilterOpen(false)}
      />
      <BudgetParentMenuSheet
        visible={menuCard != null}
        title={menuCard?.name ?? ''}
        items={
          menuCard
            ? budgetParentMenuItems({
                showAdd: true,
                linkedCount: parentCount(menuCard.categoryId),
              })
            : []
        }
        onDismiss={() => setMenuCard(null)}
        onSelect={(action) => {
          const card = menuCard;
          setMenuCard(null);
          if (!card) return;
          if (action === 'add-sub') {
            handoff(true, () => openAddSub(card));
          }
          if (action === 'linked') {
            handoff(true, () => setLinkedCategoryId(card.categoryId));
          }
        }}
      />
      <BudgetLinkedSheet
        visible={linkedCategoryId != null}
        rows={linkedCategoryId ? linkedRows(linkedCategoryId) : []}
        currencySymbol={page.currencySymbol}
        amountFormat={page.amountFormat}
        dateFormat={page.dateFormat}
        onDismiss={() => setLinkedCategoryId(null)}
        onPressRow={focusLinkedCard}
      />
      <BudgetPaceSheet
        visible={paceCard != null}
        card={paceCard}
        titleIcon={
          paceCard
            ? (page.categories.find((c) => c.id === paceCard.categoryId)?.icon ??
              paceCard.icon)
            : null
        }
        currencySymbol={page.currencySymbol}
        amountFormat={page.amountFormat}
        onDismiss={() => setPaceCard(null)}
        onEdit={
          paceCard && budgetCardShowsEdit(paceCard)
            ? () => openEditor(paceCard)
            : undefined
        }
      />
      <BudgetBreakupSheet
        visible={breakupCard != null}
        title={breakupCard?.name ?? ''}
        titleIcon={
          breakupCard
            ? (page.categories.find((c) => c.id === breakupCard.categoryId)
                ?.icon ?? breakupCard.icon)
            : null
        }
        grainLabel={
          breakupCard ? formatBudgetGrainLabel(breakupCard.grain) : null
        }
        envelope={breakupCard}
        rows={breakupCard ? page.breakupRowsForCard(breakupCard) : []}
        currencySymbol={page.currencySymbol}
        amountFormat={page.amountFormat}
        onDismiss={() => setBreakupCard(null)}
        onShowAll={() => {
          if (breakupCard) openTransactions(breakupCard);
        }}
        onPressRow={openBreakupSub}
        onEdit={
          breakupCard && budgetCardShowsEdit(breakupCard)
            ? () => openEditor(breakupCard)
            : undefined
        }
      />
      <AnalysisTransactionSheet
        visible={txnSheetOpen && txnSheetCard != null}
        title={txnSheetTitle}
        titleIcon={txnSheetTitleIcon}
        compactHeader
        subtitle={txnSheetSubtitle}
        currencySymbol={page.currencySymbol}
        amountDisplayFormat={page.amountFormat}
        dateDisplayFormat={page.dateFormat}
        transactions={txnSheetLines}
        groupByDay
        onClose={() => {
          setTxnSheetOpen(false);
          setTxnSheetSubId(null);
        }}
        onReopen={() => setTxnSheetOpen(true)}
        onPressTransaction={(transactionId) =>
          router.push(`/transactions/${transactionId}` as Href)
        }
        footer={
          txnSheetCard && budgetCardShowsEdit(txnSheetCard) ? (
            <View style={styles.sheetFooter}>
              <Button
                label="Edit budget"
                variant="primary"
                onPress={() => {
                  openEditor(txnSheetCard);
                }}
              />
            </View>
          ) : undefined
        }
      />
      {noticeDialog}
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  chips: { marginBottom: space[14] },
  error: {
    fontFamily: fonts.medium,
    fontSize: fontSize.sm,
    color: colors.moneyNegative,
    marginBottom: space[8],
  },
  scroll: { gap: space[12] },
  sheetFooter: {
    paddingHorizontal: layout.screenHorizontalPadding,
    paddingTop: space[12],
    paddingBottom: space[14],
  },
});
