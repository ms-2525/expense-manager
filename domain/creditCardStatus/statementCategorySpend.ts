/**
 * Statement cycle charges → category / sub rows (largest |amount| first).
 * Amounts are account `deltaMinor` (same sign as Cycle charges).
 */

import {
  ANALYSIS_NONE_SUBCATEGORY_ID,
  ANALYSIS_NONE_SUBCATEGORY_NAME,
} from '@/domain/analysis';

export const STATEMENT_UNCATEGORIZED_ID = '__others__';
export const STATEMENT_UNCATEGORIZED_NAME = 'Others';

export type StatementChargeCategoryLine = {
  categoryId: string | null;
  categoryName: string | null;
  categoryIcon: string | null;
  subcategoryId: string | null;
  subcategoryName: string | null;
  subcategoryIcon: string | null;
  deltaMinor: number;
};

export type StatementCategorySubRow = {
  subcategoryId: string;
  subcategoryName: string;
  subcategoryIcon: string | null;
  amountMinor: number;
};

export type StatementCategoryRow = {
  categoryId: string;
  categoryName: string;
  categoryIcon: string | null;
  amountMinor: number;
  subs: StatementCategorySubRow[];
};

type CatAcc = {
  categoryId: string;
  categoryName: string;
  categoryIcon: string | null;
  amountMinor: number;
  subs: Map<string, StatementCategorySubRow>;
};

function hasSubId(subcategoryId: string | null | undefined): boolean {
  return subcategoryId != null && subcategoryId.length > 0;
}

export function statementChargeCategoryKey(
  line: StatementChargeCategoryLine,
): { id: string; name: string; icon: string | null } {
  if (line.categoryId) {
    return {
      id: line.categoryId,
      name: line.categoryName ?? STATEMENT_UNCATEGORIZED_NAME,
      icon: line.categoryIcon,
    };
  }
  return {
    id: STATEMENT_UNCATEGORIZED_ID,
    name: STATEMENT_UNCATEGORIZED_NAME,
    icon: line.categoryIcon,
  };
}

function sortByAbsAmount<T extends { amountMinor: number }>(rows: T[]): T[] {
  return [...rows].sort(
    (a, b) => Math.abs(b.amountMinor) - Math.abs(a.amountMinor),
  );
}

function displaySubs(
  subMap: Map<string, StatementCategorySubRow>,
): StatementCategorySubRow[] {
  const named: StatementCategorySubRow[] = [];
  let none: StatementCategorySubRow | null = null;
  for (const sub of subMap.values()) {
    if (sub.amountMinor === 0) continue;
    if (sub.subcategoryId === ANALYSIS_NONE_SUBCATEGORY_ID) {
      none = sub;
    } else {
      named.push(sub);
    }
  }
  if (named.length === 0) return [];
  const ordered = sortByAbsAmount(named);
  if (none) ordered.push(none);
  return ordered;
}

/**
 * One row per category with non-zero cycle-charge net.
 * Unsubbed-only categories expand with an empty sub list (UI: No subcategories).
 * Mixed named + unsubbed keeps a trailing {@link ANALYSIS_NONE_SUBCATEGORY_NAME} row.
 */
export function buildStatementChargeCategoryRows(
  charges: readonly StatementChargeCategoryLine[],
): StatementCategoryRow[] {
  const cats = new Map<string, CatAcc>();
  for (const line of charges) {
    const key = statementChargeCategoryKey(line);
    let cat = cats.get(key.id);
    if (!cat) {
      cat = {
        categoryId: key.id,
        categoryName: key.name,
        categoryIcon: key.icon,
        amountMinor: 0,
        subs: new Map(),
      };
      cats.set(key.id, cat);
    }
    cat.amountMinor += line.deltaMinor;
    if (!cat.categoryIcon && key.icon) cat.categoryIcon = key.icon;

    const subId = hasSubId(line.subcategoryId)
      ? line.subcategoryId!
      : ANALYSIS_NONE_SUBCATEGORY_ID;
    const subName = hasSubId(line.subcategoryId)
      ? (line.subcategoryName ?? '')
      : ANALYSIS_NONE_SUBCATEGORY_NAME;
    const subIcon = hasSubId(line.subcategoryId)
      ? line.subcategoryIcon
      : null;
    let sub = cat.subs.get(subId);
    if (!sub) {
      sub = {
        subcategoryId: subId,
        subcategoryName: subName,
        subcategoryIcon: subIcon,
        amountMinor: 0,
      };
      cat.subs.set(subId, sub);
    }
    sub.amountMinor += line.deltaMinor;
    if (hasSubId(line.subcategoryId) && !sub.subcategoryIcon && subIcon) {
      sub.subcategoryIcon = subIcon;
    }
  }

  const rows: StatementCategoryRow[] = [];
  for (const cat of cats.values()) {
    if (cat.amountMinor === 0) continue;
    rows.push({
      categoryId: cat.categoryId,
      categoryName: cat.categoryName,
      categoryIcon: cat.categoryIcon,
      amountMinor: cat.amountMinor,
      subs: displaySubs(cat.subs),
    });
  }
  return sortByAbsAmount(rows);
}

export function statementChargesForCategory<T extends StatementChargeCategoryLine>(
  charges: readonly T[],
  categoryId: string,
): T[] {
  return charges.filter((line) => statementChargeCategoryKey(line).id === categoryId);
}

export function statementChargesForSubcategory<
  T extends StatementChargeCategoryLine,
>(charges: readonly T[], categoryId: string, subcategoryId: string): T[] {
  const inCat = statementChargesForCategory(charges, categoryId);
  if (subcategoryId === ANALYSIS_NONE_SUBCATEGORY_ID) {
    return inCat.filter((line) => !hasSubId(line.subcategoryId));
  }
  return inCat.filter((line) => line.subcategoryId === subcategoryId);
}
