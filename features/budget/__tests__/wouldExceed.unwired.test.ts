import * as fs from 'node:fs';
import * as path from 'node:path';

const SAVE_GLOBS = [
  'app/transactions',
  'application/sms',
  'ui/recurring',
  'ui/components',
  'storage/local',
  'importExport/excel',
];

describe('wouldExceedBudgets stays unwired', () => {
  it('is not imported from Add / Edit / SMS / recurring / Excel', () => {
    const root = path.join(__dirname, '../../..');
    const hits: string[] = [];

    function walk(dir: string) {
      if (!fs.existsSync(dir)) return;
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) {
          walk(full);
          continue;
        }
        if (!/\.(ts|tsx)$/.test(entry.name)) continue;
        if (full.includes(`${path.sep}__tests__${path.sep}`)) continue;
        const text = fs.readFileSync(full, 'utf8');
        if (text.includes('wouldExceedBudgets')) hits.push(full);
      }
    }

    for (const rel of SAVE_GLOBS) walk(path.join(root, rel));
    expect(hits).toEqual([]);
  });
});
