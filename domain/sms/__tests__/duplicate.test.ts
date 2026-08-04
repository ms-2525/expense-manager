import {
  isPossibleDuplicate,
  withPossibleDuplicateFlags,
  type DuplicateCheckInput,
} from '../duplicate';
import type { DuplicateLedgerRow, SmsCandidate } from '../types';

function candidateInput(
  overrides: Partial<DuplicateCheckInput> = {},
): DuplicateCheckInput {
  return {
    transactionDate: '2026-07-31',
    amountMinor: 129900,
    accountMatch: { kind: 'unique', matchedAccountIds: ['acct-hdfc'] },
    typeGuess: 'expense',
    ...overrides,
  };
}

function ledgerRow(
  overrides: Partial<DuplicateLedgerRow> = {},
): DuplicateLedgerRow {
  return {
    transactionDate: '2026-07-31',
    amountMinor: 129900,
    accountId: 'acct-hdfc',
    accountIds: ['acct-hdfc'],
    type: 'expense',
    ...overrides,
  };
}

describe('isPossibleDuplicate', () => {
  describe('date window ±1 calendar day', () => {
    it('matches ledger one calendar day earlier', () => {
      expect(
        isPossibleDuplicate(
          candidateInput({ transactionDate: '2026-07-31' }),
          [ledgerRow({ transactionDate: '2026-07-30' })],
          [],
        ),
      ).toBe(true);
    });

    it('matches ledger one calendar day later', () => {
      expect(
        isPossibleDuplicate(
          candidateInput({ transactionDate: '2026-07-31' }),
          [ledgerRow({ transactionDate: '2026-08-01' })],
          [],
        ),
      ).toBe(true);
    });

    it('does not match ledger two calendar days apart', () => {
      expect(
        isPossibleDuplicate(
          candidateInput({ transactionDate: '2026-07-31' }),
          [ledgerRow({ transactionDate: '2026-07-29' })],
          [],
        ),
      ).toBe(false);
    });
  });

  describe('direction-aware non-transfer amounts', () => {
    it('matches expense outflow to expense spend', () => {
      expect(
        isPossibleDuplicate(
          candidateInput({ typeGuess: 'expense', amountMinor: 500000 }),
          [
            ledgerRow({
              type: 'expense',
              amountMinor: 500000,
            }),
          ],
          [],
        ),
      ).toBe(true);
    });

    it('does not match expense SMS to income ledger same abs amount', () => {
      expect(
        isPossibleDuplicate(
          candidateInput({ typeGuess: 'expense', amountMinor: 500000 }),
          [
            ledgerRow({
              type: 'income',
              amountMinor: 500000,
            }),
          ],
          [],
        ),
      ).toBe(false);
    });

    it('matches negative expense refund ledger to income SMS (same inflow direction)', () => {
      expect(
        isPossibleDuplicate(
          candidateInput({ typeGuess: 'income', amountMinor: 500000 }),
          [
            ledgerRow({
              type: 'expense',
              amountMinor: -500000,
            }),
          ],
          [],
        ),
      ).toBe(true);
    });

    it('matches negative income ledger to expense SMS (same outflow direction)', () => {
      expect(
        isPossibleDuplicate(
          candidateInput({ typeGuess: 'expense', amountMinor: 200000 }),
          [
            ledgerRow({
              type: 'income',
              amountMinor: -200000,
            }),
          ],
          [],
        ),
      ).toBe(true);
    });
  });

  describe('saved transfer abs-only amount', () => {
    it('matches expense SMS to transfer on abs amount', () => {
      expect(
        isPossibleDuplicate(
          candidateInput({ typeGuess: 'expense', amountMinor: 10000 }),
          [
            ledgerRow({
              type: 'transfer',
              amountMinor: 10000,
              accountId: 'acct-hdfc',
              accountIds: ['acct-hdfc', 'acct-cash'],
            }),
          ],
          [],
        ),
      ).toBe(true);
    });

    it('matches income SMS to transfer on abs amount despite direction difference', () => {
      expect(
        isPossibleDuplicate(
          candidateInput({ typeGuess: 'income', amountMinor: 10000 }),
          [
            ledgerRow({
              type: 'transfer',
              amountMinor: 10000,
              accountId: 'acct-hdfc',
              accountIds: ['acct-hdfc'],
            }),
          ],
          [],
        ),
      ).toBe(true);
    });
  });

  describe('account required', () => {
    it('does not flag when candidate has no account match', () => {
      expect(
        isPossibleDuplicate(
          candidateInput({
            accountMatch: { kind: 'none', matchedAccountIds: [] },
          }),
          [ledgerRow()],
          [],
        ),
      ).toBe(false);
    });

    it('does not flag unknown account on date+amount-only fallback', () => {
      expect(
        isPossibleDuplicate(
          candidateInput({
            accountMatch: { kind: 'none', matchedAccountIds: [] },
            transactionDate: '2026-07-30',
            amountMinor: 45000,
          }),
          [
            ledgerRow({
              transactionDate: '2026-07-30',
              amountMinor: 45000,
              accountId: 'acct-other',
              accountIds: ['acct-other'],
            }),
          ],
          [],
        ),
      ).toBe(false);
    });

    it('matches when unique account differs from ledger accounts', () => {
      expect(
        isPossibleDuplicate(
          candidateInput({
            accountMatch: {
              kind: 'unique',
              matchedAccountIds: ['acct-hdfc'],
            },
          }),
          [
            ledgerRow({
              accountId: 'acct-other',
              accountIds: ['acct-other'],
            }),
          ],
          [],
        ),
      ).toBe(false);
    });
  });

  describe('multiple matched accounts', () => {
    it('matches when any candidate account intersects ledger accounts', () => {
      expect(
        isPossibleDuplicate(
          candidateInput({
            accountMatch: {
              kind: 'multiple',
              matchedAccountIds: ['acct-hdfc', 'acct-sbi'],
            },
          }),
          [
            ledgerRow({
              accountId: 'acct-sbi',
              accountIds: ['acct-sbi'],
            }),
          ],
          [],
        ),
      ).toBe(true);
    });

    it('matches transfer inflow leg via multiple account chips', () => {
      expect(
        isPossibleDuplicate(
          candidateInput({
            amountMinor: 10000,
            accountMatch: {
              kind: 'unique',
              matchedAccountIds: ['acct-cash'],
            },
          }),
          [
            ledgerRow({
              type: 'transfer',
              amountMinor: 10000,
              accountId: 'acct-hdfc',
              accountIds: ['acct-hdfc', 'acct-cash'],
            }),
          ],
          [],
        ),
      ).toBe(true);
    });

    it('uses inbox account when opened from account doorway', () => {
      expect(
        isPossibleDuplicate(
          candidateInput({
            accountMatch: { kind: 'none', matchedAccountIds: [] },
            inboxAccountId: 'acct-hdfc',
          }),
          [ledgerRow()],
          [],
        ),
      ).toBe(true);
    });
  });

  describe('open SMS candidates', () => {
    it('flags against a matching open candidate', () => {
      expect(
        isPossibleDuplicate(
          candidateInput(),
          [],
          [
            {
              transactionDate: '2026-07-31',
              amountMinor: 129900,
              accountMatch: {
                kind: 'unique',
                matchedAccountIds: ['acct-hdfc'],
              },
              typeGuess: 'expense',
            },
          ],
        ),
      ).toBe(true);
    });

    it('does not match open candidate with opposite money direction', () => {
      expect(
        isPossibleDuplicate(
          candidateInput({ typeGuess: 'expense' }),
          [],
          [
            {
              transactionDate: '2026-07-31',
              amountMinor: 129900,
              accountMatch: {
                kind: 'unique',
                matchedAccountIds: ['acct-hdfc'],
              },
              typeGuess: 'income',
            },
          ],
        ),
      ).toBe(false);
    });
  });
});

