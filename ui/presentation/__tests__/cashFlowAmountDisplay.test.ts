import {
  homePeriodFlowLineDisplay,
  ledgerDayHeaderNetDisplay,
  ledgerPeriodFlowLineDisplay,
  periodFlowLabelColor,
  signedCashFlowAmountDisplay,
  stockBalanceAmountDisplay,
  transferVolumeAmountDisplay,
} from '../cashFlowAmountDisplay';
import { colors, moneyFlow } from '@/ui/theme/tokens';

describe('periodFlowLabelColor', () => {
  it('maps each flow bucket to its brand colour', () => {
    expect(periodFlowLabelColor('expense')).toBe(moneyFlow.expense.solid);
    expect(periodFlowLabelColor('investment')).toBe(colors.accentOrange);
    expect(periodFlowLabelColor('income')).toBe(moneyFlow.income.solid);
    expect(periodFlowLabelColor('transfer')).toBe(moneyFlow.transfer.solid);
  });
});

describe('signedCashFlowAmountDisplay', () => {
  it('formats negative expense with red polarity colour', () => {
    const d = signedCashFlowAmountDisplay(-50_000, '₹', 'western');
    expect(d.text).toBe('-₹500.00');
    expect(d.color).toBe(colors.moneyNegative);
  });

  it('formats positive income with green polarity colour', () => {
    const d = signedCashFlowAmountDisplay(25_000, '₹', 'western');
    expect(d.text).toBe('+₹250.00');
    expect(d.color).toBe(colors.moneyPositive);
  });
});

describe('stockBalanceAmountDisplay', () => {
  it('prefixes positive stock with + (same as ledger header)', () => {
    const d = stockBalanceAmountDisplay(1_234_500, '₹', 'western');
    expect(d.text).toBe('+₹12,345.00');
    expect(d.color).toBe(colors.moneyPositive);
  });

  it('prefixes negative stock with −', () => {
    const d = stockBalanceAmountDisplay(-1_234_500, '₹', 'western');
    expect(d.text).toBe('-₹12,345.00');
    expect(d.color).toBe(colors.moneyNegative);
  });

  it('leaves zero unsigned', () => {
    const d = stockBalanceAmountDisplay(0, '₹', 'western');
    expect(d.text).toBe('₹0.00');
    expect(d.color).toBe(colors.textPrimary);
  });
});

describe('transferVolumeAmountDisplay', () => {
  it('shows unsigned volume with transfer colour', () => {
    const d = transferVolumeAmountDisplay(300_000, '₹', 'western');
    expect(d.text).toBe('₹3,000.00');
    expect(d.color).toBe(moneyFlow.transfer.solid);
  });
});

describe('homePeriodFlowLineDisplay', () => {
  it('appends txn count for signed buckets', () => {
    const d = homePeriodFlowLineDisplay(
      -10_000,
      2,
      'expense',
      '₹',
      'western',
    );
    expect(d.text).toBe('-₹100.00 (2)');
  });

  it('uses unsigned volume for transfer bucket', () => {
    const d = homePeriodFlowLineDisplay(
      300_000,
      2,
      'transfer',
      '₹',
      'western',
    );
    expect(d.text).toBe('₹3,000.00 (2)');
    expect(d.color).toBe(moneyFlow.transfer.solid);
  });
});

describe('ledgerPeriodFlowLineDisplay', () => {
  it('prefixes inflow with + and keeps polarity colour', () => {
    const d = ledgerPeriodFlowLineDisplay(25_000, 1, '₹', 'western');
    expect(d.text).toBe('+₹250.00 (1)');
    expect(d.color).toBe(colors.moneyPositive);
  });

  it('prefixes outflow with − and keeps polarity colour', () => {
    const d = ledgerPeriodFlowLineDisplay(-50_000, 3, '₹', 'western');
    expect(d.text).toBe('-₹500.00 (3)');
    expect(d.color).toBe(colors.moneyNegative);
  });

  it('signs account-scoped transfer the same way (not unsigned volume)', () => {
    const inFlow = ledgerPeriodFlowLineDisplay(10_000, 1, '₹', 'western');
    const outFlow = ledgerPeriodFlowLineDisplay(-10_000, 2, '₹', 'western');
    expect(inFlow.text).toBe('+₹100.00 (1)');
    expect(outFlow.text).toBe('-₹100.00 (2)');
  });

  it('leaves zero unsigned', () => {
    const d = ledgerPeriodFlowLineDisplay(0, 0, '₹', 'western');
    expect(d.text).toBe('₹0.00 (0)');
    expect(d.color).toBe(colors.textPrimary);
  });
});

describe('ledgerDayHeaderNetDisplay', () => {
  it('prefixes Net and keeps a + on inflow', () => {
    const d = ledgerDayHeaderNetDisplay(25_000, 1, '₹', 'western');
    expect(d.text).toBe('Net +₹250.00 (1)');
    expect(d.color).toBe(colors.moneyPositive);
  });

  it('prefixes Net and keeps a − on outflow', () => {
    const d = ledgerDayHeaderNetDisplay(-50_000, 3, '₹', 'western');
    expect(d.text).toBe('Net -₹500.00 (3)');
    expect(d.color).toBe(colors.moneyNegative);
  });

  it('leaves a zero Net unsigned', () => {
    const d = ledgerDayHeaderNetDisplay(0, 0, '₹', 'western');
    expect(d.text).toBe('Net ₹0.00 (0)');
    expect(d.color).toBe(colors.textPrimary);
  });
});
