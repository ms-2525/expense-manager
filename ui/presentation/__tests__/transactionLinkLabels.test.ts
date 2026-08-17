import { formatTransactionLinkLabel } from '../transactionLinkLabels';

const base = {
  displayId: 'T-000012',
  transactionDate: '2026-08-01',
  remarks: null as string | null,
};

describe('formatTransactionLinkLabel', () => {
  it('shows a spend as minus — same as the ledger card', () => {
    expect(
      formatTransactionLinkLabel(
        { ...base, type: 'expense', amountMinor: 50_000 },
        '₹',
        'western',
        'DD-MM-YYYY',
      ),
    ).toBe('T-000012 · 01-08-2026 · -₹500.00');
  });

  it('shows an expense refund as plus', () => {
    expect(
      formatTransactionLinkLabel(
        { ...base, type: 'expense', amountMinor: -50_000 },
        '₹',
        'western',
        'DD-MM-YYYY',
      ),
    ).toBe('T-000012 · 01-08-2026 · +₹500.00');
  });

  it('shows income as plus', () => {
    expect(
      formatTransactionLinkLabel(
        { ...base, type: 'income', amountMinor: 25_000 },
        '₹',
        'western',
        'DD-MM-YYYY',
      ),
    ).toBe('T-000012 · 01-08-2026 · +₹250.00');
  });

  it('shows transfer unsigned like the all-accounts list', () => {
    expect(
      formatTransactionLinkLabel(
        { ...base, type: 'transfer', amountMinor: 10_000 },
        '₹',
        'western',
        'DD-MM-YYYY',
      ),
    ).toBe('T-000012 · 01-08-2026 · ₹100.00');
  });

  it('appends a trimmed remark', () => {
    expect(
      formatTransactionLinkLabel(
        { ...base, type: 'expense', amountMinor: 100, remarks: '  coffee  ' },
        '₹',
        'western',
        'DD-MM-YYYY',
      ),
    ).toBe('T-000012 · 01-08-2026 · -₹1.00 · coffee');
  });
});
