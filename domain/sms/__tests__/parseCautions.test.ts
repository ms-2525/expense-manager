import { isoToLocalDate } from '@/domain/dates/calendarDate';
import {
  collectSmsParseCautions,
  smsParseCautionSummary,
} from '../parseCautions';

function localReceivedIso(isoDate: string, timeHm: string): string {
  const day = isoToLocalDate(isoDate);
  const [hours, minutes] = timeHm.split(':').map(Number);
  day.setHours(hours, minutes, 0, 0);
  return day.toISOString();
}

const base = {
  possibleDuplicate: false,
  dateSource: 'message' as const,
  transactionDate: '2026-08-03',
  transactionTime: '13:00:00' as string | null,
  receivedAt: localReceivedIso('2026-08-03', '13:00'),
};

describe('collectSmsParseCautions', () => {
  it('includes duplicate, date source, and far-from-received flags', () => {
    const cautions = collectSmsParseCautions({
      ...base,
      possibleDuplicate: true,
      transactionDate: '2026-08-01',
      receivedAt: localReceivedIso('2026-08-05', '10:00'),
    });
    expect(cautions.map((c) => c.kind)).toEqual([
      'possibleDuplicate',
      'dateSourceMessage',
      'dateFarFromReceived',
    ]);
    expect(
      cautions.find((c) => c.kind === 'dateFarFromReceived')?.label,
    ).toBe('4 days far received vs parsed');
  });

  it('marks arrived date source when SMS had no embedded date', () => {
    const cautions = collectSmsParseCautions({
      ...base,
      dateSource: 'received',
    });
    expect(cautions.map((c) => c.kind)).toEqual(['dateSourceReceived']);
  });
});

describe('smsParseCautionSummary', () => {
  it('surfaces duplicate and date mismatch for notifications', () => {
    const cautions = collectSmsParseCautions({
      ...base,
      possibleDuplicate: true,
      transactionDate: '2026-08-01',
      receivedAt: localReceivedIso('2026-08-05', '10:00'),
    });
    expect(smsParseCautionSummary(cautions)).toBe(
      'Possible duplicate · 4 days far received vs parsed',
    );
  });

  it('can include date source when requested', () => {
    const cautions = collectSmsParseCautions({
      ...base,
      possibleDuplicate: true,
    });
    expect(smsParseCautionSummary(cautions, { includeDateSource: true })).toBe(
      'Possible duplicate · In message',
    );
  });
});
