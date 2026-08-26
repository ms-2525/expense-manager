import type { BudgetProjection, BudgetSortedGroup } from './types';

function compareActive(
  a: BudgetProjection,
  b: BudgetProjection,
): number {
  const aInactive = a.percent == null;
  const bInactive = b.percent == null;
  if (aInactive !== bInactive) return aInactive ? 1 : -1;
  if (a.percent == null || b.percent == null) {
    return a.name.localeCompare(b.name);
  }
  if (a.percent !== b.percent) {
    return a.flow === 'income' ? a.percent - b.percent : b.percent - a.percent;
  }
  return a.name.localeCompare(b.name);
}

export function sortCards(
  cards: readonly BudgetProjection[],
): BudgetSortedGroup[] {
  const childrenByParent = new Map<string, BudgetProjection[]>();
  const parents: BudgetProjection[] = [];

  for (const card of cards) {
    if (card.parentBudgetId) {
      const list = childrenByParent.get(card.parentBudgetId) ?? [];
      list.push(card);
      childrenByParent.set(card.parentBudgetId, list);
    } else {
      parents.push(card);
    }
  }

  parents.sort(compareActive);
  return parents.map((parent) => {
    const children = (childrenByParent.get(parent.id) ?? []).slice();
    const leftover = children.filter((child) => child.isLeftover);
    const named = children.filter((child) => !child.isLeftover);
    named.sort(compareActive);
    return { parent, children: [...named, ...leftover] };
  });
}
