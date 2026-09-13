/**
 * SMS mapping fill for the new-transaction SMS path.
 * Keeps feature wiring out of the screen file (easy discard surface).
 */

import { useEffect, useMemo, useState } from 'react';

import type { Transaction } from '@/storage/local';
import { openAppDatabase } from '@/storage/local';

import {
  emptySmsMappingFill,
  resolveSmsMappingFill,
} from '../application/resolveFill';
import { SMS_MAPPINGS_ENABLED } from '../config';
import type { SmsMappingFill } from '../domain';

type Args = {
  enabled: boolean;
  userId: string | null | undefined;
  smsBody: string | undefined;
  isTransfer: boolean;
};

export function useSmsMappingSeed({
  enabled,
  userId,
  smsBody,
  isTransfer,
}: Args): { fill: SmsMappingFill; ready: boolean } {
  const [fill, setFill] = useState<SmsMappingFill | null>(null);
  const active = SMS_MAPPINGS_ENABLED && enabled;

  useEffect(() => {
    if (!active || !userId || !smsBody) {
      setFill(null);
      return;
    }

    let cancelled = false;
    setFill(null);

    void (async () => {
      try {
        const db = await openAppDatabase();
        const next = await resolveSmsMappingFill(db, userId, smsBody, {
          isTransfer,
        });
        if (!cancelled) setFill(next);
      } catch {
        // Prefill is optional — form still opens blank for those fields.
        if (!cancelled) setFill(emptySmsMappingFill());
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [active, userId, smsBody, isTransfer]);

  return {
    fill: fill ?? emptySmsMappingFill(),
    ready: !active || fill !== null,
  };
}

/** Fill only the fields the winning mapping set; leave the rest of the seed. */
export function applySmsMappingFillToSeed(
  seed: Transaction,
  fill: SmsMappingFill,
): Transaction {
  return {
    ...seed,
    categoryId: fill.categoryId ?? seed.categoryId,
    subcategoryId: fill.subcategoryId ?? seed.subcategoryId,
    payeeId: fill.payeeId ?? seed.payeeId,
  };
}

export function useSmsMappingTransactionSeed(
  baseSeed: Transaction | null,
  fill: SmsMappingFill,
): Transaction | null {
  return useMemo(
    () => (baseSeed ? applySmsMappingFillToSeed(baseSeed, fill) : null),
    [baseSeed, fill],
  );
}
