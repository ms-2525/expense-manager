/**
 * Optimistic inbox list updates after Add → Save (scroll preserve).
 * DB fingerprint write stays in saveSmsTransaction.
 */

import type { SmsParseContext } from '@/application/sms/parseContext';
import type { SmsCandidate } from '@/domain/sms';

export function removeInboxCandidateAsAdded(
  candidates: readonly SmsCandidate[],
  parseContext: SmsParseContext | null,
  fingerprint: string,
): {
  candidates: SmsCandidate[];
  parseContext: SmsParseContext | null;
} {
  const nextCandidates = candidates.filter((c) => c.fingerprint !== fingerprint);
  if (!parseContext) {
    return { candidates: nextCandidates, parseContext: null };
  }
  return {
    candidates: nextCandidates,
    parseContext: {
      ...parseContext,
      fingerprintStates: {
        ...parseContext.fingerprintStates,
        [fingerprint]: 'added',
      },
    },
  };
}