describe('withPossibleDuplicateFlags', () => {
  function smsCandidate(
    fingerprint: string,
    overrides: Partial<SmsCandidate> = {},
  ): SmsCandidate {
    return {
      fingerprint,
      typeGuess: 'expense',
      amountMinor: 129900,
      transactionDate: '2026-07-31',
      transactionTime: null,
      dateSource: 'message',
      accountMatch: { kind: 'unique', matchedAccountIds: ['acct-hdfc'] },
      body: 'test',
      receivedAt: '2026-08-01T10:00:00.000Z',
      possibleDuplicate: false,
      ...overrides,
    };
  }

  it('flags both matching open SMS mutually', () => {
    const candidates = [
      smsCandidate('fp-a'),
      smsCandidate('fp-b', { receivedAt: '2026-08-01T09:00:00.000Z' }),
    ];
    const flagged = withPossibleDuplicateFlags(candidates, []);
    expect(flagged[0].possibleDuplicate).toBe(true);
    expect(flagged[1].possibleDuplicate).toBe(true);
  });

  it('does not flag either when accounts do not match', () => {
    const candidates = [
      smsCandidate('fp-a'),
      smsCandidate('fp-b', {
        accountMatch: {
          kind: 'unique',
          matchedAccountIds: ['acct-other'],
        },
      }),
    ];
    const flagged = withPossibleDuplicateFlags(candidates, []);
    expect(flagged[0].possibleDuplicate).toBe(false);
    expect(flagged[1].possibleDuplicate).toBe(false);
  });
});
