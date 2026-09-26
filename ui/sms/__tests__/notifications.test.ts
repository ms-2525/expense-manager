import { Platform } from 'react-native';

import { isoToLocalDate } from '@/domain/dates/calendarDate';
import type { SmsCandidate, SmsAccountChip } from '@/domain/sms';
import {
  buildSmsNotificationContent,
  smsNotificationBodyKey,
  smsNotificationIdentifierFromBody,
  __resetSmsNotificationDedupeForTests,
  showSmsCandidateNotification,
} from '@/ui/sms/notifications';

jest.mock('expo-notifications', () => ({
  setNotificationHandler: jest.fn(),
  getPermissionsAsync: jest.fn(async () => ({ granted: true })),
  requestPermissionsAsync: jest.fn(async () => ({ granted: true })),
  setNotificationChannelAsync: jest.fn(async () => ({})),
  scheduleNotificationAsync: jest.fn(async () => 'id'),
  AndroidImportance: { HIGH: 4 },
  AndroidNotificationPriority: { MAX: 'max' },
  addNotificationResponseReceivedListener: jest.fn(() => ({
    remove: jest.fn(),
  })),
  getLastNotificationResponseAsync: jest.fn(async () => null),
  clearLastNotificationResponse: jest.fn(),
}));

const Notifications = jest.requireMock('expo-notifications') as {
  scheduleNotificationAsync: jest.Mock;
  getPermissionsAsync: jest.Mock;
  requestPermissionsAsync: jest.Mock;
};

const accounts: SmsAccountChip[] = [
  {
    accountId: 'acc-1',
    accountName: 'HDFC Salary',
    keywords: ['hdfc'],
  },
];

function makeCandidate(overrides: Partial<SmsCandidate> = {}): SmsCandidate {
  return {
    fingerprint: 'dev:42',
    typeGuess: 'expense',
    amountMinor: 125000,
    transactionDate: '2026-08-03',
    transactionTime: '13:00:00',
    dateSource: 'message',
    accountMatch: {
      kind: 'unique',
      matchedAccountIds: ['acc-1'],
    },
    body: 'INR 1,250.00 debited from A/c XX1234 on 03-08-26. Avl Bal INR 10,000.00',
    receivedAt: '2026-08-03T13:00:00.000Z',
    possibleDuplicate: false,
    ...overrides,
  };
}

