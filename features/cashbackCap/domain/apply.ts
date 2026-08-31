/**
 * Apply cashback cap rules to signed cashback lines.
 * Bucket raw is the full cap period (pass lines covering `capCoverageSpan`).
 * `netTotalMinor` is the filter-window FIFO slice plus uncapped window lines.
 */

import {
  capPeriodWindowForDate,
  listCapPeriodsIntersectingRange,
} from './periodWindow';
import {
  effectiveReversalMinor,
  fifoWindowNetMinor,
  netCashbackMinor,
} from './reversal';
import { cashbackCapPeriodSlices } from './slices';
import type {
  CashbackCapApplyResult,
  CashbackCapBucket,
  CashbackCapLine,
  CashbackCapPeriodOverride,
  CashbackCapRule,
} from './types';

function overrideKey(ruleId: string, periodStartIso: string): string {
  return `${ruleId}|${periodStartIso}`;
}

function buildOverrideMap(
  overrides: readonly CashbackCapPeriodOverride[],
): Map<string, number | null> {
  const map = new Map<string, number | null>();
  for (const o of overrides) {
    map.set(overrideKey(o.ruleId, o.periodStartIso), o.reversalOverrideMinor);
  }
  return map;
}

function lineInWindow(
  line: CashbackCapLine,
  startIso: string,
  endIso: string,
  asOfIso: string | undefined,
  capToday: boolean,
): boolean {
  if (line.transactionDate < startIso || line.transactionDate > endIso) {
    return false;
  }
  if (capToday && asOfIso && line.transactionDate > asOfIso) {
    return false;
  }
  return true;
}

function findRuleForLine(
  line: CashbackCapLine,
  rules: readonly CashbackCapRule[],
): CashbackCapRule | null {
  if (line.percentBp == null) return null;
  for (const rule of rules) {
    if (
      rule.accountId === line.accountId &&
      rule.percentBps.includes(line.percentBp)
    ) {
      return rule;
    }
  }
  return null;
}

type BucketAcc = {
  rule: CashbackCapRule;
  period: { startIso: string; endIso: string };
  raw: number;
  count: number;
  rawBefore: number;
  rawWindow: number;
};

export function applyCashbackCaps(args: {
  lines: readonly CashbackCapLine[];
  rules: readonly CashbackCapRule[];
  overrides: readonly CashbackCapPeriodOverride[];
  accountBillingDays: ReadonlyMap<string, number | null>;
  fyStartMonth: number;
  windowStartIso: string;
  windowEndIso: string;
  asOfIso?: string;
  capToday?: boolean;
}): CashbackCapApplyResult {
  const overrideMap = buildOverrideMap(args.overrides);
  const capToday = args.capToday === true;
  const bucketAcc = new Map<string, BucketAcc>();

  let uncappedMinor = 0;

  for (const line of args.lines) {
    if (capToday && args.asOfIso && line.transactionDate > args.asOfIso) {
      continue;
    }

    const inFilterWindow = lineInWindow(
      line,
      args.windowStartIso,
      args.windowEndIso,
      args.asOfIso,
      capToday,
    );

    const rule = findRuleForLine(line, args.rules);
    if (!rule) {
      if (inFilterWindow) uncappedMinor += line.cashbackMinor;
      continue;
    }

    const billingDay = args.accountBillingDays.get(rule.accountId) ?? null;
    const period = capPeriodWindowForDate({
      periodKind: rule.periodKind,
      dateIso: line.transactionDate,
      billingCycleDay: billingDay,
      fyStartMonth: args.fyStartMonth,
    });
    if (!period) {
      if (inFilterWindow) uncappedMinor += line.cashbackMinor;
      continue;
    }

    const key = `${rule.id}|${period.startIso}`;
    let acc = bucketAcc.get(key);
    if (!acc) {
      acc = {
        rule,
        period,
        raw: 0,
        count: 0,
        rawBefore: 0,
        rawWindow: 0,
      };
      bucketAcc.set(key, acc);
    }
    acc.raw += line.cashbackMinor;
    acc.count += 1;
    if (line.transactionDate < args.windowStartIso) {
      acc.rawBefore += line.cashbackMinor;
    } else if (inFilterWindow) {
      acc.rawWindow += line.cashbackMinor;
    }
  }

  const buckets: CashbackCapBucket[] = [];
  let cappedNet = 0;

  const seenRulePeriod = new Set<string>();
  for (const rule of args.rules) {
    const billingDay = args.accountBillingDays.get(rule.accountId) ?? null;
    const periods = listCapPeriodsIntersectingRange({
      periodKind: rule.periodKind,
      rangeStartIso: args.windowStartIso,
      rangeEndIso: args.windowEndIso,
      billingCycleDay: billingDay,
      fyStartMonth: args.fyStartMonth,
    });
    for (const period of periods) {
      const key = `${rule.id}|${period.startIso}`;
      if (seenRulePeriod.has(key)) continue;
      seenRulePeriod.add(key);

      const acc = bucketAcc.get(key);
      const rawMinor = acc?.raw ?? 0;
      const txnCount = acc?.count ?? 0;
      const reversalMinor = effectiveReversalMinor(
        rawMinor,
        rule.capMinor,
        overrideMap.get(key),
      );
      const netMinor = netCashbackMinor(rawMinor, reversalMinor);
      const rawBeforeMinor = acc?.rawBefore ?? 0;
      const rawWindowMinor = acc?.rawWindow ?? 0;
      const rawAfterMinor = rawMinor - rawBeforeMinor - rawWindowMinor;
      cappedNet += fifoWindowNetMinor(
        rawBeforeMinor,
        rawWindowMinor,
        netMinor,
      );
      if (rawMinor !== 0 || reversalMinor !== 0 || txnCount > 0) {
        buckets.push({
          ruleId: rule.id,
          accountId: rule.accountId,
          periodKind: rule.periodKind,
          periodStartIso: period.startIso,
          periodEndIso: period.endIso,
          percentBps: rule.percentBps,
          capMinor: rule.capMinor,
          rawMinor,
          reversalMinor,
          netMinor,
          txnCount,
          slices: cashbackCapPeriodSlices({
            periodStartIso: period.startIso,
            periodEndIso: period.endIso,
            windowStartIso: args.windowStartIso,
            windowEndIso: args.windowEndIso,
            rawBeforeMinor,
            rawWindowMinor,
            rawAfterMinor,
            periodNetMinor: netMinor,
          }),
        });
      }
    }
  }

  buckets.sort((a, b) =>
    a.periodStartIso < b.periodStartIso
      ? 1
      : a.periodStartIso > b.periodStartIso
        ? -1
        : 0,
  );

  return {
    netTotalMinor: uncappedMinor + cappedNet,
    uncappedMinor,
    buckets,
  };
}

/** Raw sum of cashback lines in window (no caps). */
export function sumCashbackCapLines(args: {
  lines: readonly CashbackCapLine[];
  windowStartIso: string;
  windowEndIso: string;
  asOfIso?: string;
  capToday?: boolean;
}): number {
  let s = 0;
  for (const line of args.lines) {
    if (
      lineInWindow(
        line,
        args.windowStartIso,
        args.windowEndIso,
        args.asOfIso,
        args.capToday === true,
      )
    ) {
      s += line.cashbackMinor;
    }
  }
  return s;
}
