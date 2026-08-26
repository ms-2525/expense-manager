/**
 * Expense / Income / Investment chips. Chrome is FilterChipStrip (same count
 * badge as Recurring). Count = saved rows on that tab, including leftover slices.
 * A single Categories trigger chip appends on the same strip.
 */

import type { FilterChipItem } from '@/ui/components/FilterChipStrip';

import type { BudgetFlow } from '../domain';

const FLOW_CHIP_PAINT: readonly {
  key: BudgetFlow;
  label: string;
  tone: NonNullable<FilterChipItem['tone']>;
}[] = [
  { key: 'expense', label: 'Expense', tone: 'red' },
  { key: 'income', label: 'Income', tone: 'green' },
  { key: 'investment', label: 'Investment', tone: 'amber' },
];

export function buildBudgetFlowChips(
  counts: Record<BudgetFlow, number>,
): FilterChipItem[] {
  return FLOW_CHIP_PAINT.map((chip) => {
    const count = counts[chip.key];
    const n = count === 1 ? '1 budget' : `${count} budgets`;
    return {
      ...chip,
      count,
      accessibilityLabel: `${chip.label}, ${n}`,
    };
  });
}

export function isBudgetFlowChipKey(key: string): key is BudgetFlow {
  return key === 'expense' || key === 'income' || key === 'investment';
}

/** One sideways-scroll row: flow chips, then the Categories picker chip. */
export function buildBudgetPageFilterChips(args: {
  flowChips: readonly FilterChipItem[];
  flow: BudgetFlow;
  categoryChip: FilterChipItem;
}): FilterChipItem[] {
  return [
    ...args.flowChips.map((chip) => ({
      ...chip,
      selected: chip.key === args.flow,
    })),
    args.categoryChip,
  ];
}
