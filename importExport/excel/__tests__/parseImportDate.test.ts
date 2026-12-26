import { parseImportDateCell } from '../parseImportDate';

describe('parseImportDateCell', () => {
  it('accepts YYYY-MM-DD text', () => {
    expect(parseImportDateCell('2026-07-15')).toBe('2026-07-15');
  });

  it('accepts Date objects via UTC civil day', () => {
    expect(parseImportDateCell(new Date(Date.UTC(2026, 6, 15)))).toBe(
      '2026-07-15',
    );
  });

  it('uses the UTC day for Excel date+time cells without shifting in IST', () => {
    expect(parseImportDateCell(new Date(Date.UTC(2026, 6, 15, 20, 0)))).toBe(
      '2026-07-15',
    );
    expect(parseImportDateCell(new Date(Date.UTC(2026, 6, 15, 1, 0)))).toBe(
      '2026-07-15',
    );
  });

  it('maps 1900 serial edge days correctly', () => {
    expect(parseImportDateCell(1)).toBe('1900-01-01');
    expect(parseImportDateCell(59)).toBe('1900-02-28');
    expect(parseImportDateCell(61)).toBe('1900-03-01');
  });

  it('rejects ambiguous slash dates', () => {
    expect(() => parseImportDateCell('07/15/2026')).toThrow(/Ambiguous|YYYY-MM-DD/);
  });

  it('rejects empty', () => {
    expect(() => parseImportDateCell('')).toThrow(/required/i);
  });
});