describe('sms notification content', () => {
  it('puts amount, payee, date, and time on the title and the expandable body', () => {
    const { title, body } = buildSmsNotificationContent(
      makeCandidate(),
      accounts,
      '₹',
      'DD-MMM-YYYY',
      '24h',
    );
    expect(title).toBe('-₹1,250.00 | 03-Aug-2026 | 13:00');
    expect(body.startsWith('-₹1,250.00 | 03-Aug-2026 | 13:00')).toBe(true);
    expect(body).toContain(
      'INR 1,250.00 debited from A/c XX1234 on 03-08-26. Avl Bal INR 10,000.00',
    );
    // Multi-line: summary then blank line then SMS
    expect(body.split('\n\n')).toHaveLength(2);
  });

  it('includes a single quiet-fill payee between amount and date', () => {
    const { title } = buildSmsNotificationContent(
      makeCandidate(),
      accounts,
      '₹',
      'DD-MMM-YYYY',
      '24h',
      'indian',
      'MakeMyTrip',
    );
    expect(title).toBe('-₹1,250.00 | MakeMyTrip | 03-Aug-2026 | 13:00');
  });

  it('uses a plus sign for income', () => {
    const { title } = buildSmsNotificationContent(
      makeCandidate({ typeGuess: 'income' }),
      accounts,
      '₹',
      'DD-MMM-YYYY',
      '24h',
    );
    expect(title.startsWith('+₹1,250.00 | 03-Aug-2026 | 13:00')).toBe(true);
  });

  it('uses profile amount display format', () => {
    const { title, body } = buildSmsNotificationContent(
      makeCandidate(),
      accounts,
      '₹',
      'DD-MMM-YYYY',
      '24h',
      'integer',
    );
    expect(title).toBe('-₹1250.00 | 03-Aug-2026 | 13:00');
    expect(body.startsWith('-₹1250.00 | 03-Aug-2026 | 13:00')).toBe(true);
  });

  it('formats time with AM/PM when profile uses 12h', () => {
    const { body } = buildSmsNotificationContent(
      makeCandidate({ transactionTime: '06:52:00' }),
      accounts,
      '₹',
      'DD-MMM-YYYY',
      '12h',
    );
    expect(body).toContain('03-Aug-2026 | 6:52 AM');
    expect(body).not.toContain('06:52');
  });

  it('includes duplicate and date-mismatch cautions in the body', () => {
    const { body } = buildSmsNotificationContent(
      makeCandidate({
        possibleDuplicate: true,
        transactionDate: '2026-08-01',
        receivedAt: (() => {
          const day = isoToLocalDate('2026-08-05');
          day.setHours(10, 0, 0, 0);
          return day.toISOString();
        })(),
      }),
      accounts,
      '₹',
      'DD-MMM-YYYY',
      '24h',
    );
    expect(body).toContain('Possible duplicate · 4 days far received vs parsed');
  });

  it('builds a body-hash tray id shared with native posts', () => {
    const body = 'INR 1,250.00 debited';
    expect(smsNotificationIdentifierFromBody(body)).toMatch(
      /^sms-candidate:bodyhash:[0-9a-f]{8}$/,
    );
    expect(smsNotificationIdentifierFromBody(`  ${body}  `)).toBe(
      smsNotificationIdentifierFromBody(body),
    );
  });

  it('normalizes body keys for dedupe', () => {
    expect(smsNotificationBodyKey('  hello  ')).toBe('body:hello');
  });
});

