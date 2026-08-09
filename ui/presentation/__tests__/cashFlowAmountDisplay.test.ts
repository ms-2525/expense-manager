import {
  homePeriodFlowLineDisplay,
  periodFlowLabelColor,
  signedCashFlowAmountDisplay,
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
