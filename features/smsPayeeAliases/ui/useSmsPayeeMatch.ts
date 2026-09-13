/**
 * SMS Add: fill Payee from name/alias hits on the scoped payee list.
 */

import { useEffect, useMemo, useRef, useState } from 'react';

import type { Payee } from '@/storage/local/payees';

import { SMS_PAYEE_ALIASES_ENABLED } from '../config';
import {
  fillFromHits,
  resolvePayeeMatches,
  type PayeeMatchHit,
} from '../domain';

type Args = {
  enabled: boolean;
  smsBody: string | null | undefined;
  scopedPayees: readonly Payee[];
  aliasesByPayee: ReadonlyMap<string, readonly string[]>;
  payeeId: string | null;
  onPayeeChange: (payeeId: string | null) => void;
  /**
   * Alias data finished loading. Hold every fill until true so a name-only
   * single hit never flashes before a late second hit arrives. Defaults
   * true so unit probes without async data keep working.
   */
  dataReady?: boolean;
};

export function useSmsPayeeMatch({
  enabled,
  smsBody,
  scopedPayees,
  aliasesByPayee,
  payeeId,
  onPayeeChange,
  dataReady = true,
}: Args): {
  visibleHits: readonly PayeeMatchHit[];
  onPickHit: (payeeId: string) => void;
  onUserPickedPayee: () => void;
} {
  const active = SMS_PAYEE_ALIASES_ENABLED && enabled && Boolean(smsBody);
  const [userLocked, setUserLocked] = useState(false);
  /** Payee this hook auto-filled. Only a self-set payee may be auto-cleared —
   * never wipe a payee from another source (e.g. an SMS mapping seed). */
  const autoFilledPayeeId = useRef<string | null>(null);
  const onPayeeChangeRef = useRef(onPayeeChange);
  onPayeeChangeRef.current = onPayeeChange;

  const fill = useMemo(() => {
    if (!active || !dataReady || !smsBody) {
      return fillFromHits([]);
    }
    const candidates = scopedPayees.map((payee) => ({
      id: payee.id,
      name: payee.name,
      aliases: aliasesByPayee.get(payee.id) ?? [],
    }));
    return fillFromHits(resolvePayeeMatches(smsBody, candidates));
  }, [active, dataReady, smsBody, scopedPayees, aliasesByPayee]);

  const prevSmsBodyRef = useRef(smsBody);
  useEffect(() => {
    // Same text (or untouched) → keep ownership so a late second hit can
    // still take back our single-fill below.
    if (prevSmsBodyRef.current === smsBody) return;
    prevSmsBodyRef.current = smsBody;
    // New body must orphan nothing: take back our auto-fill so a stale
    // single-hit value can never stick under 2+ pills. Nulling the ref
    // without clearing the field used to orphan it permanently.
    if (
      autoFilledPayeeId.current != null &&
      payeeId === autoFilledPayeeId.current
    ) {
      autoFilledPayeeId.current = null;
      onPayeeChangeRef.current(null);
    } else {
      autoFilledPayeeId.current = null;
    }
    setUserLocked(false);
  }, [smsBody, payeeId]);

  useEffect(() => {
    if (!active || userLocked) return;
    if (fill.kind === 'one') {
      if (payeeId !== fill.payeeId) {
        autoFilledPayeeId.current = fill.payeeId;
        onPayeeChangeRef.current(fill.payeeId);
      }
      return;
    }
    if (payeeId != null && payeeId === autoFilledPayeeId.current) {
      autoFilledPayeeId.current = null;
      onPayeeChangeRef.current(null);
    }
  }, [active, userLocked, fill, payeeId]);

  function onUserPickedPayee() {
    setUserLocked(true);
  }

  function onPickHit(id: string) {
    setUserLocked(true);
    onPayeeChange(id);
  }

  const visibleHits =
    active && !userLocked && fill.kind === 'many' ? fill.hits : [];

  return { visibleHits, onPickHit, onUserPickedPayee };
}
