/**
 * Optimistic inbox list updates after Add → Save and Dismiss.
 * DB fingerprint write stays in saveSmsTransaction / upsertSmsFingerprintCancelled.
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

export type InboxDismissRestore = {
  candidate: SmsCandidate;
  index: number;
  previousFingerprintState: 'cancelled' | 'added' | undefined;
};

export function hideInboxCandidateForDismiss(
  candidates: readonly SmsCandidate[],
  parseContext: SmsParseContext | null,
  fingerprint: string,
): {
  candidates: SmsCandidate[];
  parseContext: SmsParseContext | null;
  restore: InboxDismissRestore | null;
} {
  const index = candidates.findIndex((c) => c.fingerprint === fingerprint);
  if (index < 0) {
    return {
      candidates: [...candidates],
      parseContext,
      restore: null,
    };
  }
  const candidate = candidates[index]!;
  const previousFingerprintState = parseContext?.fingerprintStates[fingerprint];
  const nextCandidates = candidates.filter((c) => c.fingerprint !== fingerprint);
  const restore: InboxDismissRestore = {
    candidate,
    index,
    previousFingerprintState,
  };
  if (!parseContext) {
    return { candidates: nextCandidates, parseContext: null, restore };
  }
  return {
    candidates: nextCandidates,
    parseContext: {
      ...parseContext,
      fingerprintStates: {
        ...parseContext.fingerprintStates,
        [fingerprint]: 'cancelled',
      },
    },
    restore,
  };
}

export function restoreInboxCandidateAfterDismissFail(
  candidates: readonly SmsCandidate[],
  parseContext: SmsParseContext | null,
  restore: InboxDismissRestore,
): {
  candidates: SmsCandidate[];
  parseContext: SmsParseContext | null;
} {
  const nextCandidates = [...candidates];
  const insertAt = Math.min(Math.max(restore.index, 0), nextCandidates.length);
  nextCandidates.splice(insertAt, 0, restore.candidate);
  if (!parseContext) {
    return { candidates: nextCandidates, parseContext: null };
  }
  const fingerprintStates = { ...parseContext.fingerprintStates };
  if (restore.previousFingerprintState) {
    fingerprintStates[restore.candidate.fingerprint] =
      restore.previousFingerprintState;
  } else {
    delete fingerprintStates[restore.candidate.fingerprint];
  }
  return {
    candidates: nextCandidates,
    parseContext: { ...parseContext, fingerprintStates },
  };
}
