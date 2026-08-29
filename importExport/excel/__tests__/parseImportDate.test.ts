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

  it('accepts local-midnight Date objects without a UTC day shift', () => {
    expect(parseImportDateCell(new Date(2026, 6, 15))).toBe('2026-07-15');
  });

  it('rejects ambiguous slash dates', () => {
    expect(() => parseImportDateCell('07/15/2026')).toThrow(/Ambiguous|YYYY-MM-DD/);
  });

  it('rejects empty', () => {
    expect(() => parseImportDateCell('')).toThrow(/required/i);
  });
});
