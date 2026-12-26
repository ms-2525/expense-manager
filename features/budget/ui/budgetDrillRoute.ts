/**
 * Full-page Budget card transaction list route (`/budget/transactions`).
 * Carries the tapped card id + budget page flow/offsets so the route can
 * rebuild the exact same card list from live data.
 */

import type { Href } from 'expo-router';

import {
  BUDGET_GRAINS,
  isBudgetGrain,
  type BudgetFlow,
  type BudgetGrain,
} from '../domain';

export type BudgetDrillParams = {
  cardId: string;
  subcategoryId: string | null;
  flow: BudgetFlow;
  offsets: Record<BudgetGrain, number>;
};

type RawParams = Record<string, string | string[] | undefined>;

const FLOWS: readonly BudgetFlow[] = ['expense', 'income', 'investment'];

function one(raw: RawParams, key: string): string | undefined {
  const value = raw[key];
  return Array.isArray(value) ? value[0] : value;
}

export function defaultBudgetOffsets(): Record<BudgetGrain, number> {
  return Object.fromEntries(BUDGET_GRAINS.map((g) => [g, 0])) as Record<
    BudgetGrain,
    number
  >;
}

function encodeOffsets(offsets: Record<BudgetGrain, number>): string {
  return BUDGET_GRAINS.map((grain) => {
    const value = offsets[grain];
    const safe = typeof value === 'number' && Number.isFinite(value) ? value : 0;
    return `${grain}:${safe}`;
  }).join(',');
}

export function budgetDrillHref(params: BudgetDrillParams): Href {
  return {
    pathname: '/budget/transactions',
    params: {
      cardId: params.cardId,
      ...(params.subcategoryId != null
        ? { subId: params.subcategoryId }
        : {}),
      flow: params.flow,
      offsets: encodeOffsets(params.offsets),
    },
  } as unknown as Href;
}

/** Null = malformed params (show not-found state). */
export function parseBudgetDrillParams(
  raw: RawParams,
): BudgetDrillParams | null {
  const cardId = one(raw, 'cardId');
  if (cardId == null || cardId.length === 0) return null;
  const flowRaw = one(raw, 'flow');
  if (flowRaw == null || !FLOWS.includes(flowRaw as BudgetFlow)) return null;
  const subId = one(raw, 'subId');
  const offsets = defaultBudgetOffsets();
  for (const pair of (one(raw, 'offsets') ?? '').split(',')) {
    const [grainRaw, valueRaw] = pair.split(':');
    if (!grainRaw || !isBudgetGrain(grainRaw)) continue;
    const value = Number(valueRaw);
    if (Number.isFinite(value)) offsets[grainRaw] = value;
  }
  return {
    cardId,
    subcategoryId: subId && subId.length > 0 ? subId : null,
    flow: flowRaw as BudgetFlow,
    offsets,
  };
}
