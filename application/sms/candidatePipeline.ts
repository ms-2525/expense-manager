import {
  matchesAccountInboxScope,
  matchesHomeInboxScope,
  parseSmsMessage,
  selectFullRescanMessages,
  type DuplicateCandidateRow,
  type RawSmsMessage,
  type SmsCandidate,
} from '@/domain/sms';
import type { CapturedSmsMessage } from '@/capture/smsTypes';
import type { SmsParseContext } from './parseContext';

function toRawMessage(message: CapturedSmsMessage): RawSmsMessage {
  return {
    body: message.body,
    receivedAt: message.receivedAt,
    deviceSmsId: message.deviceSmsId,
    originatingAddress: message.originatingAddress,
  };
}

function scopeFilter(
  candidate: SmsCandidate,
  inboxAccountId: string | undefined,
  ctx: SmsParseContext,
): boolean {
  if (inboxAccountId) {
    const count = ctx.accountKeywordCounts[inboxAccountId] ?? 0;
    return matchesAccountInboxScope(
      candidate.accountMatch,
      inboxAccountId,
      count,
    );
  }
  return matchesHomeInboxScope();
}

export function parseCapturedMessages(
  messages: readonly CapturedSmsMessage[],
  ctx: SmsParseContext,
  inboxAccountId?: string,
): SmsCandidate[] {
  const openCandidates: SmsCandidate[] = [];
  const openDuplicateRows: DuplicateCandidateRow[] = [];
  const byFingerprint = new Map<string, SmsCandidate>();

  for (const message of messages) {
    const outcome = parseSmsMessage({
      message: toRawMessage(message),
      keywords: ctx.keywords,
      accounts: ctx.accounts,
      fingerprintStates: ctx.fingerprintStates,
      ledgerDuplicates: ctx.ledgerDuplicates,
      openCandidates: openDuplicateRows,
      inboxAccountId,
    });

    if (outcome.kind !== 'candidate') continue;
    const candidate = outcome.candidate;
    if (!scopeFilter(candidate, inboxAccountId, ctx)) continue;

    openCandidates.push(candidate);
    openDuplicateRows.push({
      transactionDate: candidate.transactionDate,
      amountMinor: candidate.amountMinor,
      typeGuess: candidate.typeGuess,
      accountMatch: candidate.accountMatch,
      inboxAccountId,
    });
    const existing = byFingerprint.get(candidate.fingerprint);
    if (
      !existing ||
      new Date(candidate.receivedAt) > new Date(existing.receivedAt)
    ) {
      byFingerprint.set(candidate.fingerprint, candidate);
    }
  }

  return [...byFingerprint.values()].sort(
    (a, b) =>
      new Date(b.receivedAt).getTime() - new Date(a.receivedAt).getTime(),
  );
}

export function selectMessagesForFullRescan(
  messages: readonly CapturedSmsMessage[],
): CapturedSmsMessage[] {
  return selectFullRescanMessages(
    messages.map((m) => ({ ...m, receivedAt: m.receivedAt })),
  );
}
