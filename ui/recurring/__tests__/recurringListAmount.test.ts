import { colors } from '@/ui/theme/tokens';
import { recurringListAmountDisplay } from '@/ui/recurring/recurringListAmount';

describe('recurringListAmountDisplay', () => {
  it('signs expense spend red like a global ledger card', () => {
    const d = recurringListAmountDisplay(
      { type: 'expense', expenseAmountMinor: 500_000 },
      '₹',
      'indian',
    );
    expect(d.text).toBe('-₹5,000.00');
    expect(d.color).toBe(colors.moneyNegative);
  });

  it('signs income green', () => {
    const d = recurringListAmountDisplay(
      { type: 'income', incomeAmountMinor: 500_000 },
      '₹',
      'indian',
    );
    expect(d.text).toBe('+₹5,000.00');
    expect(d.color).toBe(colors.moneyPositive);
  });

  it('keeps transfer unsigned and neutral (global list policy)', () => {
    const d = recurringListAmountDisplay(
      { type: 'transfer', transferAmountMinor: 500_000 },
      '₹',
      'indian',
    );
    expect(d.text).toBe('₹5,000.00');
    expect(d.color).toBe(colors.textPrimary);
  });
});
