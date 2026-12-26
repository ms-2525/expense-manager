/**
 * SMS date + optional time extraction (PRD §6.3).
 *
 * Storage contract: every `transactionDate` is validated `YYYY-MM-DD` via
 * `assertIsoDate` before leaving this module (SQLite / transactions table).
 *
 * HOW TO ADD A NEW PATTERN
 * 1. Add a `DateStrategy` to `DATE_STRATEGIES` below (higher in the list = higher priority).
 * 2. Give it a focused `RegExp` and a `parse` fn that returns ISO date + optional time.
 * 3. Validate civil dates via `partsToIso` / `tryNamedDate` — return null on invalid.
 * 4. Add cases to `domain/sms/__tests__/extractDate.test.ts`.
 *
 * Matching: every strategy scans the body; leftmost valid match wins; ties use strategy order.
 * Day-first numeric dates use Indian DD-MM-YYYY bias (day before month).
 */

import { format, isValid, parse, parseISO } from 'date-fns';

import {
  assertIsoDate,
  pad2,
  partsToIso,
  type CalendarParts,
} from '@/domain/dates/calendarDate';
import { parseTimeToHm } from '@/domain/dates/transactionTime';

const PARSE_REF = new Date(2000, 0, 1, 12, 0, 0, 0);

const AMPM = '[AaPp]\\.?\\s*\\.?\\s*[Mm]\\.?';

/** Optional trailing clock time after the date token (space, comma, or semicolon). */
const TIME_CAPTURE =
  '(?:(?:\\s+|\\s*[,;]\\s*)(' +
  // 12-hour: H:MM[:SS], HHMM, HHMMSS, optional spacing before AM/PM
  '(?:\\d{1,2}:\\d{2}(?::\\d{2})?|\\d{6}|\\d{3,4})\\s*' +
  AMPM +
  // 24-hour: H:MM[:SS], HHMM, HHMMSS
  '|\\d{1,2}:\\d{2}(?::\\d{2})?' +
  '|\\d{6}|\\d{3,4}' +
  '))?';

type ParsedToken = {
  transactionDate: string;
  transactionTime: string | null;
};

type DateStrategy = {
  regex: RegExp;
  parse: (match: RegExpExecArray) => ParsedToken | null;
};

function normalizeMonthToken(month: string): string {
  const trimmed = month.trim();
  return (
    trimmed.charAt(0).toUpperCase() + trimmed.slice(1, 3).toLowerCase()
  );
}

function tryNamedDate(
  day: number,
  monthToken: string,
  yearRaw: number,
): string | null {
  const month = normalizeMonthToken(monthToken);
  const yearPattern = yearRaw < 100 ? 'yy' : 'yyyy';
  const pattern = `d-MMM-${yearPattern}`;
  const token = `${day}-${month}-${yearRaw}`;
  const parsed = parse(token, pattern, PARSE_REF);
  if (!isValid(parsed)) return null;
  try {
    return partsToIso({
      year: parsed.getFullYear(),
      month: parsed.getMonth() + 1,
      day: parsed.getDate(),
    });
  } catch {
    return null;
  }
}

function tryNumericDate(
  day: number,
  month: number,
  yearRaw: number,
): string | null {
  const yearPattern = yearRaw < 100 ? 'yy' : 'yyyy';
  const pattern = `dd-MM-${yearPattern}`;
  const token = `${String(day).padStart(2, '0')}-${String(month).padStart(2, '0')}-${yearRaw}`;
  const parsed = parse(token, pattern, PARSE_REF);
  if (!isValid(parsed)) return null;
  try {
    const parts: CalendarParts = {
      year: parsed.getFullYear(),
      month: parsed.getMonth() + 1,
      day: parsed.getDate(),
    };
    return partsToIso(parts);
  } catch {
    return null;
  }
}

function tryYearFirstDate(year: number, month: number, day: number): string | null {
  if (year < 1000 || year > 2100) return null;
  const token = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
  const parsed = parse(token, 'yyyy-MM-dd', PARSE_REF);
  if (!isValid(parsed)) return null;
  try {
    return partsToIso({
      year: parsed.getFullYear(),
      month: parsed.getMonth() + 1,
      day: parsed.getDate(),
    });
  } catch {
    return null;
  }
}

function parseOptionalTime(raw: string | undefined): string | null {
  if (!raw) return null;
  try {
    return parseTimeToHm(raw.trim());
  } catch {
    return null;
  }
}

function withTime(
  transactionDate: string,
  timeRaw: string | undefined,
): ParsedToken {
  return {
    transactionDate: assertIsoDate(transactionDate),
    transactionTime: parseOptionalTime(timeRaw),
  };
}

