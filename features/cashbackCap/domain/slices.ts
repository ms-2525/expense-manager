/**
 * Split one cap period into before / Current Period / after vs the filter window.
 * Skip a slice when it has no days. ₹0 is kept when the slice has days.
 * Net uses the same FIFO as the report total (earlier dates keep the cap first).
 */

import { addCalendarDaysIso } from '@/domain/dates';

import { fifoWindowNetMinor } from './reversal';
import type { CashbackCapBucketSlice } from './types';

function isoMax(a: string, b: string): string {
  return a >= b ? a : b;
}

function isoMin(a: string, b: string): string {
  return a <= b ? a : b;
}

function rangeIfValid(
  startIso: string,
  endIso: string,
): { startIso: string; endIso: string } | null {
  if (startIso > endIso) return null;
  return { startIso, endIso };
}

function sliceRow(
  kind: CashbackCapBucketSlice['kind'],
  range: { startIso: string; endIso: string },
  rawMinor: number,
  netMinor: number,
): CashbackCapBucketSlice {
  const raw = Math.trunc(rawMinor);
  const net = Math.trunc(netMinor);
  return {
    kind,
    startIso: range.startIso,
    endIso: range.endIso,
    rawMinor: raw,
    netMinor: net,
    reversalMinor: raw - net,
  };
}

export function cashbackCapPeriodSlices(args: {
  periodStartIso: string;
  periodEndIso: string;
  windowStartIso: string;
  windowEndIso: string;
  rawBeforeMinor: number;
  rawWindowMinor: number;
  rawAfterMinor: number;
  periodNetMinor: number;
}): CashbackCapBucketSlice[] {
  const beforeRange =
    args.periodStartIso < args.windowStartIso
      ? rangeIfValid(
          args.periodStartIso,
          isoMin(
            args.periodEndIso,
            addCalendarDaysIso(args.windowStartIso, -1),
          ),
        )
      : null;
  const windowRange = rangeIfValid(
    isoMax(args.periodStartIso, args.windowStartIso),
    isoMin(args.periodEndIso, args.windowEndIso),
  );
  const afterRange =
    args.periodEndIso > args.windowEndIso
      ? rangeIfValid(
          isoMax(args.periodStartIso, addCalendarDaysIso(args.windowEndIso, 1)),
          args.periodEndIso,
        )
      : null;

  const beforeNet = fifoWindowNetMinor(
    0,
    args.rawBeforeMinor,
    args.periodNetMinor,
  );
  const windowNet = fifoWindowNetMinor(
    args.rawBeforeMinor,
    args.rawWindowMinor,
    args.periodNetMinor,
  );
  const afterNet = fifoWindowNetMinor(
    args.rawBeforeMinor + args.rawWindowMinor,
    args.rawAfterMinor,
    args.periodNetMinor,
  );

  const slices: CashbackCapBucketSlice[] = [];
  if (beforeRange) {
    slices.push(
      sliceRow('before', beforeRange, args.rawBeforeMinor, beforeNet),
    );
  }
  if (windowRange) {
    slices.push(
      sliceRow('window', windowRange, args.rawWindowMinor, windowNet),
    );
  }
  if (afterRange) {
    slices.push(sliceRow('after', afterRange, args.rawAfterMinor, afterNet));
  }
  return slices;
}
