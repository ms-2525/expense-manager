import { excelImportOutcome } from '@/ui/excel/excelImportOutcome';

describe('excelImportOutcome', () => {
  it('washes success green and validation / commit fail red', () => {
    expect(excelImportOutcome('success')).toBe('success');
    expect(excelImportOutcome('failed')).toBe('failed');
    expect(excelImportOutcome('errors')).toBe('failed');
  });

  it('leaves pick / preview / busy steps untinted', () => {
    expect(excelImportOutcome('pick')).toBeNull();
    expect(excelImportOutcome('preview')).toBeNull();
    expect(excelImportOutcome('validating')).toBeNull();
    expect(excelImportOutcome('committing')).toBeNull();
  });
});
