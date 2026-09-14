import {
  classifyCardTx,
  creditMagnitude,
  debitMagnitude,
} from '../classify';
import type { CreditCardStatusTxInput } from '../types';

const CARD = 'card-1';
const OTHER = 'bank-1';

function tx(
  partial: Partial<CreditCardStatusTxInput> &
    Pick<CreditCardStatusTxInput, 'type'>,
): CreditCardStatusTxInput {
  return {
    id: 'tx-1',
    transactionDate: '2026-03-01',
    expenseAmountMinor: 0,
    incomeAmountMinor: 0,
    transferAmountMinor: 0,
    outflowAccountId: null,
    inflowAccountId: null,
    cashbackPercentBp: 0,
    rewardPointValuePaise: 100,
    ...partial,
  };
}

describe('classifyCardTx', () => {
  it('classifies positive expense as debit and refund expense as credit', () => {
    expect(
      classifyCardTx(
        tx({
          type: 'expense',
          expenseAmountMinor: 500,
          outflowAccountId: CARD,
        }),
        CARD,
      ),
    ).toBe('debit');
    expect(
      classifyCardTx(
        tx({
          type: 'expense',
          expenseAmountMinor: -200,
          outflowAccountId: CARD,
        }),
        CARD,
      ),
    ).toBe('credit');
  });

  it('classifies income on card: positive credit, negative debit', () => {
    expect(
      classifyCardTx(
        tx({
          type: 'income',
          incomeAmountMinor: 1000,
          inflowAccountId: CARD,
        }),
        CARD,
      ),
    ).toBe('credit');
    expect(
      classifyCardTx(
        tx({
          type: 'income',
          incomeAmountMinor: -50,
          inflowAccountId: CARD,
        }),
        CARD,
      ),
    ).toBe('debit');
  });

  it('classifies transfers out as debit and in as credit', () => {
    expect(
      classifyCardTx(
        tx({
          type: 'transfer',
          transferAmountMinor: 300,
          outflowAccountId: CARD,
          inflowAccountId: OTHER,
        }),
        CARD,
      ),
    ).toBe('debit');
    expect(
      classifyCardTx(
        tx({
          type: 'transfer',
          transferAmountMinor: 300,
          outflowAccountId: OTHER,
          inflowAccountId: CARD,
        }),
        CARD,
      ),
    ).toBe('credit');
  });

  it('ignores zero amounts and other accounts', () => {
    expect(
      classifyCardTx(
        tx({
          type: 'expense',
          expenseAmountMinor: 0,
          outflowAccountId: CARD,
        }),
        CARD,
      ),
    ).toBe('ignore');
    expect(
      classifyCardTx(
        tx({
          type: 'expense',
          expenseAmountMinor: 100,
          outflowAccountId: OTHER,
        }),
        CARD,
      ),
    ).toBe('ignore');
  });
});

describe('debitMagnitude / creditMagnitude', () => {
  it('returns absolute-style magnitudes for classified rows only', () => {
    const debitExp = tx({
      type: 'expense',
      expenseAmountMinor: 500,
      outflowAccountId: CARD,
    });
    expect(debitMagnitude(debitExp, CARD)).toBe(500);
    expect(creditMagnitude(debitExp, CARD)).toBe(0);

    const refund = tx({
      type: 'expense',
      expenseAmountMinor: -200,
      outflowAccountId: CARD,
    });
    expect(creditMagnitude(refund, CARD)).toBe(200);
    expect(debitMagnitude(refund, CARD)).toBe(0);

    const income = tx({
      type: 'income',
      incomeAmountMinor: 1000,
      inflowAccountId: CARD,
    });
    expect(creditMagnitude(income, CARD)).toBe(1000);

    const negIncome = tx({
      type: 'income',
      incomeAmountMinor: -75,
      inflowAccountId: CARD,
    });
    expect(debitMagnitude(negIncome, CARD)).toBe(75);
  });
});
