import { differenceInCalendarDays, parseISO } from 'date-fns';

import { isoToLocalDate } from '@/domain/dates/calendarDate';

const MS_PER_DAY = 24 * 60 * 60 * 1000;

type MessageDateMismatchInput = {
  dateSource: 'message' | 'received';
  transactionDate: string;
  transactionTime: string | null;
  receivedAt: string;
};

/**
 * True when the parsed SMS date disagrees with device arrival by more than one day.
 * With message time: uses a 24-hour threshold; date-only: calendar days (> 1 apart).
 */
export function isMessageDateFarFromReceived({
  dateSource,
  transactionDate,
  transactionTime,
  receivedAt,
}: MessageDateMismatchInput): boolean {
  if (dateSource !== 'message') return false;

  const received = parseISO(receivedAt);

  if (transactionTime) {
    const day = isoToLocalDate(transactionDate);
    const [hours, minutes] = transactionTime.split(':').map(Number);
    const messageAt = new Date(
      day.getFullYear(),
      day.getMonth(),
      day.getDate(),
      hours,
      minutes,
      0,
      0,
    );
    return Math.abs(received.getTime() - messageAt.getTime()) > MS_PER_DAY;
  }

  const messageDay = isoToLocalDate(transactionDate);
  return Math.abs(differenceInCalendarDays(received, messageDay)) > 1;
}
