import {
  isTransactionType,
  TRANSACTION_TYPES,
  type TransactionType,
} from '../transactionType';

describe('TransactionType hub', () => {
  it('exports the three canonical types', () => {
    expect(TRANSACTION_TYPES).toEqual(['income', 'expense', 'transfer']);
  });

  it('narrows string input', () => {
    expect(isTransactionType('income')).toBe(true);
    expect(isTransactionType('expense')).toBe(true);
    expect(isTransactionType('transfer')).toBe(true);
    expect(isTransactionType('refund')).toBe(false);
  });

  it('assigns to legacy alias shapes', () => {
    const t: TransactionType = 'transfer';
    const ledger: import('@/domain/money').LedgerTransactionType = t;
    const cashback: import('@/domain/money').CashbackTxnType = t;
    const masters: import('@/domain/masters').TxnTypeForMasters = t;
    expect(ledger).toBe('transfer');
    expect(cashback).toBe('transfer');
    expect(masters).toBe('transfer');
  });
});
