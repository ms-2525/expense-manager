import {
  lineBucket,
  partitionStatementLines,
  prevDueIsoForCycle,
  type StatementLineBounds,
} from '../statementLines';

const CARD = 'card-1';

function expense(id: string, date: string, amount: number) {
  return {
    id,
    transactionDate: date,
    type: 'expense' as const,
    expenseAmountMinor: amount,
    incomeAmountMinor: 0,
    transferAmountMinor: 0,
    outflowAccountId: CARD,
    inflowAccountId: null,
  };
}

function transferIn(id: string, date: string, amount: number) {
  return {
    id,
    transactionDate: date,
    type: 'transfer' as const,
    expenseAmountMinor: 0,
    incomeAmountMinor: 0,
    transferAmountMinor: amount,
    outflowAccountId: 'bank',
    inflowAccountId: CARD,
  };
}

const b: StatementLineBounds = {
  accountId: CARD,
  periodStartIso: '2026-02-14',
  activityEndIso: '2026-03-13',
  closeIso: '2026-03-13',
  dueIso: '2026-04-02',
  prevDueIso: '2026-03-05',
  isOpen: false,
};

describe('statement line buckets', () => {
  it('charges vs paid vs excluded prior paid', () => {
    expect(lineBucket(expense('e', '2026-02-28', 1000), b)).toBe('charges');
    expect(lineBucket(expense('r', '2026-03-06', -500), b)).toBe('charges');
    expect(lineBucket(transferIn('aPay', '2026-02-20', 3000), b)).toBeNull();
    expect(lineBucket(transferIn('bPay', '2026-03-20', 100), b)).toBe('paid');
  });

  it('partitions into charges and paid', () => {
    const lines = [
      transferIn('bPay', '2026-03-20', 1),
      transferIn('aPay', '2026-02-20', 1),
      expense('e', '2026-02-28', 1),
    ];
    const { charges, paid } = partitionStatementLines(lines, b);
    expect(charges.map((l) => l.id)).toEqual(['e']);
    expect(paid.map((l) => l.id)).toEqual(['bPay']);
  });

  it('prevDue for open uses newest closed due', () => {
    const cycles = [
      { isOpen: true, periodEndIso: '2026-04-13', dueDateIso: '2026-05-03' },
      { isOpen: false, periodEndIso: '2026-03-13', dueDateIso: '2026-04-02' },
      { isOpen: false, periodEndIso: '2026-02-13', dueDateIso: '2026-03-05' },
    ];
    expect(prevDueIsoForCycle(cycles, '2026-04-13', true)).toBe('2026-04-02');
    expect(prevDueIsoForCycle(cycles, '2026-03-13', false)).toBe('2026-03-05');
    expect(prevDueIsoForCycle(cycles, '2026-02-13', false)).toBeNull();
  });
});
