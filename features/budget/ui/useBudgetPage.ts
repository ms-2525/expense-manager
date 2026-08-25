import { useCallback, useMemo, useState } from 'react';

import {
  DEFAULT_DATE_DISPLAY_FORMAT,
  DEFAULT_FY_START_MONTH,
  type DateDisplayFormat,
} from '@/domain/dates';
import {
  DEFAULT_AMOUNT_DISPLAY_FORMAT,
  type AmountDisplayFormat,
} from '@/domain/money';
import {
  getUserProfile,
  listAllSubcategories,
  listAnalysisLines,
  listCategories,
  openAppDatabase,
  type Category,
  type Subcategory,
} from '@/storage/local';
import { useSoftRefreshLoading } from '@/ui/hooks/useSoftRefreshLoading';

import {
  BUDGET_GRAINS,
  buildBudgetBox,
  project,
  sortCards,
  type BudgetFlow,
  type BudgetGrain,
  type BudgetProjectInput,
  type BudgetSortedGroup,
  type BudgetSpendLine,
} from '../domain';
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
  groups: BudgetSortedGroup[];
};

function categoryFlow(cat: Category): BudgetFlow | null {
  if (cat.kind === 'income') return 'income';
  if (cat.kind === 'expense' && cat.isInvestment) return 'investment';
  if (cat.kind === 'expense') return 'expense';
  return null;
}

export function useBudgetPage(userId: string | null, enterReady: boolean) {
  const { loading, setLoading, beginSoftLoad, markSoftPainted } =
    useSoftRefreshLoading();
  const [error, setError] = useState<string | null>(null);
  const [flow, setFlow] = useState<BudgetFlow>('expense');
  const [offsets, setOffsets] = useState<Record<BudgetGrain, number>>(() =>
    Object.fromEntries(BUDGET_GRAINS.map((g) => [g, 0])) as Record<
      BudgetGrain,
      number
    >,
  );
  const [collapsed, setCollapsed] = useState<Set<BudgetGrain>>(new Set());
  const [rows, setRows] = useState<BudgetRow[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [subcategories, setSubcategories] = useState<Subcategory[]>([]);
  const [lines, setLines] = useState<BudgetSpendLine[]>([]);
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

      const boxes = BUDGET_GRAINS.map((grain) =>
        buildBudgetBox(grain, fy, offsets[grain]),
      );
      const startIso = boxes.reduce(
        (min, box) => (box.startIso < min ? box.startIso : min),
        boxes[0]!.startIso,
      );
      const endIso = boxes.reduce(
        (max, box) => (box.endIso > max ? box.endIso : max),
        boxes[0]!.endIso,
      );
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
    return BUDGET_GRAINS.map((grain) => {
      const box = buildBudgetBox(grain, fyStartMonth, offsets[grain]);
      const definitions: BudgetProjectInput[] = [];
      for (const row of rows) {
        if (row.grain !== grain) continue;
        const cat = catById.get(row.categoryId);
        if (!cat) continue;
        const rowFlow = categoryFlow(cat);
        if (rowFlow !== flow) continue;
        definitions.push({
          ...row,
          flow: rowFlow,
          name: row.subcategoryId
            ? (subById.get(row.subcategoryId)?.name ?? 'Sub-category')
            : cat.name,
        });
      }
      const projected = project({
        definitions,
        lines,
        window: {
          grain,
          startIso: box.startIso,
          endIso: box.endIso,
        },
      });
      const groups = sortCards(projected);
      let ok = 0;
      let warning = 0;
      let red = 0;
      for (const group of groups) {
        const cards = [group.parent, ...group.children];
        for (const card of cards) {
          const bucket = budgetToneBucket(card.tone);
          if (!card.active || bucket == null) continue;
          if (bucket === 'ok') ok += 1;
          else if (bucket === 'warning') warning += 1;
          else red += 1;
        }
      }
      return {
        grain,
        label: box.label,
        range: box.range,
        startIso: box.startIso,
        endIso: box.endIso,
        ok,
        warning,
        red,
        groups,
      };
    });
  }, [rows, lines, catById, subById, flow, fyStartMonth, offsets]);

  const categoryOptions = useMemo(
    () =>
      categories
        .filter((cat) => categoryFlow(cat) === flow && !cat.isSystem)
        .map((cat) => ({ value: cat.id, label: cat.name })),
    [categories, flow],
  );

  function stepGrain(grain: BudgetGrain, delta: number) {
    setOffsets((prev) => ({ ...prev, [grain]: prev[grain] + delta }));
  }

  function toggleCollapsed(grain: BudgetGrain) {
    setCollapsed((prev) => {
      const next = new Set(prev);
      if (next.has(grain)) next.delete(grain);
      else next.add(grain);
      return next;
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

  return {
    loading,
    error,
    flow,
    setFlow,
    sections,
    collapsed,
    toggleCollapsed,
    stepGrain,
    categoryOptions,
    rows,
    subcategories,
    fyStartMonth,
    currencySymbol,
    amountFormat,
    dateFormat,
    reload,
    saveRow,
    removeRow,
  };
}
