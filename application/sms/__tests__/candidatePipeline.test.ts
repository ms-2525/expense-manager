import {
  parseCapturedMessages,
  selectMessagesForFullRescan,
} from '../candidatePipeline';
import type { SmsParseContext } from '../parseContext';
import type { CapturedSmsMessage } from '@/capture/smsTypes';

const keywords = {
  expense: ['debited'],
  income: ['credited'],
  skip: ['otp'],
  currency: ['INR', '₹', 'Rs'],
  excludeAccountNumbers: [] as string[],
};

const accounts = [
  {
    accountId: 'acct-hdfc',
    accountName: 'HDFC',
    keywords: ['HDFC'],
  },
];

function ctx(
  partial: Partial<SmsParseContext> = {},
): SmsParseContext {
  return {
    keywords,
    accounts,
    fingerprintStates: {},
    ledgerDuplicates: [],
    accountKeywordCounts: { 'acct-hdfc': 1, 'acct-cash': 0 },
    ...partial,
  };
}

function msg(
  partial: Partial<CapturedSmsMessage> & Pick<CapturedSmsMessage, 'body'>,
): CapturedSmsMessage {
  return {
    deviceSmsId: partial.deviceSmsId ?? `id-${partial.body.slice(0, 8)}`,
    body: partial.body,
    receivedAt: partial.receivedAt ?? '2026-08-01T10:00:00.000Z',
    originatingAddress: partial.originatingAddress ?? '+91',
  };
}

describe('parseCapturedMessages', () => {
  it('parses expense candidates and sorts newest first', () => {
    const messages = [
      msg({
        body: 'INR 100.00 debited from HDFC',
        receivedAt: '2026-08-01T09:00:00.000Z',
        deviceSmsId: 'old',
      }),
      msg({
        body: 'INR 200.00 debited from HDFC',
        receivedAt: '2026-08-01T11:00:00.000Z',
        deviceSmsId: 'new',
      }),
    ];
    const out = parseCapturedMessages(messages, ctx());
    expect(out.length).toBe(2);
    expect(out[0]!.amountMinor).toBe(20000);
    expect(out[1]!.amountMinor).toBe(10000);
  });

  it('dedupes by fingerprint keeping the newer message', () => {
    const body = 'INR 50.00 debited from HDFC';
    const messages = [
      msg({
        body,
        receivedAt: '2026-08-01T09:00:00.000Z',
        deviceSmsId: 'same-fp',
      }),
      msg({
        body,
        receivedAt: '2026-08-01T12:00:00.000Z',
        deviceSmsId: 'same-fp',
      }),
    ];
    const out = parseCapturedMessages(messages, ctx());
    expect(out).toHaveLength(1);
    expect(out[0]!.receivedAt).toBe('2026-08-01T12:00:00.000Z');
  });

  it('filters account inbox to chip matches when account has keywords', () => {
    const mapped = msg({
      body: 'INR 10.00 debited HDFC',
      deviceSmsId: 'mapped',
    });
    const unmapped = msg({
      body: 'INR 10.00 debited somewhere',
      deviceSmsId: 'unmapped',
    });
    const home = parseCapturedMessages([mapped, unmapped], ctx());
    expect(home.length).toBe(2);

    const accountInbox = parseCapturedMessages(
      [mapped, unmapped],
      ctx(),
      'acct-hdfc',
    );
    expect(accountInbox).toHaveLength(1);
    expect(accountInbox[0]!.fingerprint).toContain('mapped');
  });

  it('account with zero chips only shows unmapped candidates', () => {
    const mapped = msg({
      body: 'INR 10.00 debited HDFC',
      deviceSmsId: 'mapped2',
    });
    const unmapped = msg({
      body: 'INR 10.00 debited somewhere',
      deviceSmsId: 'unmapped2',
    });
    const cashInbox = parseCapturedMessages(
      [mapped, unmapped],
      ctx(),
      'acct-cash',
    );
    expect(cashInbox).toHaveLength(1);
    expect(cashInbox[0]!.accountMatch.kind).toBe('none');
  });

  it('skips non-candidate outcomes (no type keywords)', () => {
    const out = parseCapturedMessages(
      [msg({ body: 'Your OTP is 123456', deviceSmsId: 'otp' })],
      ctx(),
    );
    expect(out).toEqual([]);
  });
});

describe('selectMessagesForFullRescan', () => {
  it('keeps newest-first window (delegates to domain selectFullRescanMessages)', () => {
    const now = Date.now();
    const messages = Array.from({ length: 5 }, (_, i) =>
      msg({
        body: `INR ${i + 1}.00 debited HDFC`,
        receivedAt: new Date(now - i * 60_000).toISOString(),
        deviceSmsId: `m-${i}`,
      }),
    );
    const selected = selectMessagesForFullRescan(messages);
    expect(selected.length).toBe(5);
    expect(selected[0]!.deviceSmsId).toBe('m-0');
  });
});
