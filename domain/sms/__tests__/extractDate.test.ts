import { ISO_DATE_PATTERN, isoToLocalDate } from '@/domain/dates/calendarDate';
import { extractTransactionDate } from '../extractDate';
import {
  SMS_DATE_FORMAT_CATALOG,
  SMS_DATE_STORAGE_EXAMPLE,
} from '../supportedDateFormats';
import { FIXTURE_SMS } from '../fixtures';

const RECEIVED = '2026-08-01T14:30:00.000Z';

function localReceivedIso(isoDate: string, timeHm: string): string {
  const day = isoToLocalDate(isoDate);
  const [hours, minutes] = timeHm.split(':').map(Number);
  day.setHours(hours, minutes, 0, 0);
  return day.toISOString();
}

function fromMessage(
  body: string,
  expectedDate: string,
  expectedTime: string | null = null,
) {
  const result = extractTransactionDate(body, RECEIVED);
  expect(result).toEqual({
    transactionDate: expectedDate,
    transactionTime: expectedTime,
    dateSource: 'message',
  });
}

describe('extractTransactionDate', () => {
  describe('named month formats', () => {
    it('parses dd-MMM-yy with dashes', () => {
      fromMessage('debited on 31-Jul-26. Info', '2026-07-31');
    });

    it('parses dd-MMM-yyyy', () => {
      fromMessage('txn on 08-Jul-2026', '2026-07-08');
    });

    it('parses glued 22Sep26 with a clock, as in a UPI debit SMS', () => {
      fromMessage(
        'Debited Rs 1651.75 from a/c X4152 on 22Sep26 10:22 via UPI to MAKEMYTRIP',
        '2026-09-22',
        '10:22',
      );
    });

    it('does not treat a card validity month-first date as the transaction date', () => {
      const result = extractTransactionDate(
        'INR 3000.00 has been debited. Updated Balance: INR 1500.00 Validity: Mar 21, 2027',
        RECEIVED,
      );
      expect(result.dateSource).toBe('received');
    });

    it('parses compact ddMMMyy', () => {
      fromMessage('Alert 08Jul26 INR 500 debited', '2026-07-08');
    });

    it('parses compact ddMMMYYYY uppercase month', () => {
      fromMessage('Alert 08JUL2026 INR 500 debited', '2026-07-08');
    });

    it('parses space-separated dd MMM yyyy', () => {
      fromMessage('paid on 08 JUL 2026 at store', '2026-07-08');
    });

    it('parses dot-separated dd.MMM.yyyy', () => {
      fromMessage('txn 08.Jul.2026 completed', '2026-07-08');
    });

    it('uses fixture HDFC debit date', () => {
      const result = extractTransactionDate(FIXTURE_SMS.hdfcDebit, RECEIVED);
      expect(result.transactionDate).toBe('2026-07-31');
      expect(result.dateSource).toBe('message');
    });
  });

  describe('numeric formats (Indian DD-MM-YYYY bias)', () => {
    it('parses dd-MM-yy', () => {
      fromMessage('debited on 08-07-26', '2026-07-08');
    });

    it('parses dd-MM-yyyy', () => {
      fromMessage('debited on 08-07-2026', '2026-07-08');
    });

    it('parses dd/MM/yyyy', () => {
      fromMessage('debited on 08/07/2026', '2026-07-08');
    });

    it('parses dd/MM/yy', () => {
      fromMessage('debited on 08/07/26', '2026-07-08');
    });

    it('parses dd.MM.yyyy', () => {
      fromMessage('debited on 08.07.2026', '2026-07-08');
    });

    it('treats first segment as day when ambiguous', () => {
      fromMessage('txn 15-03-2026', '2026-03-15');
    });
  });

  describe('optional trailing time', () => {
    it('parses 24h HH:mm', () => {
      fromMessage('txn 08-07-2026 14:30 debited', '2026-07-08', '14:30');
    });

    it('parses 24h HH:mm:ss and drops seconds', () => {
      fromMessage('txn 08-07-2026 14:30:45', '2026-07-08', '14:30');
    });

    it('parses 12h h:mm PM', () => {
      fromMessage('txn 08Jul26 2:30 PM', '2026-07-08', '14:30');
    });

    it('parses 12h HH:mmpm without space', () => {
      fromMessage('txn 31-Jul-26 02:30pm', '2026-07-31', '14:30');
    });

    it('parses 12h HH:mm:ss PM with seconds', () => {
      fromMessage('txn 08-07-2026 07:00:00 PM debited', '2026-07-08', '19:00');
      fromMessage('txn 08-07-2026 07:00:00PM debited', '2026-07-08', '19:00');
    });

    it('parses 12h compact HHMMSS with any spacing before AM/PM', () => {
      fromMessage('txn 08-07-2026 070000 PM debited', '2026-07-08', '19:00');
      fromMessage('txn 08-07-2026 070000PM debited', '2026-07-08', '19:00');
      fromMessage('txn 08-07-2026 070000    pm debited', '2026-07-08', '19:00');
    });

    it('parses 12h compact HHMM with any spacing before AM/PM', () => {
      fromMessage('txn 08-07-2026 0700 PM debited', '2026-07-08', '19:00');
      fromMessage('txn 08-07-2026 0700PM debited', '2026-07-08', '19:00');
      fromMessage('txn 08-07-2026 1200AM debited', '2026-07-08', '00:00');
      fromMessage('txn 08-07-2026 1200 PM debited', '2026-07-08', '12:00');
    });

    it('parses 24h compact HHMMSS and HHMM', () => {
      fromMessage('txn 08-07-2026 190000 debited', '2026-07-08', '19:00');
      fromMessage('txn 08-07-2026 1900 debited', '2026-07-08', '19:00');
      fromMessage('txn 08-07-2026 07:00:00 debited', '2026-07-08', '07:00');
    });

    it('returns null time when only date present', () => {
      fromMessage('txn 08-07-2026 debited', '2026-07-08', null);
    });
  });

  describe('comma or semicolon before time', () => {
    it('parses dd-MM-yy, HH:mm:ss with comma', () => {
      fromMessage('txn 02-08-26, 22:44:58 debited', '2026-08-02', '22:44');
    });

    it('parses dd-MM-yy; HH:mm:ss with semicolon', () => {
      fromMessage('txn 02-08-26; 22:44:58 debited', '2026-08-02', '22:44');
    });

    it('parses spaced comma separator', () => {
      fromMessage('txn 02-08-26 , 22:44:58 debited', '2026-08-02', '22:44');
    });

    it('parses spaced semicolon separator', () => {
      fromMessage('txn 02-08-26 ; 22:44:58 debited', '2026-08-02', '22:44');
    });

    it('parses 12h after comma', () => {
      fromMessage('txn 02-08-26, 10:44 PM debited', '2026-08-02', '22:44');
    });

    it('parses 12h after semicolon', () => {
      fromMessage('txn 02-08-26; 10:44 PM debited', '2026-08-02', '22:44');
    });

    it('leaves time blank when date has no parseable time (no received backfill)', () => {
      fromMessage('txn 02-08-26 debited', '2026-08-02', null);
    });
  });

  describe('fallback to receivedAt', () => {
    it('uses received local date and time when no date in SMS', () => {
      const receivedAt = localReceivedIso('2026-08-01', '14:30');
      const result = extractTransactionDate(
        'INR 100 debited. No date here.',
        receivedAt,
      );
      expect(result).toEqual({
        transactionDate: '2026-08-01',
        transactionTime: '14:30',
        dateSource: 'received',
      });
    });
  });

  describe('false positive avoidance', () => {
    it('does not treat INR comma amounts as dates', () => {
      const result = extractTransactionDate(
        'INR 1,299.00 debited from A/c **4821. No date.',
        RECEIVED,
      );
      expect(result.dateSource).toBe('received');
    });

    it('does not treat decimal amounts as dotted dates', () => {
      const result = extractTransactionDate(
        'Paid Rs. 999.50 for order. Debited.',
        RECEIVED,
      );
      expect(result.dateSource).toBe('received');
    });

    it('rejects invalid civil dates', () => {
      const result = extractTransactionDate(
        'txn on 31-02-2026 debited',
        RECEIVED,
      );
      expect(result.dateSource).toBe('received');
    });

    it('rejects month out of range in numeric dates', () => {
      const result = extractTransactionDate(
        'txn on 08-13-2026 debited',
        RECEIVED,
      );
      expect(result.dateSource).toBe('received');
    });
  });

  describe('match selection', () => {
    it('prefers leftmost date when multiple appear', () => {
      fromMessage('on 01-Aug-26 then again 15-Aug-26', '2026-08-01');
    });
  });

  describe('storage format YYYY-MM-DD', () => {
    it.each(SMS_DATE_FORMAT_CATALOG.map((row) => [row.format, row.example, row.expectTime ?? null] as const))(
      'catalog %s (%s) → %s',
      (_format, example, expectTime) => {
        const result = extractTransactionDate(`txn ${example} debited`, RECEIVED);
        expect(result.dateSource).toBe('message');
        expect(result.transactionDate).toBe(SMS_DATE_STORAGE_EXAMPLE);
        expect(ISO_DATE_PATTERN.test(result.transactionDate)).toBe(true);
        expect(result.transactionTime).toBe(expectTime);
      },
    );

    it('received fallback is also YYYY-MM-DD', () => {
      const result = extractTransactionDate('no date token', RECEIVED);
      expect(ISO_DATE_PATTERN.test(result.transactionDate)).toBe(true);
      expect(result.dateSource).toBe('received');
    });
  });

  describe('year-first formats', () => {
    it('parses ISO date only', () => {
      fromMessage('value date 2026-01-01', '2026-01-01');
    });

    it('parses slash year-first', () => {
      fromMessage('on 2026/01/01', '2026-01-01');
    });

    it('parses dot year-first', () => {
      fromMessage('on 2026.01.01', '2026-01-01');
    });

    it('parses slash named month', () => {
      fromMessage('paid 01/Jan/2026', '2026-01-01');
    });

    it('parses ISO datetime with timezone', () => {
      fromMessage('at 2026-01-01T14:30:45+05:30', '2026-01-01', '14:30');
    });

    it('does not parse separatorless numeric dates', () => {
      const result = extractTransactionDate('ref 01012026 debited', RECEIVED);
      expect(result.dateSource).toBe('received');
    });
  });
});
