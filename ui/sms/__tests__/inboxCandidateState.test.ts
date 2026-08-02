import type { SmsParseContext } from '@/application/sms/parseContext';
import type { SmsCandidate } from '@/domain/sms';

import { removeInboxCandidateAsAdded } from '@/ui/sms/inboxCandidateState';

function stubCandidate(fingerprint: string): SmsCandidate {
  return {
    fingerprint,
    body: 'x',
    receivedAt: '2026-08-01T10:00:00.000Z',
    transactionDate: '2026-08-01',
    transactionTime: null,
    amountMinor: 100,
    typeGuess: 'expense',
    accountMatch: { kind: 'none', matchedAccountIds: [] },
    dateSource: 'received',
    possibleDuplicate: false,
  };
}

function stubContext(
  fingerprintStates: SmsParseContext['fingerprintStates'] = {},
): SmsParseContext {
  return {
    keywords: {
      expense: [],
      income: [],
      skip: [],
      currency: [],
      excludeAccountNumbers: [],
    },
    accounts: [],
    fingerprintStates,
    accountKeywordCounts: {},
    ledgerDuplicates: [],
  };
}

describe('removeInboxCandidateAsAdded', () => {
  it('removes the fingerprint from candidates and marks added in parse context', () => {
    const candidates = [stubCandidate('fp-a'), stubCandidate('fp-b')];
    const parseContext = stubContext({ 'fp-a': 'cancelled' });

    const next = removeInboxCandidateAsAdded(candidates, parseContext, 'fp-a');

    expect(next.candidates.map((c) => c.fingerprint)).toEqual(['fp-b']);
    expect(next.parseContext?.fingerprintStates['fp-a']).toBe('added');
    expect(next.parseContext?.fingerprintStates).not.toBe(
      parseContext.fingerprintStates,
    );
  });

  it('leaves parseContext null when there is no context', () => {
    const candidates = [stubCandidate('fp-a')];
    const next = removeInboxCandidateAsAdded(candidates, null, 'fp-a');
    expect(next.candidates).toEqual([]);
    expect(next.parseContext).toBeNull();
  });
});
