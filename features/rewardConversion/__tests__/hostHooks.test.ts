/**
 * Discard checklist guard — every core import this feature adds is listed in
 * `features/rewardConversion/README.md`, so deleting the module is a checklist,
 * not archaeology. Strings only (no source edits).
 */

import * as fs from 'node:fs';
import * as path from 'node:path';

const root = path.join(__dirname, '../../..');

function read(rel: string): string {
  return fs.readFileSync(path.join(root, rel), 'utf8');
}

describe('reward conversion host hooks', () => {
  it('v36 adds the column to accounts + transactions CREATE', () => {
    const schema = read('storage/local/schema.ts');
    expect(schema).toContain('export const SCHEMA_VERSION = 36;');
    expect(schema).toContain(
      'v36: reward_point_value_paise on accounts + transactions',
    );
    expect(
      schema.match(
        /reward_point_value_paise INTEGER NOT NULL DEFAULT 100/g,
      ),
    ).toHaveLength(2);
  });

  it('v36 migrates additively and stamps after the step', () => {
    const db = read('storage/local/db.ts');
    expect(db).toContain('migrateRewardPointValueColumns');
    expect(db).toContain('advanceSchemaVersion(db, 36)');
  });

  it('accounts storage maps the column; the Account form/input schema stays clean', () => {
    const accounts = read('storage/local/accounts.ts');
    expect(accounts).toContain('rewardPointValuePaise');
    expect(accounts).toContain('reward_point_value_paise');
    const inputSchemaBlock = accounts.slice(
      accounts.indexOf('export const accountInputSchema'),
      accounts.indexOf('export type AccountInput'),
    );
    expect(inputSchemaBlock.length).toBeGreaterThan(0);
    expect(inputSchemaBlock).not.toContain('rewardPointValuePaise');
    expect(
      read('features/rewardConversion/storage/accountValue.ts'),
    ).toContain('updateAccountRewardPointValue');
  });

  it('backup carries the column on accounts + transactions, restore defaults 100', () => {
    const columns = read('importExport/fullBackup/tableColumns.ts');

    const accountsList = columns.slice(
      columns.indexOf('accounts: ['),
      columns.indexOf('master_scope_settings: ['),
    );
    expect(accountsList).toContain("'reward_point_value_paise'");

    const txnList = columns.slice(
      columns.indexOf('transactions: ['),
      columns.indexOf('transaction_tags: ['),
    );
    expect(txnList).toContain("'reward_point_value_paise'");

    expect(columns.match(/reward_point_value_paise: 100/g)).toHaveLength(2);
  });

  it('Excel Accounts exports Reward Point Value; transaction import headers stay clean', () => {
    expect(read('importExport/excel/masterHeaders.ts')).toContain(
      "'Reward Point Value'",
    );
    expect(read('importExport/excel/headers.ts')).not.toContain(
      'Reward Point Value',
    );
  });

  it('Cashback rates header shows the ring left of the shield', () => {
    const rates = read('app/settings/cashback-rates.tsx');
    expect(rates).toContain('RewardConversionHeaderRing');
    expect(rates).toContain('shield-outline');
    expect(rates.indexOf('RewardConversionHeaderRing')).toBeLessThan(
      rates.indexOf('shield-outline'),
    );
    expect(
      read('features/rewardConversion/ui/rewardConversionHeaderRing.tsx'),
    ).toContain('REWARD_CONVERSION_ENABLED');
  });

  it('settings stack registers the route; the route stays thin', () => {
    const layout = read('app/settings/_layout.tsx');
    expect(layout).toContain('name="reward-conversion"');
    expect(layout).toContain("title: 'Reward conversion'");

    const route = read('app/settings/reward-conversion.tsx');
    expect(route).toContain(
      'features/rewardConversion/ui/RewardConversionScreen',
    );
    expect(route).not.toContain('openAppDatabase');
  });

  it('feature barrel stays UI-free; README lists the discard hooks', () => {
    const index = read('features/rewardConversion/index.ts');
    expect(index).not.toMatch(/from '\.\/ui\//);

    const readme = read('features/rewardConversion/README.md');
    expect(readme).toContain('reward_point_value_paise');
    expect(readme).toContain('accountInputSchema');
    expect(readme).toContain('app/settings/reward-conversion.tsx');
    expect(readme.match(/\*\*\[02\]\*\*/g)).toHaveLength(3);
  });
});