const DATE_STRATEGIES: readonly DateStrategy[] = [
  {
    // 2026-01-01T14:30, 2026-01-01T14:30:45+05:30
    regex:
      /\b(\d{4})-(\d{2})-(\d{2})T(\d{1,2}):(\d{2})(?::\d{2})?(?:[Zz]|[+-]\d{2}:?\d{2})?\b/gi,
    parse: (m) => {
      const iso = tryYearFirstDate(Number(m[1]), Number(m[2]), Number(m[3]));
      if (!iso) return null;
      const time = parseOptionalTime(`${m[4]}:${m[5]}`);
      return { transactionDate: assertIsoDate(iso), transactionTime: time };
    },
  },
  {
    // 2026-01-01, 2026/01/01, 2026.01.01 (+ optional space time) — YYYY 4-digit only
    regex: new RegExp(
      `\\b(\\d{4})[-/.](\\d{1,2})[-/.](\\d{1,2})${TIME_CAPTURE}\\b`,
      'gi',
    ),
    parse: (m) => {
      const iso = tryYearFirstDate(
        Number(m[1]),
        Number(m[2]),
        Number(m[3]),
      );
      return iso ? withTime(iso, m[4]) : null;
    },
  },
  {
    // 31-Jul-26, 08 JUL 2026, 08.Jul.2026, 01/Jan/2026
    regex: new RegExp(
      `\\b(\\d{1,2})[-\\s./]([A-Za-z]{3})[-\\s./](\\d{2,4})${TIME_CAPTURE}\\b`,
      'gi',
    ),
    parse: (m) => {
      const iso = tryNamedDate(
        Number(m[1]),
        m[2],
        Number(m[3]),
      );
      return iso ? withTime(iso, m[4]) : null;
    },
  },
  {
    // 08Jul26, 08JUL2026
    regex: new RegExp(
      `\\b(\\d{1,2})([A-Za-z]{3})(\\d{2,4})${TIME_CAPTURE}\\b`,
      'gi',
    ),
    parse: (m) => {
      const iso = tryNamedDate(
        Number(m[1]),
        m[2],
        Number(m[3]),
      );
      return iso ? withTime(iso, m[4]) : null;
    },
  },
  {
    // 08-07-26, 08-07-2026, 08.07.2026 (DD-MM-YYYY Indian bias)
    regex: new RegExp(
      `\\b(\\d{1,2})[-.](\\d{1,2})[-.](\\d{2,4})${TIME_CAPTURE}\\b`,
      'gi',
    ),
    parse: (m) => {
      const iso = tryNumericDate(
        Number(m[1]),
        Number(m[2]),
        Number(m[3]),
      );
      return iso ? withTime(iso, m[4]) : null;
    },
  },
  {
    // 08/07/2026, 08/07/26 (DD/MM/YYYY Indian bias)
    regex: new RegExp(
      `\\b(\\d{1,2})/(\\d{1,2})/(\\d{2,4})${TIME_CAPTURE}\\b`,
      'gi',
    ),
    parse: (m) => {
      const iso = tryNumericDate(
        Number(m[1]),
        Number(m[2]),
        Number(m[3]),
      );
      return iso ? withTime(iso, m[4]) : null;
    },
  },
];

type RankedMatch = ParsedToken & {
  index: number;
  priority: number;
};

function findBestDateMatch(body: string): ParsedToken | null {
  const hits: RankedMatch[] = [];

  DATE_STRATEGIES.forEach((strategy, priority) => {
    strategy.regex.lastIndex = 0;
    let match: RegExpExecArray | null;
    while ((match = strategy.regex.exec(body)) !== null) {
      const parsed = strategy.parse(match);
      if (parsed) {
        hits.push({ ...parsed, index: match.index, priority });
      }
    }
  });

  if (hits.length === 0) return null;

  hits.sort((a, b) => a.index - b.index || a.priority - b.priority);
  return {
    transactionDate: hits[0].transactionDate,
    transactionTime: hits[0].transactionTime,
  };
}

export type ExtractedDate = {
  transactionDate: string;
  transactionTime: string | null;
  dateSource: 'message' | 'received';
};

/** Date (and optional time) from SMS text, else device receivedAt (PRD §6.3). */
export function extractTransactionDate(
  body: string,
  receivedAt: string,
): ExtractedDate {
  const fromMessage = findBestDateMatch(body);
  if (fromMessage) {
    return {
      transactionDate: assertIsoDate(fromMessage.transactionDate),
      transactionTime: fromMessage.transactionTime,
      dateSource: 'message',
    };
  }

  const received = parseISO(receivedAt);
  return {
    transactionDate: assertIsoDate(format(received, 'yyyy-MM-dd')),
    transactionTime: `${pad2(received.getHours())}:${pad2(received.getMinutes())}`,
    dateSource: 'received',
  };
}
