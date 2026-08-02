import { isoToLocalDate } from '@/domain/dates/calendarDate';
import { isMessageDateFarFromReceived } from '../messageDateMismatch';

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
