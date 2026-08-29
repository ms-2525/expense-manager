import * as fs from 'node:fs';
import * as path from 'node:path';

const root = path.join(__dirname, '../../..');

function read(rel: string): string {
  return fs.readFileSync(path.join(root, rel), 'utf8');
}

describe('bill tracker host hooks', () => {
  it('blocks account names that match a tracker', () => {
    expect(read('storage/local/accounts.ts')).toContain(
      'assertLedgerNameAvailable',
    );
  });

  it('creates tables from the feature module', () => {
    expect(read('storage/local/schema.ts')).toContain(
      'getBillTrackerCreateStatements',
    );
    expect(read('storage/local/db.ts')).toContain('migrateBillTrackerTables');
  });

  it('wipes tracker tables with the rest of local data', () => {
    expect(read('storage/local/wipeLocalData.ts')).toContain('bill_trackers');
  });

  it('includes tracker tables and note files in full backup / attachments zip / Excel export', () => {
    expect(read('importExport/fullBackup/types.ts')).toContain(
      "'bill_trackers'",
    );
    expect(read('importExport/fullBackup/types.ts')).toContain(
      "'bill_tracker_note_attachments'",
    );
    expect(read('importExport/attachments/exportAndSharePresent.ts')).toContain(
      'listAllBillTrackerNoteAttachments',
    );
    expect(read('importExport/attachments/pickAndImport.ts')).toContain(
      'listAllBillTrackerNoteAttachments',
    );
    expect(read('importExport/excel/masterHeaders.ts')).toContain(
      "'Bill Trackers'",
    );
    const exportData = read('importExport/excel/loadExportData.ts');
    expect(exportData).toContain('listBillTrackers');
    expect(exportData).toContain("from '@/features/billTracker'");
    expect(exportData).not.toContain('features/billTracker/storage/store');
    expect(exportData).not.toContain('features/billTracker/storage/notes');
  });

  it('Cards hub cycles source on the title line, not a chip strip', () => {
    const hub = read('app/(tabs)/cards.tsx');
    expect(hub).toContain('BillTrackerSourceCycle');
    expect(hub).toContain('titleRight');
    expect(hub).not.toContain('BillTrackerSourceChips');
    expect(hub).toContain('cardsHubPaintGate');
    expect(hub).not.toContain('loading || trackersHub.loading');
  });

  it('cycle log lives in the feature; the route stays thin', () => {
    const route = read('app/cards/trackers/[trackerId]/cycle/[closeIso].tsx');
    expect(route).toContain("from '@/features/billTracker'");
    expect(route).not.toContain('openAppDatabase');
    expect(route).not.toContain('CenteredOverlay');
  });

  it('tracker detail notes go through the feature hook; the route stays thin', () => {
    const route = read('app/cards/trackers/[trackerId]/index.tsx');
    expect(route).toContain('useBillTrackerNotesEntry');
    expect(route).not.toContain('openAppDatabase');
    expect(route).not.toContain('billTrackerNoteHasContent');
  });

  it('card reminder sync uses the feature barrel, not a deep storage path', () => {
    const sync = read('application/cards/syncCardPaymentReminderSchedule.ts');
    expect(sync).toContain("from '@/features/billTracker'");
    expect(sync).not.toContain('features/billTracker/storage/store');
  });
});
