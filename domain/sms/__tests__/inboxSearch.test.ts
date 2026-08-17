import { matchesSearchQuery } from '@/domain/transactions';

import { smsInboxSearchHaystack } from '../inboxSearch';
import type { SmsCandidate } from '../types';

function candidate(
  overrides: Partial<
    Pick<
      SmsCandidate,
      'body' | 'typeGuess' | 'transactionDate' | 'accountMatch'
    >
  > = {},
): Pick<
  SmsCandidate,
  'body' | 'typeGuess' | 'transactionDate' | 'accountMatch'
> {
  return {
    body: 'INR 1,500.00 debited from a/c XX1234',
    typeGuess: 'expense',
    transactionDate: '2026-08-17',
    accountMatch: { kind: 'unique', matchedAccountIds: ['acct-hdfc'] },
    ...overrides,
  };
}

const accounts = [{ accountId: 'acct-hdfc', accountName: 'HDFC Visa' }];

describe('smsInboxSearchHaystack', () => {
  it('matches tokens from the SMS body', () => {
    const hay = smsInboxSearchHaystack(candidate(), accounts);
    expect(matchesSearchQuery('inr 1,500', hay)).toBe(true);
    expect(matchesSearchQuery('xx1234', hay)).toBe(true);
    expect(matchesSearchQuery('xyz', hay)).toBe(false);
  });

  it('matches a linked account name that is not in the body', () => {
    const hay = smsInboxSearchHaystack(candidate(), accounts);
    expect(matchesSearchQuery('visa hdfc', hay)).toBe(true);
  });

  it('matches type and date', () => {
    const hay = smsInboxSearchHaystack(candidate(), accounts);
    expect(matchesSearchQuery('expense 2026-08-17', hay)).toBe(true);
    expect(matchesSearchQuery('income', hay)).toBe(false);
  });

  it('skips unknown account ids', () => {
    const hay = smsInboxSearchHaystack(
      candidate({
        accountMatch: { kind: 'none', matchedAccountIds: [] },
      }),
      accounts,
    );
    expect(matchesSearchQuery('hdfc', hay)).toBe(false);
    expect(matchesSearchQuery('debited', hay)).toBe(true);
  });
});
