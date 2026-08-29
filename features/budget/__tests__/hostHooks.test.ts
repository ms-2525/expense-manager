import * as fs from 'node:fs';
import * as path from 'node:path';

const root = path.join(__dirname, '../../..');

function read(rel: string): string {
  return fs.readFileSync(path.join(root, rel), 'utf8');
}

describe('budget host hooks', () => {
  it('deletes budget rows inside existing category / subcategory / scope writes', () => {
    expect(read('storage/local/categories.ts')).toContain(
      'deleteBudgetsForCategory',
    );
    expect(read('storage/local/subcategories.ts')).toContain(
      'deleteBudgetsForSubcategory',
    );
    expect(read('storage/local/masterScopeConversion.ts')).toContain(
      'deleteAllBudgetsForUser',
    );
  });

  it('does not import wouldExceedBudgets from storage CRUD', () => {
    expect(read('features/budget/storage/store.ts')).not.toContain(
      'wouldExceedBudgets',
    );
  });

  it('exports stored budget cards on Include masters Excel', () => {
    expect(read('importExport/excel/masterHeaders.ts')).toContain("'Budgets'");
    expect(read('importExport/excel/loadExportData.ts')).toContain(
      'listBudgets',
    );
  });

  it('wires Budget as a tab, not a stack sheet', () => {
    expect(read('app/(tabs)/_layout.tsx')).toContain('name="budget"');
    expect(read('ui/components/FloatingTabBar.tsx')).toContain('budget:');
    expect(read('app/(tabs)/budget.tsx')).toContain('BudgetScreen');
  });

  it('does not put a Budget pill on the Analysis header', () => {
    const analysis = read('app/(tabs)/analysis.tsx');
    expect(analysis).not.toContain('BudgetPill');
    expect(analysis).not.toContain('BUDGET_PATH');
  });

  it('does not export a leftover BUDGET_PATH constant', () => {
    expect(read('features/budget/index.ts')).not.toContain('BUDGET_PATH');
    expect(
      fs.existsSync(path.join(root, 'features/budget/routes.ts')),
    ).toBe(false);
  });

  it('Budget transaction sheet groups by day with a compact titled header; Analysis hosts stay flat', () => {
    const sheet = read('ui/analysis/AnalysisTransactionSheet.tsx');
    expect(sheet).toContain('groupByDay');
    expect(sheet).toContain('compactHeader');
    expect(sheet).toContain('titleIcon');
    expect(sheet).not.toContain('<SectionList');
    const budget = read('features/budget/ui/BudgetScreen.tsx');
    expect(budget).toContain('groupByDay');
    expect(budget).toContain('compactHeader');
    expect(budget).toContain('titleIcon={txnSheetTitleIcon}');
    expect(read('app/(tabs)/analysis.tsx')).not.toContain('groupByDay');
    expect(read('app/(tabs)/analysis.tsx')).not.toContain('compactHeader');
    expect(read('app/analysis/all-categories.tsx')).not.toContain('groupByDay');
    expect(read('ui/analysis/AnalysisStackScreen.tsx')).not.toContain(
      'groupByDay',
    );
  });
});
