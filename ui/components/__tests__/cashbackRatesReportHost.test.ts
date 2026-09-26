/**
 * Report button + popup host: Add/Edit only; gear still manages rates;
 * CenteredOverlay, not a nested Modal or Analysis navigation.
 */
import * as fs from 'node:fs';
import * as path from 'node:path';

const root = path.join(__dirname, '../../..');

function read(rel: string): string {
  return fs.readFileSync(path.join(root, rel), 'utf8');
}

describe('cashback rates report host wiring', () => {
  it('Add/Edit title uses a leading report action left of the gear', () => {
    const meta = read('ui/components/TransactionFormMetaSection.tsx');
    expect(meta).toContain('onLeadingPress');
    expect(meta).toContain('Open cashback rates report');
    expect(meta).toContain('Manage cashback rates');
    expect(meta).toContain('CashbackRatesReportOverlay');
    expect(meta).toContain('CASHBACK_APPLY_ICON');
    expect(meta).not.toContain('router.push');
    expect(meta).not.toContain('navigateToTab');
  });

  it('popup is CenteredOverlay with the existing Cashback rates report', () => {
    const overlay = read('ui/components/CashbackRatesReportOverlay.tsx');
    expect(overlay).toContain('CenteredOverlay');
    expect(overlay).toContain('SelectSheetTitle');
    expect(overlay).toContain('AnalysisCashbackRatesReport');
    expect(overlay).toContain('CASHBACK_RATES_DIM_CHIPS');
    expect(overlay).toContain('cashbackRatesPopupWindow');
    expect(overlay).toContain('windowRangeLabel="All"');
    expect(overlay).not.toMatch(/import \{[^}]*\bModal\b/);
    expect(overlay).not.toContain('router.push');
  });

  it('Recurring does not get the report button or overlay', () => {
    const recurring = read('ui/recurring/RecurringTemplateForm.tsx');
    expect(recurring).not.toContain('CashbackRatesReportOverlay');
    expect(recurring).not.toContain('onLeadingPress');
    expect(recurring).not.toContain('Open cashback rates report');
  });

  it('transfer hides Cashback % so the leading control is not shown', () => {
    const meta = read('ui/components/TransactionFormMetaSection.tsx');
    expect(meta).toMatch(/!isTransfer \? \(/);
  });
});
