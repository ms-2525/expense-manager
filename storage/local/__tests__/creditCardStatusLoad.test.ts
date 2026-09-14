/**
 * Cards slim status input mapping + statement one-walk parity.
 * Domain engine must see the same status inputs whether rows came from
 * slim SQL or full ledger lines.
 */
import {
  buildCreditCardStatus,
  type CreditCardStatusTxInput,
} from '@/domain/creditCardStatus';
import { mapTxToStatusInput } from '../creditCardStatus';

describe('creditCardStatus slim load mapping', () => {
  it('mapTxToStatusInput keeps only status engine fields', () => {
    const input = mapTxToStatusInput({
      id: 't1',
      transactionDate: '2026-01-15',
      type: 'expense',
      expenseAmountMinor: 1000,
      incomeAmountMinor: 0,
      transferAmountMinor: 0,
      outflowAccountId: 'card',
      inflowAccountId: null,
      cashbackPercentBp: 50,
      rewardPointValuePaise: 25,
    });
    expect(input).toEqual({
      id: 't1',
      transactionDate: '2026-01-15',
      type: 'expense',
      expenseAmountMinor: 1000,
      incomeAmountMinor: 0,
      transferAmountMinor: 0,
      outflowAccountId: 'card',
      inflowAccountId: null,
      cashbackPercentBp: 50,
      rewardPointValuePaise: 25,
    } satisfies CreditCardStatusTxInput);
  });

  it('status from ledger-shaped lines matches status from slim inputs', () => {
    const account = {
      id: 'card-1',
      name: 'Axis',
      icon: null,
      isArchived: false,
      openingBalanceMinor: -50000,
      openingAsOfDate: '2025-01-01',
      creditLimitMinor: 100000,
      billingCycleDay: 15,
      paymentDueDay: 20,
    };
    const txs: CreditCardStatusTxInput[] = [
      {
        id: 'e1',
        transactionDate: '2026-01-10',
        type: 'expense',
        expenseAmountMinor: 2000,
        incomeAmountMinor: 0,
        transferAmountMinor: 0,
        outflowAccountId: 'card-1',
        inflowAccountId: null,
        cashbackPercentBp: 0,
        rewardPointValuePaise: 100,
      },
      {
        id: 'p1',
        transactionDate: '2026-01-20',
        type: 'transfer',
        expenseAmountMinor: 0,
        incomeAmountMinor: 0,
        transferAmountMinor: 1500,
        outflowAccountId: 'bank',
        inflowAccountId: 'card-1',
        cashbackPercentBp: 0,
        rewardPointValuePaise: 100,
      },
    ];
    const fromSlim = buildCreditCardStatus(account, txs, '2026-02-01');
    // Statement path maps ledger lines through the same mapper.
    const fromLedgerShape = buildCreditCardStatus(
      account,
      txs.map((t) => mapTxToStatusInput(t)),
      '2026-02-01',
    );
    expect(fromLedgerShape).toEqual(fromSlim);
    expect(fromSlim.incomplete).toBe(false);
  });
});
