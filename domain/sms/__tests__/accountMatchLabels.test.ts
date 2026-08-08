import {
  accountLabelForHome,
  matchAccounts,
  matchesHomeInboxScope,
} from '../index';
import type { SmsAccountChip } from '../types';

const accounts: SmsAccountChip[] = [
  {
    accountId: 'acct-hdfc',
    accountName: 'HDFC',
    keywords: ['HDFC'],
  },
  {
    accountId: 'acct-sbi',
    accountName: 'SBI',
    keywords: ['SBI'],
  },
];

describe('accountLabelForHome', () => {
  it('labels unique match with account name', () => {
    const match = matchAccounts('INR 100 debited HDFC A/c', accounts);
    expect(match.kind).toBe('unique');
    expect(accountLabelForHome(match, accounts)).toBe('HDFC');
  });

  it('labels multiple and none', () => {
    expect(
      accountLabelForHome(
        { kind: 'multiple', matchedAccountIds: ['acct-hdfc', 'acct-sbi'] },
        accounts,
      ),
    ).toBe('Multiple matches');
    expect(
      accountLabelForHome({ kind: 'none', matchedAccountIds: [] }, accounts),
    ).toBe('No account match');
  });

  it('falls back when unique id missing from account list', () => {
    expect(
      accountLabelForHome(
        { kind: 'unique', matchedAccountIds: ['ghost'] },
        accounts,
      ),
    ).toBe('Unknown');
  });
});

describe('matchesHomeInboxScope', () => {
  it('always true (home shows pipeline survivors)', () => {
    expect(matchesHomeInboxScope()).toBe(true);
  });
});

describe('matchAccounts multi', () => {
  it('returns multiple when two chips hit', () => {
    const match = matchAccounts('Paid via HDFC and SBI cards', accounts);
    expect(match.kind).toBe('multiple');
    expect(match.matchedAccountIds).toEqual(
      expect.arrayContaining(['acct-hdfc', 'acct-sbi']),
    );
  });
});
