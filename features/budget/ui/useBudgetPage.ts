import { useCallback, useMemo, useState } from 'react';

import {
  DEFAULT_DATE_DISPLAY_FORMAT,
  DEFAULT_FY_START_MONTH,
  todayIsoLocal,
  type DateDisplayFormat,
} from '@/domain/dates';
import {
  DEFAULT_AMOUNT_DISPLAY_FORMAT,
  type AmountDisplayFormat,
} from '@/domain/money';
import type { AnalysisLine } from '@/domain/analysis';
import {
  getUserProfile,
  listAllSubcategories,
  listAnalysisLines,
  listCategories,
  openAppDatabase,
  type Category,
  type Subcategory,
} from '@/storage/local';
import { masterOptionLabel } from '@/ui/components/transactionFormOptionLabels';
import { useSoftRefreshLoading } from '@/ui/hooks/useSoftRefreshLoading';

import {
  BUDGET_GRAINS,
  budgetCategoryFlow,
  budgetGrainCanStep,
  budgetStepperBounds,
  buildBudgetBox,
  clampBudgetGrainOffset,
  countBudgetsByFlow,
  project,
  sliceSubIdsForParent,
  sortCards,
  type BudgetDateRange,
  type BudgetFlow,
  type BudgetGrain,
  type BudgetProjectInput,
  type BudgetProjection,
} from '../domain';
import {
  leftoverOtherSubCount,
  leftoverSliceLabel,
} from './budgetFillCopy';
import { buildBudgetFlowChips } from './budgetFlowChips';
import { filterLinesForBudgetCard, budgetBreakupRows } from './budgetCardLines';
import { budgetPeriodRangeCopy } from './budgetPeriodRange';
import {
  defaultCollapsedBudgetGrains,
  openCollapsedBudgetGrain,
  toggleCollapsedBudgetGrain,
} from './budgetGrainCollapse';
import {
  budgetCardIcon,
  type BudgetPaintCard,
  type BudgetPaintGroup,
} from './budgetPaint';
import { budgetToneBucket } from './budgetTone';
import {
  createBudget,
  deleteBudget,
  listBudgets,
  updateBudget,
  type BudgetRow,
  type BudgetWriteInput,
} from '../storage/store';

export type BudgetSectionView = {
  grain: BudgetGrain;
  label: string;
  range: string;
  startIso: string;
  endIso: string;
  ok: number;
  warning: number;
  red: number;
  exceeded: number;
  canStepOlder: boolean;
  canStepNewer: boolean;
  groups: BudgetPaintGroup[];
};

