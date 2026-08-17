import { differenceInCalendarDays, parseISO } from 'date-fns';

import {
  isoToLocalDate,
  relativeDayUnitWord,
} from '@/domain/dates/calendarDate';

const MS_PER_DAY = 24 * 60 * 60 * 1000;

type MessageDateMismatchInput = {
  dateSource: 'message' | 'received';
  transactionDate: string;
  transactionTime: string | null;
  receivedAt: string;
};

export type MessageDateFromReceived = {
  /** Same rule as {@link isMessageDateFarFromReceived}. */
  far: boolean;
  /** Absolute civil-day gap (parsed date vs device arrival day). */
  calendarDays: number;
};

/**
 * How far the parsed SMS date sits from device arrival.
 * With message time: `far` uses a 24-hour threshold; date-only: calendar days (> 1).
 * `calendarDays` is always the civil-day gap so the inbox can say
 * "3 days far received vs parsed".
 */
export function measureMessageDateFromReceived({
  dateSource,
  transactionDate,
  transactionTime,
  receivedAt,
}: MessageDateMismatchInput): MessageDateFromReceived {
  if (dateSource !== 'message') {
    return { far: false, calendarDays: 0 };
  }

  const received = parseISO(receivedAt);
  const messageDay = isoToLocalDate(transactionDate);
  const calendarDays = Math.abs(
    differenceInCalendarDays(received, messageDay),
  );

  if (transactionTime) {
    const [hours, minutes] = transactionTime.split(':').map(Number);
    const messageAt = new Date(
      messageDay.getFullYear(),
      messageDay.getMonth(),
      messageDay.getDate(),
      hours,
      minutes,
      0,
      0,
    );
    return {
      far: Math.abs(received.getTime() - messageAt.getTime()) > MS_PER_DAY,
      calendarDays,
    };
  }

  return {
    far: calendarDays > 1,
    calendarDays,
  };
}

/**
 * True when the parsed SMS date disagrees with device arrival by more than one day.
 * With message time: uses a 24-hour threshold; date-only: calendar days (> 1 apart).
 */
export function isMessageDateFarFromReceived(
  input: MessageDateMismatchInput,
): boolean {
  return measureMessageDateFromReceived(input).far;
}

/** Inbox / notification pill — `1 day far received vs parsed`. */
export function formatMessageDateFarLabel(calendarDays: number): string {
  const days = Math.max(1, Math.round(Math.abs(calendarDays)));
  return `${days} ${relativeDayUnitWord(days)} far received vs parsed`;
}
