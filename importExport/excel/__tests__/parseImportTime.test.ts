import { parseImportTimeCell } from '../parseImportTime';

describe('parseImportTimeCell', () => {
  it('returns null for blank cells', () => {
    expect(parseImportTimeCell(null)).toBeNull();
    expect(parseImportTimeCell('')).toBeNull();
    expect(parseImportTimeCell('   ')).toBeNull();
  });

  it('parses 24h text HH:mm', () => {
    expect(parseImportTimeCell('09:30')).toBe('09:30');
    expect(parseImportTimeCell('9:30')).toBe('09:30');
  });

  it('parses 12h text', () => {
    expect(parseImportTimeCell('2:30 PM')).toBe('14:30');
  });

  it('parses Date clock via UTC parts (ExcelJS-style)', () => {
    expect(parseImportTimeCell(new Date(Date.UTC(1899, 11, 30, 9, 30, 0)))).toBe(
      '09:30',
    );
  });

  it('parses Excel day-fraction serial (09:30 = 9.5/24)', () => {
    expect(parseImportTimeCell(9.5 / 24)).toBe('09:30');
  });

  it('parses datetime serial using fractional day only', () => {
    // 2026-07-15 09:30 ≈ 46218 + 9.5/24
    expect(parseImportTimeCell(46218 + 9.5 / 24)).toBe('09:30');
  });

  it('rejects invalid text', () => {
    expect(() => parseImportTimeCell('not-a-time')).toThrow(/time|HH:mm|AM\/PM/i);
  });
});
