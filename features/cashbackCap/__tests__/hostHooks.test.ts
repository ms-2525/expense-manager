import * as fs from 'node:fs';
import * as path from 'node:path';

const root = path.join(__dirname, '../../..');

function read(rel: string): string {
  return fs.readFileSync(path.join(root, rel), 'utf8');
}

describe('cashback cap host hooks', () => {
  it('creates tables from the feature module', () => {
    expect(read('storage/local/schema.ts')).toContain(
      'getCashbackCapCreateStatements',
    );
    expect(read('storage/local/db.ts')).toContain('migrateCashbackCapTables');
  });

  it('wipes cap tables with the rest of local data', () => {
    expect(read('storage/local/wipeLocalData.ts')).toContain(
      'cashback_cap_rules',
    );
  });

  it('includes cap tables in full backup', () => {
    expect(read('importExport/fullBackup/types.ts')).toContain(
      "'cashback_cap_rules'",
    );
  });

  it('credit card status uses the feature barrel', () => {
    const status = read('storage/local/creditCardStatus.ts');
    expect(status).toContain("from '@/features/cashbackCap'");
    expect(status).not.toContain('features/cashbackCap/storage/store');
    expect(read('features/cashbackCap/index.ts')).not.toContain(
      'buildCashbackCapReportContext',
    );
  });

  it('analysis cashback report uses the feature bridge', () => {
    const body = read('ui/analysis/AnalysisReportBody.tsx');
    expect(body).toContain('CashbackCapAnalysisReportBridge');
    expect(body).toContain('features/cashbackCap/ui/CashbackCapAnalysisReportBridge');
  });

  it('settings routes stay thin', () => {
    const route = read('app/settings/cashback-cap-rules.tsx');
    expect(route).toContain('features/cashbackCap/ui/CashbackCapRulesScreen');
    expect(route).not.toContain('openAppDatabase');

    const rates = read('app/settings/cashback-rates.tsx');
    expect(rates).toContain('cashback-cap-rules');
    expect(rates).toContain('shield-outline');

    const settings = read('app/(tabs)/settings.tsx');
    expect(settings).not.toContain('Cashback cap rules');
  });
});
