import {
  ledgerCategoryTitle,
  ledgerKindLabel,
  ledgerPills,
  type LedgerRowPresentation,
} from '../transactionLedgerRow';

function line(
  partial: LedgerRowPresentation,
): LedgerRowPresentation {
  return {
    ...partial,
  };
}

describe('ledgerKindLabel', () => {
  it('maps transaction types', () => {
    expect(ledgerKindLabel('expense')).toBe('Expense');
    expect(ledgerKindLabel('income')).toBe('Income');
    expect(ledgerKindLabel('transfer')).toBe('Transfer');
  });

  it('shows Investment for expense + category investment flag', () => {
    expect(ledgerKindLabel('expense', true)).toBe('Investment');
    expect(ledgerKindLabel('expense', false)).toBe('Expense');
    expect(ledgerKindLabel('income', true)).toBe('Income');
    expect(ledgerKindLabel('transfer', true)).toBe('Transfer');
  });
});

describe('ledgerCategoryTitle', () => {
  it('joins category and subcategory', () => {
    expect(
      ledgerCategoryTitle(
        line({
          type: 'expense',
          categoryName: 'Food',
          subcategoryName: 'Groceries',
        }),
      ),
    ).toBe('Food : Groceries');
  });

  it('transfer inflow names counterparty as From', () => {
    expect(
      ledgerCategoryTitle(
        line({
          type: 'transfer',
          deltaMinor: 5000,
          counterpartyAccountName: 'HDFC Savings',
        }),
      ),
    ).toBe('From HDFC Savings');
  });

  it('transfer outflow names counterparty as To', () => {
    expect(
      ledgerCategoryTitle(
        line({
          type: 'transfer',
          deltaMinor: -5000,
          counterpartyAccountName: 'HDFC Savings',
        }),
      ),
    ).toBe('To HDFC Savings');
  });

  it('transfer without counterparty leaves title empty for dual-icon path', () => {
    expect(
      ledgerCategoryTitle(
        line({
          type: 'transfer',
          deltaMinor: -5000,
          counterpartyAccountName: null,
        }),
      ),
    ).toBe('');
  });

  it('payment into any account (incl. card) is From counterparty', () => {
    // Same cash-flow delta as bank: transfer in → positive.
    expect(
      ledgerCategoryTitle(
        line({
          type: 'transfer',
          deltaMinor: 100_000,
          counterpartyAccountName: 'Federal Bank',
        }),
      ),
    ).toBe('From Federal Bank');
  });
});

describe('ledgerPills', () => {
  it('includes payee, mode, and cashback when set', () => {
    const pills = ledgerPills(
      line({
        type: 'expense',
        payeeName: 'Swiggy',
        paymentModeName: 'UPI',
        cashbackPercentBp: 500,
      }),
    );
    expect(pills.map((p) => p.label)).toEqual(['Swiggy', 'UPI', '5% CB']);
  });

  it('omits cashback when no rate is set', () => {
    expect(ledgerPills(line({ type: 'expense' }))).toEqual([]);
    expect(
      ledgerPills(line({ type: 'expense', cashbackPercentBp: null })),
    ).toEqual([]);
  });

  it('includes 0% CB when 0% is applied', () => {
    expect(
      ledgerPills(line({ type: 'expense', cashbackPercentBp: 0 })).map(
        (p) => p.label,
      ),
    ).toEqual(['0% CB']);
  });

  it('joins the point value when the card is not ₹1.00', () => {
    expect(
      ledgerPills(
        line({
          type: 'expense',
          cashbackPercentBp: 500,
          rewardPointValuePaise: 25,
        }),
      ).map((p) => p.label),
    ).toEqual(['5%*0.25 CB']);
  });

  it('stays plain at neutral ₹1.00', () => {
    expect(
      ledgerPills(
        line({
          type: 'expense',
          cashbackPercentBp: 500,
          rewardPointValuePaise: 100,
        }),
      ).map((p) => p.label),
    ).toEqual(['5% CB']);
  });

  it('keeps 0% CB bare on a points card', () => {
    expect(
      ledgerPills(
        line({
          type: 'expense',
          cashbackPercentBp: 0,
          rewardPointValuePaise: 25,
        }),
      ).map((p) => p.label),
    ).toEqual(['0% CB']);
  });

  it('includes tag pills when tag names are set', () => {
    const pills = ledgerPills(
      line({
        type: 'expense',
        tagNames: ['Personal', 'Tax'],
      }),
    );
    expect(pills.map((p) => p.label)).toEqual(['#Personal', '#Tax']);
    expect(pills.every((p) => p.variant === 'tag')).toBe(true);
  });

  it('caps tag pills with overflow chip', () => {
    const pills = ledgerPills(
      line({
        type: 'expense',
        tagNames: ['A', 'B', 'C', 'D'],
      }),
    );
    expect(pills.map((p) => p.label)).toEqual(['#A', '#B', '+2']);
  });
});
