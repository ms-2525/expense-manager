import { ledgerSignedCashbackMinor, totalsByIsoDate } from '@/domain/money';
import type { CatchUpCandidate } from '@/domain/recurring';
import type { Account } from '@/storage/local';
import { ledgerPills } from '@/ui/components/transactionLedgerRow';

import {
  catchUpCategoryIsInvestment,
  enrichCatchUpCandidates,
} from '../enrichCatchUpCandidates';

function account(over: Partial<Account> = {}): Account {
  return {
    id: 'acct-a',
    userId: 'user-1',
    name: 'Bank',
    type: 'Bank',
    isCreditCard: false,
    openingBalanceMinor: 0,
    openingAsOfDate: '2026-01-01',
    creditLimitMinor: null,
    billingCycleDay: null,
    paymentDueDay: null,
    minimumBalanceMinor: null,
    colorHex: null,
    icon: null,
    sortOrder: 0,
    rewardPointValuePaise: 100,
    isArchived: false,
    createdAt: 't',
    updatedAt: 't',
    ...over,
  };
}

function candidate(
  partial: Partial<CatchUpCandidate> &
    Pick<CatchUpCandidate, 'type' | 'scheduledDate'>,
): CatchUpCandidate {
  return {
    key: `k-${partial.scheduledDate}`,
    templateId: 'tpl-1',
    templateName: 'SIP',
    incomeAmountMinor: 0,
    expenseAmountMinor: 1000,
    transferAmountMinor: 0,
    outflowAccountId: 'acct-a',
    inflowAccountId: null,
    categoryId: 'cat-inv',
    subcategoryId: null,
    paymentModeId: null,
    payeeId: null,
    remarks: null,
    cashbackPercentBp: null,
    transactionTime: null,
    tagIds: [],
    pattern: 'monthly_once',
    ...partial,
  };
}

const investmentCategory = {
  id: 'cat-inv',
  userId: 'user-1',
  name: 'Mutual funds',
  kind: 'expense' as const,
  isInvestment: true,
  accountId: null,
  isSystem: false,
  icon: null,
  sortOrder: 0,
};

describe('catchUpCategoryIsInvestment', () => {
  it('is Inv only for expense + live investment flag', () => {
    expect(catchUpCategoryIsInvestment('expense', true)).toBe(true);
    expect(catchUpCategoryIsInvestment('expense', false)).toBe(false);
    expect(catchUpCategoryIsInvestment('income', true)).toBe(false);
  });
});

describe('enrichCatchUpCandidates', () => {
  it('investment-category expense paints Inv not Exp on the day header', () => {
    const lines = enrichCatchUpCandidates(
      [candidate({ type: 'expense', scheduledDate: '2026-08-01' })],
      [account()],
      [investmentCategory],
      [],
      [],
      [],
    );
    expect(lines[0]!.categoryIsInvestment).toBe(true);
    const day = totalsByIsoDate(lines);
    expect(day.get('2026-08-01')?.investmentCount).toBe(1);
    expect(day.get('2026-08-01')?.expenseCount).toBe(0);
  });

  it('keeps template cashback % on the global card amount', () => {
    const lines = enrichCatchUpCandidates(
      [
        candidate({
          type: 'expense',
          scheduledDate: '2026-08-01',
          expenseAmountMinor: 10_000,
          cashbackPercentBp: 500,
        }),
      ],
      [account()],
      [investmentCategory],
      [],
      [],
      [],
    );
    const row = lines[0]!;
    expect(row.cashbackPercentBp).toBe(500);
    expect(row.amountMinor).toBe(-10_000);
    expect(
      ledgerSignedCashbackMinor(
        row.amountMinor,
        row.cashbackPercentBp,
        row.type,
        row.rewardPointValuePaise ?? 100,
      ),
    ).toBe(500);
  });

  it('previews the live primary account value on a points card', () => {
    const lines = enrichCatchUpCandidates(
      [
        candidate({
          type: 'expense',
          scheduledDate: '2026-08-01',
          expenseAmountMinor: 10_000,
          cashbackPercentBp: 500,
        }),
      ],
      [account({ rewardPointValuePaise: 25 })],
      [investmentCategory],
      [],
      [],
      [],
    );
    const row = lines[0]!;
    expect(row.rewardPointValuePaise).toBe(25);
    expect(ledgerPills(row).map((p) => p.label)).toEqual(['5%*0.25 CB']);
    expect(
      ledgerSignedCashbackMinor(
        row.amountMinor,
        row.cashbackPercentBp,
        row.type,
        row.rewardPointValuePaise ?? 100,
      ),
    ).toBe(125);
  });
});
