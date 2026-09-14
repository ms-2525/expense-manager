import { buildCreditCardStatus } from '../buildCreditCardStatus';
import type {
  CreditCardStatusAccountInput,
  CreditCardStatusTxInput,
} from '../types';

const CARD = 'card-1';

function account(
  overrides: Partial<CreditCardStatusAccountInput> = {},
): CreditCardStatusAccountInput {
  return {
    id: CARD,
    name: 'Test Card',
    icon: '💳',
    isArchived: false,
    openingBalanceMinor: 0,
    openingAsOfDate: '2026-01-01',
    creditLimitMinor: 50_000_00,
    billingCycleDay: 13,
    paymentDueDay: 20,
    ...overrides,
  };
}

function expense(
  id: string,
  date: string,
  amountMinor: number,
): CreditCardStatusTxInput {
  return {
    id,
    transactionDate: date,
    type: 'expense',
    expenseAmountMinor: amountMinor,
    incomeAmountMinor: 0,
    transferAmountMinor: 0,
    outflowAccountId: CARD,
    inflowAccountId: null,
    cashbackPercentBp: 0,
    rewardPointValuePaise: 100,
  };
}

function transferIn(
  id: string,
  date: string,
  amountMinor: number,
): CreditCardStatusTxInput {
  return {
    id,
    transactionDate: date,
    type: 'transfer',
    expenseAmountMinor: 0,
    incomeAmountMinor: 0,
    transferAmountMinor: amountMinor,
    outflowAccountId: 'bank',
    inflowAccountId: CARD,
    cashbackPercentBp: 0,
    rewardPointValuePaise: 100,
  };
}

describe('buildCreditCardStatus', () => {
  it('incomplete when billing missing', () => {
    expect(
      buildCreditCardStatus(account({ billingCycleDay: null }), [], '2026-07-01')
        .incomplete,
    ).toBe(true);
  });

  it('rolls CF from pending', () => {
    const r = buildCreditCardStatus(
      account({ openingBalanceMinor: 0, openingAsOfDate: '2026-04-01' }),
      [
        expense('e', '2026-04-20', 4_000_00),
        transferIn('p', '2026-05-20', 1_500_00), // paid window after 13 May
      ],
      '2026-06-01',
    );
    const may = r.cycles.find((c) => c.periodEndIso === '2026-05-13' && !c.isOpen)!;
    expect(may.activityMinor).toBe(4_000_00);
    expect(may.paidMinor).toBe(1_500_00);
    expect(may.pendingMinor).toBe(2_500_00);
    expect(r.cycles[0]!.cfMinor).toBe(2_500_00);
  });

  it('opening cash-flow debt seeds CF', () => {
    const r = buildCreditCardStatus(
      account({ openingBalanceMinor: -7_500_00, openingAsOfDate: '2026-04-01' }),
      [],
      '2026-06-01',
    );
    expect(r.outstandingMinor).toBe(7_500_00);
    expect(r.outstandingDisplayMinor).toBe(-7_500_00);
  });

  it('open is blue', () => {
    const r = buildCreditCardStatus(
      account({ openingAsOfDate: '2026-07-14' }),
      [expense('e', '2026-07-16', 100_00)],
      '2026-07-20',
    );
    expect(r.cycles[0]!.isOpen).toBe(true);
    expect(r.cycles[0]!.color).toBe('blue');
    expect(r.cycles[0]!.activityMinor).toBe(100_00);
  });

  it('hub last carries statement and due dates from the closed cycle', () => {
    const r = buildCreditCardStatus(
      account({ openingBalanceMinor: 0, openingAsOfDate: '2026-04-01' }),
      [expense('e', '2026-04-20', 4_000_00)],
      '2026-06-01',
    );
    expect(r.hub.last).toEqual(
      expect.objectContaining({
        periodEndIso: '2026-05-13',
        statementDateIso: '2026-05-13',
        statementDays: -19,
        dueDateIso: '2026-06-02',
      }),
    );
  });
});
