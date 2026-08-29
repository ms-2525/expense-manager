/**
 * Shared Exp / Inv / Inc / NET / Trf labels for period-flow chrome.
 * Transfer is **Trf** everywhere — do not paint "Xfer".
 * Search NET title is **NET (Exp+Inv+Inc)** — Exp/Inv/Inc use flow colours.
 */

import { periodFlowLabelColor } from './cashFlowAmountDisplay';
import { colors } from '@/ui/theme/tokens';

export type LedgerPeriodScrollFlowKey =
  | 'expense'
  | 'investment'
  | 'income'
  | 'net'
  | 'transfer';

/** Search totals strip order (Net before Trf so wallet net is not last). */
export const LEDGER_PERIOD_SCROLL_FLOW_KEYS: readonly LedgerPeriodScrollFlowKey[] =
  ['expense', 'investment', 'income', 'net', 'transfer'];

export type LedgerPeriodNetFormulaPart = {
  text: string;
  color: string;
};

/** Coloured pieces for the Search NET title. Plain join === {@link ledgerPeriodFlowLabel}('net'). */
export function ledgerPeriodNetFormulaParts(): LedgerPeriodNetFormulaPart[] {
  const muted = colors.textSoft;
  return [
    { text: 'NET ', color: muted },
    { text: '(', color: muted },
    { text: 'Exp', color: periodFlowLabelColor('expense') },
    { text: '+', color: muted },
    { text: 'Inv', color: periodFlowLabelColor('investment') },
    { text: '+', color: muted },
    { text: 'Inc', color: periodFlowLabelColor('income') },
    { text: ')', color: muted },
  ];
}

export function ledgerPeriodFlowLabel(
  key: LedgerPeriodScrollFlowKey,
): string {
  switch (key) {
    case 'expense':
      return 'Exp';
    case 'investment':
      return 'Inv';
    case 'income':
      return 'Inc';
    case 'net':
      return ledgerPeriodNetFormulaParts()
        .map((part) => part.text)
        .join('');
    case 'transfer':
      return 'Trf';
  }
}
