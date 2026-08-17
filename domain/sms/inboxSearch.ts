/**
 * SMS inbox type-to-find haystack.
 * Body + matched account names + type + date. Sender is not on SmsCandidate.
 */

import type { SmsAccountChip, SmsCandidate } from './types';

export type SmsInboxSearchAccount = Pick<
  SmsAccountChip,
  'accountId' | 'accountName'
>;

export function smsInboxSearchHaystack(
  candidate: Pick<
    SmsCandidate,
    'body' | 'typeGuess' | 'transactionDate' | 'accountMatch'
  >,
  accounts: readonly SmsInboxSearchAccount[],
): string {
  const names = candidate.accountMatch.matchedAccountIds
    .map((id) => accounts.find((a) => a.accountId === id)?.accountName)
    .filter((name): name is string => Boolean(name));
  return [
    candidate.body,
    ...names,
    candidate.typeGuess,
    candidate.transactionDate,
  ].join(' ');
}