export function useBudgetPage(userId: string | null, enterReady: boolean) {
  const { loading, setLoading, beginSoftLoad, markSoftPainted } =
    useSoftRefreshLoading();
  const [error, setError] = useState<string | null>(null);
  const [flow, setFlowState] = useState<BudgetFlow>('expense');
  const [offsets, setOffsets] = useState<Record<BudgetGrain, number>>(() =>
    Object.fromEntries(BUDGET_GRAINS.map((g) => [g, 0])) as Record<
      BudgetGrain,
      number
    >,
  );
  const [collapsedOverride, setCollapsedOverride] =
    useState<Set<BudgetGrain> | null>(null);
  const [rows, setRows] = useState<BudgetRow[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [subcategories, setSubcategories] = useState<Subcategory[]>([]);
  const [lines, setLines] = useState<AnalysisLine[]>([]);
  const [fyStartMonth, setFyStartMonth] = useState(DEFAULT_FY_START_MONTH);
  const [currencySymbol, setCurrencySymbol] = useState('₹');
  const [amountFormat, setAmountFormat] = useState<AmountDisplayFormat>(
    DEFAULT_AMOUNT_DISPLAY_FORMAT,
  );
  const [dateFormat, setDateFormat] = useState<DateDisplayFormat>(
    DEFAULT_DATE_DISPLAY_FORMAT,
  );

  const reload = useCallback(async () => {
    if (!enterReady) return;
    if (!userId) {
      setLoading(false);
      return;
    }
    beginSoftLoad('budget');
    setError(null);
    try {
      const db = await openAppDatabase();
      const profile = await getUserProfile(db, userId);
      const fy = profile?.fyStartMonth ?? DEFAULT_FY_START_MONTH;
      setFyStartMonth(fy);
      setCurrencySymbol(profile?.currencySymbol ?? '₹');
      setAmountFormat(
        profile?.amountDisplayFormat ?? DEFAULT_AMOUNT_DISPLAY_FORMAT,
      );
      setDateFormat(profile?.dateDisplayFormat ?? DEFAULT_DATE_DISPLAY_FORMAT);

      const [budgetRows, cats, subs] = await Promise.all([
        listBudgets(db, userId),
        listCategories(db, userId, { allAccounts: true }),
        listAllSubcategories(db, userId, { allAccounts: true }),
      ]);
      setRows(budgetRows);
      setCategories(cats);
      setSubcategories(subs);

      const todayIso = todayIsoLocal();
      const boxes = BUDGET_GRAINS.map((grain) =>
        buildBudgetBox(grain, fy, offsets[grain]),
      );
      let startIso = boxes.reduce(
        (min, box) => (box.startIso < min ? box.startIso : min),
        boxes[0]!.startIso,
      );
      let endIso = boxes.reduce(
        (max, box) => (box.endIso > max ? box.endIso : max),
        boxes[0]!.endIso,
      );
      for (const row of budgetRows) {
        if (row.startIso < startIso) startIso = row.startIso;
        const rowEnd = row.endIso ?? todayIso;
        if (rowEnd > endIso) endIso = rowEnd;
      }
      if (endIso > todayIso) endIso = todayIso;
      const analysisLines = await listAnalysisLines(db, userId, startIso, endIso);
      setLines(analysisLines);
      markSoftPainted('budget');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not load budgets.');
    } finally {
      setLoading(false);
    }
  }, [
    userId,
    enterReady,
    offsets,
    beginSoftLoad,
    markSoftPainted,
    setLoading,
  ]);

  const catById = useMemo(() => {
    const map = new Map<string, Category>();
    for (const cat of categories) map.set(cat.id, cat);
    return map;
  }, [categories]);

  const subById = useMemo(() => {
    const map = new Map<string, Subcategory>();
    for (const sub of subcategories) map.set(sub.id, sub);
    return map;
  }, [subcategories]);

  const sections: BudgetSectionView[] = useMemo(() => {
    const rowById = new Map(rows.map((row) => [row.id, row]));
    const todayIso = todayIsoLocal();
    return BUDGET_GRAINS.map((grain) => {
      const definitions = projectInputsForGrain(
        rows,
        grain,
        catById,
        subById,
        flow,
      );
      const bounds = budgetStepperBounds(
        dateRangesForGrain(rows, grain, catById, flow),
        todayIso,
      );
      const offset = clampBudgetGrainOffset({
        grain,
        fyStartMonth,
        offset: offsets[grain],
        bounds,
      });
      const box = buildBudgetBox(grain, fyStartMonth, offset);
      const projected = project({
        definitions,
        lines,
        window: {
          grain,
          startIso: box.startIso,
          endIso: box.endIso,
        },
        todayIso: todayIsoLocal(),
      });
      const paint = (card: BudgetProjection): BudgetPaintCard => {
        if (card.isLeftover) {
          const sliced = sliceSubIdsForParent(
            definitions,
            card.parentBudgetId ?? '',
          );
          return {
            ...card,
            name: leftoverSliceLabel(
              leftoverOtherSubCount(card.categoryId, sliced, subcategories),
            ),
            icon: null,
          };
        }
        const row = rowById.get(card.id);
        return {
          ...card,
          icon: budgetCardIcon({
            subcategoryId: row?.subcategoryId,
            categoryIcon: catById.get(card.categoryId)?.icon,
            subcategoryIcon: row?.subcategoryId
              ? subById.get(row.subcategoryId)?.icon
              : undefined,
          }),
        };
      };
      const groups: BudgetPaintGroup[] = sortCards(projected).map((group) => ({
        parent: paint(group.parent),
        children: group.children.map(paint),
      }));
      let ok = 0;
      let warning = 0;
      let red = 0;
      let exceeded = 0;
      for (const group of groups) {
        const cards = [group.parent, ...group.children];
        for (const card of cards) {
          const bucket = budgetToneBucket(card.tone);
          if (!card.active || bucket == null) continue;
          if (bucket === 'ok') ok += 1;
          else if (bucket === 'warning') warning += 1;
          else if (bucket === 'exceeded') exceeded += 1;
          else red += 1;
        }
      }
      const stepArgs = {
        grain,
        fyStartMonth,
        offset,
        bounds,
      };
      return {
        grain,
        label: box.label,
        range: budgetPeriodRangeCopy(
          box.startIso,
          box.endIso,
          dateFormat,
          grain,
        ),
        startIso: box.startIso,
        endIso: box.endIso,
        ok,
        warning,
        red,
        exceeded,
        canStepOlder: budgetGrainCanStep({ ...stepArgs, direction: 1 }),
        canStepNewer: budgetGrainCanStep({ ...stepArgs, direction: -1 }),
        groups,
      };
    });
  }, [
    rows,
    lines,
    catById,
    subById,
    subcategories,
    flow,
    fyStartMonth,
    offsets,
    dateFormat,
  ]);

  const flowChips = useMemo(
    () => buildBudgetFlowChips(countBudgetsByFlow(rows, catById)),
    [rows, catById],
  );

  const collapsed = useMemo(
    () => collapsedOverride ?? defaultCollapsedBudgetGrains(sections),
    [collapsedOverride, sections],
  );

  function setFlow(next: BudgetFlow) {
    setFlowState(next);
    setCollapsedOverride(null);
  }

  const categoryOptions = useMemo(
    () =>
      categories
        .filter((cat) => budgetCategoryFlow(cat) === flow && !cat.isSystem)
        .map((cat) => ({
          value: cat.id,
          label: masterOptionLabel(cat.icon, cat.name),
        })),
    [categories, flow],
  );

  function stepGrain(grain: BudgetGrain, delta: number) {
    const bounds = budgetStepperBounds(
      dateRangesForGrain(rows, grain, catById, flow),
      todayIsoLocal(),
    );
    setOffsets((prev) => {
      const current = clampBudgetGrainOffset({
        grain,
        fyStartMonth,
        offset: prev[grain],
        bounds,
      });
      const next = clampBudgetGrainOffset({
        grain,
        fyStartMonth,
        offset: current + delta,
        bounds,
      });
      return { ...prev, [grain]: next };
    });
  }

  function toggleCollapsed(grain: BudgetGrain) {
    setCollapsedOverride((prev) =>
      toggleCollapsedBudgetGrain(
        prev ?? defaultCollapsedBudgetGrains(sections),
        grain,
      ),
    );
  }

  function ensureGrainOpen(grain: BudgetGrain) {
    setCollapsedOverride((prev) => {
      const current = prev ?? defaultCollapsedBudgetGrains(sections);
      if (!current.has(grain)) return prev;
      return openCollapsedBudgetGrain(current, grain);
    });
  }

  async function saveRow(id: string | null, input: BudgetWriteInput) {
    if (!userId) return;
    const db = await openAppDatabase();
    if (id) await updateBudget(db, userId, id, input);
    else await createBudget(db, userId, input);
    await reload();
  }

  async function removeRow(id: string) {
    if (!userId) return;
    const db = await openAppDatabase();
    await deleteBudget(db, userId, id);
    await reload();
  }

  function linesForCard(card: BudgetPaintCard): AnalysisLine[] {
    const definitions = projectInputsForGrain(
      rows,
      card.grain,
      catById,
      subById,
      flow,
    );
    return filterLinesForBudgetCard({
      card,
      definitions,
      lines,
    });
  }

  function breakupRowsForCard(card: BudgetPaintCard) {
    const definitions = projectInputsForGrain(
      rows,
      card.grain,
      catById,
      subById,
      flow,
    );
    return budgetBreakupRows({
      card,
      definitions,
      lines,
      subcategories,
    });
  }

  return {
    loading,
    error,
    flow,
    setFlow,
    flowChips,
    sections,
    collapsed,
    toggleCollapsed,
    ensureGrainOpen,
    stepGrain,
    offsets,
    categoryOptions,
    categories,
    rows,
    subcategories,
    fyStartMonth,
    currencySymbol,
    amountFormat,
    dateFormat,
    reload,
    saveRow,
    removeRow,
    linesForCard,
    breakupRowsForCard,
  };
}

function projectInputsForGrain(
  rows: readonly BudgetRow[],
  grain: BudgetGrain,
  catById: ReadonlyMap<string, Category>,
  subById: ReadonlyMap<string, Subcategory>,
  flow: BudgetFlow,
): BudgetProjectInput[] {
  const definitions: BudgetProjectInput[] = [];
  for (const row of rows) {
    if (row.grain !== grain) continue;
    const cat = catById.get(row.categoryId);
    if (!cat) continue;
    const rowFlow = budgetCategoryFlow(cat);
    if (rowFlow !== flow) continue;
    const sub = row.subcategoryId
      ? subById.get(row.subcategoryId)
      : undefined;
    definitions.push({
      ...row,
      flow: rowFlow,
      name: row.subcategoryId ? (sub?.name ?? 'Sub-category') : cat.name,
    });
  }
  return definitions;
}

function dateRangesForGrain(
  rows: readonly BudgetRow[],
  grain: BudgetGrain,
  catById: ReadonlyMap<string, Category>,
  flow: BudgetFlow,
): BudgetDateRange[] {
  const ranges: BudgetDateRange[] = [];
  for (const row of rows) {
    if (row.grain !== grain) continue;
    const cat = catById.get(row.categoryId);
    if (!cat || budgetCategoryFlow(cat) !== flow) continue;
    ranges.push({ startIso: row.startIso, endIso: row.endIso });
  }
  return ranges;
}
