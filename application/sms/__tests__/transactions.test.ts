import type { SmsCandidate } from '@/domain/sms';
import { buildSmsAddHandoff, buildSmsTransactionSeed } from '../transactions';

function baseCandidate(
  overrides: Partial<SmsCandidate> = {},
): SmsCandidate {
  return {
    fingerprint: 'fp-1',
    typeGuess: 'expense',
    amountMinor: 12_900,
    transactionDate: '2026-08-01',
    transactionTime: null,
    dateSource: 'message',
    accountMatch: { kind: 'unique', matchedAccountIds: ['acct-1'] },
    body: 'debited',
    receivedAt: '2026-08-01T10:00:00.000Z',
    possibleDuplicate: false,
    ...overrides,
  };
}

describe('buildSmsTransactionSeed', () => {
  it('uses parsed amount for expense candidates', () => {
    const seed = buildSmsTransactionSeed({ candidate: baseCandidate() });
    expect(seed.expenseAmountMinor).toBe(12_900);
  });

  it('keeps amount minors at 0 when SMS amount was not detected', () => {
    const seed = buildSmsTransactionSeed({
      candidate: baseCandidate({ amountMinor: null }),
    });
    expect(seed.expenseAmountMinor).toBe(0);
  });
});

describe('buildSmsAddHandoff', () => {
  it('carries parse cautions alongside the transaction seed', () => {
    const candidate = baseCandidate({
      possibleDuplicate: true,
      transactionDate: '2026-08-01',
      receivedAt: '2026-08-05T10:00:00.000Z',
    });
    const handoff = buildSmsAddHandoff({ candidate });
    expect(handoff.transactionSeed.expenseAmountMinor).toBe(12_900);
    expect(handoff.parseCautions.map((c) => c.kind)).toEqual([
      'possibleDuplicate',
      'dateSourceMessage',
      'dateFarFromReceived',
    ]);
  });
});
