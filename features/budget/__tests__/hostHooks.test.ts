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
});
