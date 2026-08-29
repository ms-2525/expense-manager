import * as fs from 'node:fs';
import * as path from 'node:path';

const root = path.join(__dirname, '../../..');

function read(rel: string): string {
  return fs.readFileSync(path.join(root, rel), 'utf8');
}

describe('ticket 12 leftover P3 source honesty', () => {
  it('M3-02: transaction detail loads tag names by scoped ids', () => {
    const src = read('ui/hooks/useTransactionDetail.ts');
    expect(src).toContain('loadTagNameMap');
    expect(src).not.toContain('listTags');
  });

  it('M4-03: Global Transactions day Net uses a full-day storage reader', () => {
    const src = read('app/(tabs)/transactions.tsx');
    expect(src).toContain('listGlobalDayTotalsForIsoDates');
    expect(src).not.toMatch(/totalsByIsoDate\(lines\)/);
  });

  it('M4-03: remount seeds day Net from cached full-day totals, not page-row sums', () => {
    const src = read('app/(tabs)/transactions.tsx');
    expect(src).toMatch(/dayTotals:\s*nextDayTotals/);
    expect(src).toContain('paintOnMount?.dayTotals');
    expect(src).toMatch(/paintOnMount\?\.dayTotals\s*\?\?/);
  });

  it('M8-06: template Detail and Edit load archived pots', () => {
    expect(read('app/settings/recurring-detail.tsx')).toContain(
      'includeArchivedAccounts',
    );
    expect(read('app/settings/recurring-edit.tsx')).toContain(
      'includeArchivedAccounts',
    );
    expect(read('app/settings/recurring-new.tsx')).not.toContain(
      'includeArchivedAccounts: true',
    );
  });

  it('M8-07: unused pause helper is deleted, not wired as a second Pause', () => {
    expect(read('storage/local/recurringTemplates.ts')).not.toContain(
      'setRecurringTemplateActive',
    );
    expect(read('storage/local/index.ts')).not.toContain(
      'setRecurringTemplateActive',
    );
  });

  it('M9-06: unused catch-up window helpers are gone; full rescan stays', () => {
    const sync = read('domain/sms/syncWindow.ts');
    expect(sync).not.toContain('CATCH_UP_OVERLAP_MINUTES');
    expect(sync).not.toContain('catchUpWindowStart');
    expect(sync).not.toContain('isInCatchUpWindow');
    expect(sync).toContain('selectFullRescanMessages');
    expect(sync).toContain('FULL_RESCAN_DAYS');

    const barrel = read('domain/sms/index.ts');
    expect(barrel).not.toContain('isInCatchUpWindow');
    expect(barrel).toContain('selectFullRescanMessages');
  });
});
