/**
 * Add / Edit host the chip row; Recurring templates do not.
 */
import * as fs from 'node:fs';
import * as path from 'node:path';

const root = path.join(__dirname, '../../..');

function read(rel: string): string {
  return fs.readFileSync(path.join(root, rel), 'utf8');
}

describe('cashback suggest host wiring', () => {
  it('Add/Edit meta section renders CashbackSuggestPills; Recurring does not', () => {
    expect(read('ui/components/TransactionFormMetaSection.tsx')).toContain(
      'CashbackSuggestPills',
    );
    expect(read('ui/components/TransactionForm.tsx')).toContain(
      'useCashbackPercentSuggest',
    );
    expect(read('ui/recurring/RecurringTemplateForm.tsx')).not.toContain(
      'CashbackSuggestPills',
    );
    expect(read('ui/recurring/RecurringTemplateForm.tsx')).not.toContain(
      'useCashbackPercentSuggest',
    );
  });
});
