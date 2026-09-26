/**
 * Cashback % chips + auto-fill policy (SMS payee sibling).
 * Math lives in suggestCashbackPercents — this hook only applies hide/show/lock.
 */

import { useEffect, useMemo, useRef, useState } from 'react';

import {
  suggestCashbackPercents,
  type CashbackSuggestMatch,
  type CashbackSuggestPill,
  type CashbackSuggestSpend,
} from '@/domain/transactions';
import { formatBpAsPercent } from '@/domain/money';

function emptyToNull(id: string | null | undefined): string | null {
  if (id == null || id === '') return null;
  return id;
}

export function cashbackSuggestMatchKey(
  match: CashbackSuggestMatch,
): string {
  return [
    match.accountId,
    match.categoryId ?? '',
    match.subcategoryId ?? '',
    match.payeeId ?? '',
  ].join('\0');
}

type Args = {
  spends: readonly CashbackSuggestSpend[];
  accountId: string | null;
  categoryId: string | null;
  subcategoryId: string | null;
  payeeId: string | null;
  cashbackPercent: string;
  onCashbackChange: (next: string) => void;
  isTransfer: boolean;
};

export function useCashbackPercentSuggest({
  spends,
  accountId,
  categoryId,
  subcategoryId,
  payeeId,
  cashbackPercent,
  onCashbackChange,
  isTransfer,
}: Args): {
  visiblePills: readonly CashbackSuggestPill[];
  onPickPill: (percentBp: number) => void;
  onUserCashbackChange: (next: string) => void;
} {
  const match: CashbackSuggestMatch = {
    accountId: accountId ?? '',
    categoryId: emptyToNull(categoryId),
    subcategoryId: emptyToNull(subcategoryId),
    payeeId: emptyToNull(payeeId),
  };
  const matchKey = cashbackSuggestMatchKey(match);
  const suggestion = useMemo(
    () => suggestCashbackPercents(spends, match),
    [spends, match.accountId, match.categoryId, match.subcategoryId, match.payeeId],
  );

  const [userClearedForKey, setUserClearedForKey] = useState<string | null>(
    null,
  );
  const percentRef = useRef(cashbackPercent);
  percentRef.current = cashbackPercent;
  const onChangeRef = useRef(onCashbackChange);
  onChangeRef.current = onCashbackChange;
  const clearedRef = useRef(userClearedForKey);
  clearedRef.current = userClearedForKey;

  useEffect(() => {
    setUserClearedForKey(null);
  }, [matchKey]);

  useEffect(() => {
    if (isTransfer) return;
    if (clearedRef.current === matchKey) return;
    if (percentRef.current.trim()) return;
    if (suggestion.autoFillPercentBp == null) return;
    onChangeRef.current(formatBpAsPercent(suggestion.autoFillPercentBp));
  }, [matchKey, suggestion.autoFillPercentBp, isTransfer]);

  const fieldIsNone = !cashbackPercent.trim();
  const visiblePills =
    !isTransfer && fieldIsNone && suggestion.pills.length > 0
      ? suggestion.pills
      : [];

  function onPickPill(percentBp: number) {
    onCashbackChange(formatBpAsPercent(percentBp));
  }

  function onUserCashbackChange(next: string) {
    if (!next.trim()) {
      setUserClearedForKey(matchKey);
    }
    onCashbackChange(next);
  }

  return { visiblePills, onPickPill, onUserCashbackChange };
}
