import * as fs from 'node:fs';
import * as path from 'node:path';

const root = path.join(__dirname, '../../..');

function read(rel: string): string {
  return fs.readFileSync(path.join(root, rel), 'utf8');
}

describe('attachments zip sources', () => {
  it('export and restore include bill tracker note files', () => {
    expect(read('importExport/attachments/exportAndSharePresent.ts')).toContain(
      'listAllBillTrackerNoteAttachments',
    );
    expect(read('importExport/attachments/pickAndImport.ts')).toContain(
      'listAllBillTrackerNoteAttachments',
    );
    expect(read('app/settings/attachments-backup.tsx')).toContain(
      'listAllBillTrackerNoteAttachments',
    );
  });
});