describe('showSmsCandidateNotification dedupe', () => {
  const originalOs = Platform.OS;

  beforeEach(() => {
    __resetSmsNotificationDedupeForTests();
    Notifications.scheduleNotificationAsync.mockClear();
    Notifications.getPermissionsAsync.mockResolvedValue({ granted: true });
    Notifications.requestPermissionsAsync.mockResolvedValue({ granted: true });
    Object.defineProperty(Platform, 'OS', {
      configurable: true,
      get: () => 'android',
    });
  });

  afterEach(() => {
    Object.defineProperty(Platform, 'OS', {
      configurable: true,
      get: () => originalOs,
    });
  });

  it('schedules once for the same fingerprint', async () => {
    const candidate = makeCandidate();
    await showSmsCandidateNotification(candidate, accounts, '₹');
    await showSmsCandidateNotification(candidate, accounts, '₹');
    expect(Notifications.scheduleNotificationAsync).toHaveBeenCalledTimes(1);
    expect(Notifications.scheduleNotificationAsync).toHaveBeenCalledWith(
      expect.objectContaining({
        identifier: smsNotificationIdentifierFromBody(candidate.body),
        content: expect.objectContaining({
          title: '-₹1,250.00 | 03-08-2026 | 13:00',
          priority: 'max',
          sound: true,
          data: {
            smsFingerprint: 'dev:42',
            smsBody: candidate.body,
          },
        }),
      }),
    );
  });

  it('dedupes when fingerprint differs but SMS body is the same', async () => {
    await showSmsCandidateNotification(
      makeCandidate({ fingerprint: 'hash:aaaa' }),
      accounts,
      '₹',
    );
    await showSmsCandidateNotification(
      makeCandidate({ fingerprint: 'dev:42' }),
      accounts,
      '₹',
    );
    expect(Notifications.scheduleNotificationAsync).toHaveBeenCalledTimes(1);
  });

  it('allows a different SMS body to notify again', async () => {
    await showSmsCandidateNotification(makeCandidate(), accounts, '₹');
    await showSmsCandidateNotification(
      makeCandidate({
        fingerprint: 'dev:99',
        body: 'Different bank debit of INR 500.00',
        amountMinor: 50000,
      }),
      accounts,
      '₹',
    );
    expect(Notifications.scheduleNotificationAsync).toHaveBeenCalledTimes(2);
  });

  it('one real SMS → one notification even if re-fired five times', async () => {
    const candidate = makeCandidate({ fingerprint: 'dev:same' });
    await Promise.all(
      Array.from({ length: 5 }, () =>
        showSmsCandidateNotification(candidate, accounts, '₹'),
      ),
    );
    expect(Notifications.scheduleNotificationAsync).toHaveBeenCalledTimes(1);
    expect(Notifications.scheduleNotificationAsync.mock.calls[0]![0]).toEqual(
      expect.objectContaining({
        identifier: smsNotificationIdentifierFromBody(candidate.body),
      }),
    );
  });

  it('two different SMS within ~2s (concurrent) → two notifications', async () => {
    const first = makeCandidate({
      fingerprint: 'dev:1',
      body: 'HDFC: INR 100.00 debited. Ref UPI1',
      amountMinor: 10000,
    });
    const second = makeCandidate({
      fingerprint: 'dev:2',
      body: 'HDFC: INR 250.00 debited. Ref UPI2',
      amountMinor: 25000,
    });

    // Simulate both arriving nearly together (no artificial delay required —
    // dedupe is by message identity, not by a time window).
    await Promise.all([
      showSmsCandidateNotification(first, accounts, '₹'),
      showSmsCandidateNotification(second, accounts, '₹'),
    ]);

    expect(Notifications.scheduleNotificationAsync).toHaveBeenCalledTimes(2);
    const ids = Notifications.scheduleNotificationAsync.mock.calls.map(
      (call) => call[0].identifier as string,
    );
    expect(ids.sort()).toEqual(
      [
        smsNotificationIdentifierFromBody(first.body),
        smsNotificationIdentifierFromBody(second.body),
      ].sort(),
    );
  });

  it('rapid sequential different SMS still each notify once', async () => {
    for (let i = 0; i < 3; i += 1) {
      await showSmsCandidateNotification(
        makeCandidate({
          fingerprint: `dev:rapid-${i}`,
          body: `Bank SMS number ${i}: INR ${(i + 1) * 10}.00 debited`,
          amountMinor: (i + 1) * 1000,
        }),
        accounts,
        '₹',
      );
    }
    expect(Notifications.scheduleNotificationAsync).toHaveBeenCalledTimes(3);
  });

  it('posts immediately with trigger null (no alarm / no in-process wait)', async () => {
    const candidate = makeCandidate({
      fingerprint: 'dev:fresh',
      body: 'HDFC: INR 99.00 debited just now',
    });
    await showSmsCandidateNotification(candidate, accounts, '₹');
    expect(Notifications.scheduleNotificationAsync).toHaveBeenCalledWith(
      expect.objectContaining({
        identifier: smsNotificationIdentifierFromBody(candidate.body),
        trigger: null,
      }),
    );
  });

  it('does not consume dedupe when notification permission is denied', async () => {
    Notifications.getPermissionsAsync.mockResolvedValue({ granted: false });
    Notifications.requestPermissionsAsync.mockResolvedValue({
      granted: false,
    });
    const candidate = makeCandidate({ fingerprint: 'dev:perm' });
    await expect(
      showSmsCandidateNotification(candidate, accounts, '₹'),
    ).resolves.toBe(false);
    expect(Notifications.scheduleNotificationAsync).not.toHaveBeenCalled();

    Notifications.getPermissionsAsync.mockResolvedValue({ granted: true });
    Notifications.requestPermissionsAsync.mockResolvedValue({ granted: true });
    await expect(
      showSmsCandidateNotification(candidate, accounts, '₹'),
    ).resolves.toBe(true);
    expect(Notifications.scheduleNotificationAsync).toHaveBeenCalledTimes(1);
  });
});
