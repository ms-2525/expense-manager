/**
 * Loads SMS autofill suggestion for the new-transaction SMS path.
 * Keeps feature wiring out of the screen file (easy discard surface).
 */

import { useEffect, useMemo, useState } from 'react';

import type { Transaction } from '@/storage/local';
import { openAppDatabase } from '@/storage/local';

import { predictSmsAutofill } from '../application/predict';
import type { SmsAutofillSuggestion } from '../domain';

type Args = {
  enabled: boolean;
  userId: string | null | undefined;
  smsBody: string | undefined;
  isTransfer: boolean;
};

export function useSmsAutofillSeed({
  enabled,
  userId,
  smsBody,
  isTransfer,
}: Args): {
  suggestion: SmsAutofillSuggestion | null;
  ready: boolean;
} {
  const [suggestion, setSuggestion] = useState<SmsAutofillSuggestion | null>(
    null,
  );
  const [ready, setReady] = useState(!enabled);

  useEffect(() => {
    if (!enabled || !userId || !smsBody) {
      setSuggestion(null);
      setReady(!enabled);
      return;
    }

    let cancelled = false;
    setReady(false);

    void (async () => {
      try {
        const db = await openAppDatabase();
        const next = await predictSmsAutofill(db, userId, smsBody, {
          isTransfer,
        });
        if (!cancelled) setSuggestion(next);
      } catch {
        // Prefill is optional — form still opens blank for those fields.
        if (!cancelled) setSuggestion(null);
      } finally {
        if (!cancelled) setReady(true);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [enabled, userId, smsBody, isTransfer]);

  return { suggestion, ready };
}

/** Merge high-confidence suggestion into an SMS transaction seed. */
export function applySmsAutofillToSeed(
  seed: Transaction,
  suggestion: SmsAutofillSuggestion | null,
): Transaction {
  if (!suggestion) return seed;
  return {
    ...seed,
    categoryId: suggestion.categoryId ?? null,
    subcategoryId: suggestion.subcategoryId ?? null,
    payeeId: suggestion.payeeId ?? null,
  };
}

export function useSmsAutofillTransactionSeed(
  baseSeed: Transaction | null,
  suggestion: SmsAutofillSuggestion | null,
): Transaction | null {
  return useMemo(
    () => (baseSeed ? applySmsAutofillToSeed(baseSeed, suggestion) : null),
    [baseSeed, suggestion],
  );
}
