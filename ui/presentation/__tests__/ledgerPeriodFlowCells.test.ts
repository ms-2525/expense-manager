import {
  LEDGER_PERIOD_SCROLL_FLOW_KEYS,
  ledgerPeriodFlowLabel,
  ledgerPeriodNetFormulaParts,
} from '@/ui/presentation/ledgerPeriodFlowCells';
import { periodFlowLabelColor } from '@/ui/presentation/cashFlowAmountDisplay';
import { colors } from '@/ui/theme/tokens';

describe('ledgerPeriodFlowCells', () => {
  it('labels transfer Trf, never Xfer', () => {
    expect(ledgerPeriodFlowLabel('transfer')).toBe('Trf');
    expect(
      LEDGER_PERIOD_SCROLL_FLOW_KEYS.map(ledgerPeriodFlowLabel).join(' '),
    ).not.toMatch(/Xfer/i);
  });

  it('scroll row is Exp · Inv · Inc · NET (Exp+Inv+Inc) · Trf', () => {
    expect(ledgerPeriodFlowLabel('net')).toBe('NET (Exp+Inv+Inc)');
    expect(LEDGER_PERIOD_SCROLL_FLOW_KEYS.map(ledgerPeriodFlowLabel)).toEqual([
      'Exp',
      'Inv',
      'Inc',
      'NET (Exp+Inv+Inc)',
      'Trf',
    ]);
  });

  it('colours Exp Inv Inc in the NET formula; brackets stay muted', () => {
    const parts = ledgerPeriodNetFormulaParts();
    expect(parts.map((p) => p.text).join('')).toBe('NET (Exp+Inv+Inc)');
    expect(parts.find((p) => p.text === 'Exp')?.color).toBe(
      periodFlowLabelColor('expense'),
    );
    expect(parts.find((p) => p.text === 'Inv')?.color).toBe(
      periodFlowLabelColor('investment'),
    );
    expect(parts.find((p) => p.text === 'Inc')?.color).toBe(
      periodFlowLabelColor('income'),
    );
    expect(parts.find((p) => p.text === '(')?.color).toBe(colors.textSoft);
    expect(parts.find((p) => p.text === '+')?.color).toBe(colors.textSoft);
  });
});
