/**
 * Ticket 01 lock, updated when the Bank check button landed:
 * the reconciled flag stays on the transaction. Bank check is its own table.
 */

import * as fs from 'node:fs';
import * as path from 'node:path';

import { BACKUP_TABLE_KEYS } from '@/importExport/fullBackup/types';
import { TABLE_COLUMNS } from '@/importExport/fullBackup/tableColumns';
import { PHASE_A_TABLES } from '@/storage/local/schema';

const root = path.join(__dirname, '../../..');

const PRODUCTION_DIRS = [
  'app',
  'ui',
  'domain',
  'storage',
  'importExport',
  'application',
  'features',
  'capture',
];

function productionSources(): { rel: string; text: string }[] {
  const out: { rel: string; text: string }[] = [];
  const walk = (dir: string) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      if (entry.name === 'node_modules' || entry.name === '__tests__') continue;
      const abs = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        walk(abs);
        continue;
      }
      if (!/\.(ts|tsx)$/.test(entry.name)) continue;
      out.push({
        rel: path.relative(root, abs).replace(/\\/g, '/'),
        text: fs.readFileSync(abs, 'utf8'),
      });
    }
  };
  for (const dir of PRODUCTION_DIRS) walk(path.join(root, dir));
  return out;
}

describe('reconciled flag stays on the transaction', () => {
  it('keeps is_reconciled on transactions and stores bank checks separately', () => {
    expect(TABLE_COLUMNS.transactions).toContain('is_reconciled');
    expect(TABLE_COLUMNS.transactions.join('\n')).not.toMatch(
      /bank_check|bank_day/i,
    );
    expect(PHASE_A_TABLES).toContain('bank_check_days');
    expect([...BACKUP_TABLE_KEYS]).toContain('bank_check_days');
  });

  it('puts Bank check after the months and does not write the tick from bank check', () => {
    const ledger = productionSources().find(
      (file) => file.rel === 'app/accounts/[id]/ledger.tsx',
    );
    expect(ledger).toBeTruthy();
    const text = ledger!.text;
    const recent = text.indexOf('Recent Transactions');
    const months = text.indexOf('renderItem');
    const bank = text.indexOf('Bank check');
    expect(recent).toBeGreaterThan(-1);
    expect(months).toBeGreaterThan(recent);
    expect(bank).toBeGreaterThan(months);

    const writers = productionSources().filter(
      (file) =>
        (file.rel.includes('bankCheck') ||
          file.rel.includes('BankCheck') ||
          file.rel.includes('bank_check')) &&
        /is_reconciled|isReconciled|setTransactionReconciled/.test(file.text),
    );
    expect(writers.map((file) => file.rel)).toEqual([]);
  });
});
