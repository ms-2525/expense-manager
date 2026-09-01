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

  it('SelectField and Tags Search… use SearchQueryField', () => {
    const select = read('ui/components/SelectField.tsx');
    const tags = read('ui/components/MultiSelectPillRow.tsx');
    expect(select).toContain('SearchQueryField');
    expect(select).not.toContain('placeholder="Search…"');
    expect(tags).toContain('SearchQueryField');
    expect(tags).not.toContain('placeholder="Search…"');
  });

  it('Search Filters bodyStyle is the shared sheet pad', () => {
    const src = read('ui/components/TransactionFilterSheet.tsx');
    expect(src).toContain('bodyStyle={selectSheetStyles.sheet}');
    expect(src).not.toMatch(
      /\/\*\* Match selectSheetStyles \/ MasterEditorModal body padding/,
    );
  });

  it('MasterEditorModal uses Budget overlay chrome (sheet pad + FormFooter)', () => {
    const src = read('ui/components/MasterEditorModal.tsx');
    expect(src).toContain('selectSheetStyles.sheet');
    expect(src).toContain('selectSheetStyles.sheetTitle');
    expect(src).toContain('<FormFooter');
    expect(src).toContain('safeArea={false}');
    expect(src).not.toMatch(/variant="warning"/);
    expect(src).not.toContain('createExclusiveActionLock');
  });

  it('Excel hub and import wizard use layout.screenHorizontalPadding', () => {
    expect(read('app/settings/excel.tsx')).toContain(
      'paddingHorizontal: layout.screenHorizontalPadding',
    );
    expect(read('ui/excel/excelImportWizardShared.tsx')).toContain(
      'paddingHorizontal: layout.screenHorizontalPadding',
    );
  });

  it('SMS Helper dialogs reuse WarningDialog body chrome', () => {
    const perms = read('ui/sms/useSmsHelperPermissionsChrome.tsx');
    const feature = read('ui/sms/useSmsHelperFeatureChrome.tsx');
    expect(perms).toContain('WarningDialogBody');
    expect(perms).toContain('warningDialogStyles.body');
    expect(feature).toContain('WarningDialogBody');
    expect(feature).toContain('warningDialogStyles.body');
  });

  it('Expo not-found uses Screen + EmptyState, not a Link fork', () => {
    const src = read('app/+not-found.tsx');
    expect(src).toContain('EmptyState');
    expect(src).toContain('Screen');
    expect(src).toContain('actionLabel="Go home"');
    expect(src).not.toMatch(/from 'expo-router'[\s\S]*\bLink\b/);
  });
});
