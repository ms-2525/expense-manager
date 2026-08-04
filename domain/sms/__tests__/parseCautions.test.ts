import {
  collectSmsParseCautions,
  smsParseCautionSummary,
} from '../parseCautions';

const base = {
  possibleDuplicate: false,
  dateSource: 'message' as const,
  transactionDate: '2026-08-03',
  transactionTime: '13:00:00' as string | null,
  receivedAt: '2026-08-03T13:00:00.000Z',
};

describe('collectSmsParseCautions', () => {
  it('includes duplicate, date source, and far-from-received flags', () => {
    const cautions = collectSmsParseCautions({
      ...base,
      possibleDuplicate: true,
      transactionDate: '2026-08-01',
      receivedAt: '2026-08-05T10:00:00.000Z',
    });
    expect(cautions.map((c) => c.kind)).toEqual([
      'possibleDuplicate',
      'dateSourceMessage',
      'dateFarFromReceived',
    ]);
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
      receivedAt: '2026-08-05T10:00:00.000Z',
    });
    expect(smsParseCautionSummary(cautions)).toBe(
      'Possible duplicate · Date far from received',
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
