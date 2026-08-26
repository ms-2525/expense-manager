import { budgetEditorAmountMinor } from '../ui/budgetEditorAmount';

describe('budgetEditorAmountMinor', () => {
  it('parses calculator Indian grouping (₹5,000) to paise', () => {
    expect(budgetEditorAmountMinor('5,000.00', 'indian')).toBe(500_000);
  });

  it('parses a plain 5000 the same way', () => {
    expect(budgetEditorAmountMinor('5000', 'indian')).toBe(500_000);
  });

  it('parses western grouping', () => {
    expect(budgetEditorAmountMinor('5,000.00', 'western')).toBe(500_000);
  });

  it('returns 0 for blank so save can show the amount notice', () => {
    expect(budgetEditorAmountMinor('', 'indian')).toBe(0);
  });
});
