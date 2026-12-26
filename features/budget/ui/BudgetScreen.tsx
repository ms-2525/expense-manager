import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useMemo, useRef, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { AppHeader, HeaderIconButton } from '@/ui/components/AppHeader';
import { tabBarAccent } from '@/ui/components/tabBarPaint';
import { EmptyState } from '@/ui/components/EmptyState';
import { FilterChipStrip } from '@/ui/components/FilterChipStrip';
import { useTabBarScrollPadding } from '@/ui/components/FloatingTabBar';
import { LoadErrorState } from '@/ui/components/LoadErrorState';
import { Screen } from '@/ui/components/Screen';
import { LoadingSpinner } from '@/ui/components/LoadingSpinner';
import { useNoticeDialog } from '@/ui/hooks/useNoticeDialog';
import { SwapFadeView, useOverlayHandoff } from '@/ui/motion';
import { listRefreshPaint } from '@/ui/presentation/listRefreshPaint';
import { useDataMode } from '@/storage/mode/DataModeContext';
import { colors, fonts, fontSize, space } from '@/ui/theme/tokens';

import {
  formatBudgetGrainLabel,
  leftoverCardId,
  type BudgetGrain,
} from '../domain';
import { BudgetCard } from './BudgetCard';
import {
  budgetBreakupTxnTarget,
  budgetCardOpensBreakup,
  budgetCardShowsEdit,
  findBudgetPaintCard,
} from './budgetCardLines';
import { budgetDrillHref } from './budgetDrillRoute';
import {
  budgetEditTargetForCard,
  budgetEditorSubcategoryOptions,
} from './budgetEditorTargets';
import { useBudgetEditorActions } from './useBudgetEditorActions';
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
import { BudgetEditor } from './BudgetEditor';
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
  const { editor, setEditor, saving, save, remove } = useBudgetEditorActions({
    page,
    showNotice,
    showError,
  });
  const [linkedCategoryId, setLinkedCategoryId] = useState<string | null>(null);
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

  function dismissSheets() {
    setCategoryFilterOpen(false);
    setMenuCard(null);
    setLinkedCategoryId(null);
    setPaceCard(null);
    setBreakupCard(null);
  }

  function anySheetOpen() {
    return (
      categoryFilterOpen ||
      menuCard != null ||
      linkedCategoryId != null ||
      paceCard != null ||
      breakupCard != null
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
    const target = budgetEditTargetForCard(page, card);
    if (!target) return;
    const replacing = anySheetOpen();
    dismissSheets();
    handoff(replacing, () => setEditor(target));
  }

  function openTransactions(
    card: BudgetPaintCard,
    subcategoryId: string | null = null,
  ) {
    const replacing = linkedCategoryId != null || breakupCard != null;
    setLinkedCategoryId(null);
    setBreakupCard(null);
    const href = budgetDrillHref({
      cardId: card.id,
      subcategoryId,
      flow: page.flow,
      offsets: page.offsets,
    });
    handoff(replacing, () => router.push(href));
  }

  function onPressBudgetCard(card: BudgetPaintCard) {
    if (
      budgetCardOpensBreakup({
        isLeftover: card.isLeftover,
        parentBudgetId: card.parentBudgetId,
      })
    ) {
      const replacing = linkedCategoryId != null || paceCard != null;
      setLinkedCategoryId(null);
      setPaceCard(null);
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
      : findBudgetPaintCard(page.sections, leftoverCardId(source.id));
    const target = budgetBreakupTxnTarget({
      storedCardId: row.storedCardId,
      subcategoryId: row.subcategoryId,
      sourceId: source.id,
      leftoverPaintId: leftoverPaint?.id ?? null,
    });
    const card =
      findBudgetPaintCard(page.sections, target.cardId) ??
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

  const subcategoryOptions = budgetEditorSubcategoryOptions(page, editor);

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
  const budgetSwapKey = [
    pageView,
    page.flow,
    categoryFilterIds.join(','),
    JSON.stringify(categoryGrain),
    JSON.stringify(page.offsets),
  ].join('|');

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
      <SwapFadeView swapKey={budgetSwapKey} style={styles.flex}>
      <ScrollView
        ref={scrollRef}
        style={styles.flex}
        contentContainerStyle={[styles.scroll, { paddingBottom: tabBarScrollPad }]}
        showsVerticalScrollIndicator={false}
        overScrollMode="never"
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
      </SwapFadeView>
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
});
