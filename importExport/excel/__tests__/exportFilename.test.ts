import { buildExportFileName, buildTemplateFileName } from '../exportFilename';

describe('buildExportFileName', () => {
  it('uses fixed all_transactions_export_YYYY-MM-DD_HH-MM.xlsx scheme (24h)', () => {
    // Local wall-clock: 2026-08-01 14:05
    const at = new Date(2026, 7, 1, 14, 5, 30);
    expect(buildExportFileName(at)).toBe(
      'all_transactions_export_2026-08-01_14-05.xlsx',
    );
  });

  it('pads single-digit month/day/hour/minute and stays 24-hour', () => {
    const at = new Date(2026, 0, 5, 9, 7, 0);
    expect(buildExportFileName(at)).toBe(
      'all_transactions_export_2026-01-05_09-07.xlsx',
    );
  });

  it('does not use 12-hour am/pm in the stamp', () => {
    const afternoon = new Date(2026, 5, 15, 15, 30, 0);
    const name = buildExportFileName(afternoon);
    expect(name).toBe('all_transactions_export_2026-06-15_15-30.xlsx');
    expect(name.toLowerCase()).not.toMatch(/am|pm/);
  });
});

describe('buildTemplateFileName', () => {
  it('returns a stable template name', () => {
    expect(buildTemplateFileName()).toBe('ExpenseManager_import_template.xlsx');
  });
});
