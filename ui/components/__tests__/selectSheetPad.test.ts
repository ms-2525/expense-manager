/**
 * Select / Tags / Filters import selectSheetStyles.sheet — no copied pad.
 */

import * as fs from 'node:fs';
import * as path from 'node:path';

const root = path.join(__dirname, '../../..');

function read(rel: string): string {
  return fs.readFileSync(path.join(root, rel), 'utf8');
}

describe('select sheet pad', () => {
  it('SelectField bodyStyle is the shared sheet pad', () => {
    const src = read('ui/components/SelectField.tsx');
    expect(src).toContain('bodyStyle={selectSheetStyles.sheet}');
    expect(src).not.toMatch(/bodyStyle=\{styles\.sheet\}/);
  });

  it('Tags MultiSelect bodyStyle is the shared sheet pad', () => {
    const src = read('ui/components/MultiSelectPillRow.tsx');
    expect(src).toContain('bodyStyle={selectSheetStyles.sheet}');
    expect(src).not.toMatch(/bodyStyle=\{styles\.sheet\}/);
  });

  it('Search Filters bodyStyle is the shared sheet pad', () => {
    const src = read('ui/components/TransactionFilterSheet.tsx');
    expect(src).toContain('bodyStyle={selectSheetStyles.sheet}');
    expect(src).not.toMatch(
      /\/\*\* Match selectSheetStyles \/ MasterEditorModal body padding/,
    );
  });

  it('Excel hub and import wizard use layout.screenHorizontalPadding', () => {
    expect(read('app/settings/excel.tsx')).toContain(
      'paddingHorizontal: layout.screenHorizontalPadding',
    );
    expect(read('ui/excel/excelImportWizardShared.tsx')).toContain(
      'paddingHorizontal: layout.screenHorizontalPadding',
    );
  });
});
