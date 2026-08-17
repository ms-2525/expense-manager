import { isoToLocalDate } from '@/domain/dates/calendarDate';
import {
  formatMessageDateFarLabel,
  isMessageDateFarFromReceived,
  measureMessageDateFromReceived,
} from '../messageDateMismatch';

function localReceivedIso(isoDate: string, timeHm: string): string {
  const day = isoToLocalDate(isoDate);
  const [hours, minutes] = timeHm.split(':').map(Number);
  day.setHours(hours, minutes, 0, 0);
  return day.toISOString();
}

describe('isMessageDateFarFromReceived', () => {
  it('returns false when date came from device arrival', () => {
    expect(
      isMessageDateFarFromReceived({
        dateSource: 'received',
        transactionDate: '2026-07-01',
        transactionTime: null,
        receivedAt: localReceivedIso('2026-08-01', '12:00'),
      }),
    ).toBe(false);
  });

  it('returns false for same calendar day without message time', () => {
    expect(
      isMessageDateFarFromReceived({
        dateSource: 'message',
        transactionDate: '2026-08-01',
        transactionTime: null,
        receivedAt: localReceivedIso('2026-08-01', '18:30'),
      }),
    ).toBe(false);
  });

  it('returns false when message date is one calendar day from arrival (date-only)', () => {
    expect(
      isMessageDateFarFromReceived({
        dateSource: 'message',
        transactionDate: '2026-07-31',
        transactionTime: null,
        receivedAt: localReceivedIso('2026-08-01', '09:00'),
      }),
    ).toBe(false);
  });

  it('returns true when message date is more than one calendar day from arrival', () => {
    expect(
      isMessageDateFarFromReceived({
        dateSource: 'message',
        transactionDate: '2026-07-29',
        transactionTime: null,
        receivedAt: localReceivedIso('2026-08-01', '09:00'),
      }),
    ).toBe(true);
  });

  it('returns false when message time is within 24 hours of arrival', () => {
    expect(
      isMessageDateFarFromReceived({
        dateSource: 'message',
        transactionDate: '2026-07-31',
        transactionTime: '14:00',
        receivedAt: localReceivedIso('2026-08-01', '10:00'),
      }),
    ).toBe(false);
  });

  it('returns true when message time is more than 24 hours from arrival', () => {
    expect(
      isMessageDateFarFromReceived({
        dateSource: 'message',
        transactionDate: '2026-07-31',
        transactionTime: '08:00',
        receivedAt: localReceivedIso('2026-08-01', '10:00'),
      }),
    ).toBe(true);
  });
});

describe('measureMessageDateFromReceived', () => {
  it('reports the civil-day gap when the parsed date is far', () => {
    expect(
      measureMessageDateFromReceived({
        dateSource: 'message',
        transactionDate: '2026-07-29',
        transactionTime: null,
        receivedAt: localReceivedIso('2026-08-01', '09:00'),
      }),
    ).toEqual({ far: true, calendarDays: 3 });
  });

  it('keeps a 1-day gap when the 24-hour rule flags adjacent days', () => {
    expect(
      measureMessageDateFromReceived({
        dateSource: 'message',
        transactionDate: '2026-07-31',
        transactionTime: '08:00',
        receivedAt: localReceivedIso('2026-08-01', '10:00'),
      }),
    ).toEqual({ far: true, calendarDays: 1 });
  });
});

describe('formatMessageDateFarLabel', () => {
  it('uses the shared day/days word', () => {
    expect(formatMessageDateFarLabel(1)).toBe('1 day far received vs parsed');
    expect(formatMessageDateFarLabel(3)).toBe('3 days far received vs parsed');
    expect(formatMessageDateFarLabel(4)).toBe('4 days far received vs parsed');
    expect(formatMessageDateFarLabel(5)).toBe('5 days far received vs parsed');
  });
});
