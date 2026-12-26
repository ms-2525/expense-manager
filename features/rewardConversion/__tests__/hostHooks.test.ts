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

/** Source files under a core folder (posix-relative), excluding tests. */
function listSourceFiles(dir: string): string[] {
  const out: string[] = [];
  for (const entry of fs.readdirSync(path.join(root, dir), {
    withFileTypes: true,
  })) {
    if (entry.name === 'node_modules' || entry.name === '__tests__') continue;
    const rel = path.posix.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...listSourceFiles(rel));
    else if (/\.(ts|tsx)$/.test(entry.name)) out.push(rel);
  }
  return out;
}

describe('reward conversion host hooks', () => {
  it('v36 adds the column to accounts + transactions CREATE', () => {
    const schema = read('storage/local/schema.ts');
    expect(schema).toContain('export const SCHEMA_VERSION = 38;');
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

  it('Excel exports Reward Point Value without adding it to transaction import headers', () => {
    const headers = read('importExport/excel/headers.ts');
    expect(read('importExport/excel/masterHeaders.ts')).toContain(
      "'Reward Point Value'",
    );
    expect(headers.slice(headers.indexOf('EXPORT_HEADERS = ['))).toContain(
      "'Reward Point Value'",
    );
    const importBlock = headers.slice(
      headers.indexOf('IMPORT_HEADERS = ['),
      headers.indexOf('export type ImportHeader'),
    );
    expect(importBlock).not.toContain("'Reward Point Value'");
    expect(importBlock).not.toContain("'Recurring Template'");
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
    expect(index).toContain('resolveRewardPointValuePaise');
    expect(index).toContain('stampedRewardPointValuePaise');

    const readme = read('features/rewardConversion/README.md');
    expect(readme).toContain('reward_point_value_paise');
    expect(readme).toContain('accountInputSchema');
    expect(readme).toContain('app/settings/reward-conversion.tsx');
    expect(readme.match(/\*\*\[02\]\*\*/g)).toHaveLength(3);
    expect(readme.match(/\*\*\[03\]\*\*/g)?.length ?? 0).toBeGreaterThanOrEqual(
      8,
    );
  });

  it('core money + analysis stay feature-import-free (number in, default 100)', () => {
    const money = read('domain/money/cashback.ts');
    expect(money).toContain('NEUTRAL_REWARD_POINT_VALUE_PAISE = 100');
    expect(money).toContain('convertedCashbackAmountMinor');
    expect(money).not.toContain('features/rewardConversion');

    const aggregation = read('domain/analysis/aggregation.ts');
    expect(aggregation).not.toContain('features/rewardConversion');
    expect(aggregation).toContain('line.rewardPointValuePaise,');
    expect(aggregation).not.toContain('line.rewardPointValuePaise ?? 100');

    expect(read('domain/analysis/cashbackRatesReport.ts')).not.toContain(
      'features/rewardConversion',
    );
  });

  it('report hosts read the flag, pass builder options, and stack pair labels', () => {
    const useAnalysis = read('ui/analysis/useAnalysis.ts');
    expect(useAnalysis).toContain("from '@/features/rewardConversion'");
    expect(useAnalysis).toContain(
      'rewardConversionSort: REWARD_CONVERSION_ENABLED',
    );

    const cashback = read('ui/analysis/AnalysisCashbackReport.tsx');
    expect(cashback).toContain('REWARD_CONVERSION_ENABLED');
    expect(cashback).toContain('cashbackByRateSubtitle(');
    expect(cashback).toContain('sameCashbackRatePair(');
    expect(cashback).toContain('cashbackReportRatePairKey(');

    const rates = read('ui/analysis/AnalysisCashbackRatesReport.tsx');
    expect(rates).toContain('cashbackRatesCellSublabel(');
    expect(rates).toContain(
      'rewardPointValuePaise: rate.rewardPointValuePaise',
    );

    const stack = read('ui/analysis/AnalysisStackScreen.tsx');
    expect(stack).toContain('rollupCashbackByNominalRate(');
    expect(stack).toContain('cashbackWellLabel(');

    expect(read('ui/analysis/cashbackRatesCell.ts')).toContain(
      'rewardPointValuePaise',
    );
    expect(read('ui/analysis/analysisTransactionSheetQuery.ts')).toContain(
      'rewardPointValuePaise',
    );
    expect(read('ui/analysis/useAnalysisTransactionSheet.ts')).toContain(
      'cashbackWellLabel(',
    );
    expect(read('ui/analysis/CashbackRateFilterSheet.tsx')).toContain(
      'CashbackNominalRateRow',
    );

    const readme = read('features/rewardConversion/README.md');
    expect(readme).toContain('**[05]**');
  });

  it('write hosts stamp through the feature helper (create / bulk / Excel)', () => {
    for (const file of [
      'storage/local/transactionCrud.ts',
      'storage/local/transactionCashbackApply.ts',
      'importExport/excel/commitImport.ts',
    ]) {
      const src = read(file);
      expect(src).toContain('stampedRewardPointValuePaise');
      expect(src).toContain('primaryAccountIdForRewardStamp');
    }
    expect(read('storage/local/transactionCrud.ts')).toContain(
      'reward_point_value_paise = ?',
    );
    expect(read('storage/local/transactionCashbackApply.ts')).toContain(
      'reward_point_value_paise = ?',
    );
  });

  it('transaction input schema stays snapshot-free; TX_SELECT carries it', () => {
    const types = read('storage/local/transactionTypes.ts');
    const schemaBlock = types.slice(
      types.indexOf('export const transactionInputSchema'),
      types.indexOf('export type TransactionInput'),
    );
    expect(schemaBlock.length).toBeGreaterThan(0);
    expect(schemaBlock).not.toContain('rewardPointValuePaise');
    expect(types).toContain('reward_point_value_paise');
    expect(types).toContain('row.reward_point_value_paise ?? 100');
  });

  it('read hosts resolve the snapshot instead of using a stored-value default', () => {
    const analysis = read('storage/local/analysis.ts');
    expect(analysis).toContain('resolveRewardPointValuePaise(');
    expect(analysis).toContain('row.reward_point_value_paise');
    expect(analysis).not.toContain('reward_point_value_paise ?? 100');

    const status = read('storage/local/creditCardStatus.ts');
    expect(status).toContain('reward_point_value_paise');
    expect(status.match(/resolveRewardPointValuePaise\(/g)).toHaveLength(3);
    expect(status).not.toContain('reward_point_value_paise ?? 100');
    expect(status).not.toContain('rewardPointValuePaise ?? 100');
  });

  it('every cashback-₹ host passes the resolved point value', () => {
    expect(read('importExport/excel/exportWorkbook.ts')).toContain(
      'resolveRewardPointValuePaise(tx.rewardPointValuePaise)',
    );

    const buildStatus = read('domain/creditCardStatus/buildCreditCardStatus.ts');
    expect(buildStatus).toContain('tx.rewardPointValuePaise,');
    expect(buildStatus).not.toContain('tx.rewardPointValuePaise ?? 100');

    const capLines = read('features/cashbackCap/host/lines.ts');
    expect(capLines.match(/resolveRewardPointValuePaise\(/g)).toHaveLength(2);
    expect(capLines).not.toContain('rewardPointValuePaise ?? 100');

    expect(read('ui/cards/accountLedgerLineToAnalysisLine.ts')).toContain(
      'resolveRewardPointValuePaise(',
    );
    expect(read('storage/local/analysis.ts')).toContain(
      'resolveRewardPointValuePaise(',
    );
  });

  it('SelectField closedValueLabel stays generic; sheet rows use option.label', () => {
    const field = read('ui/components/SelectField.tsx');
    expect(field).toContain('closedValueLabel');
    expect(field).toContain('closedValueLabel != null');
    expect(field).toContain('label={opt.label}');
    expect(field).not.toContain('features/rewardConversion');
  });

  it('pill / well hosts use the feature formatters', () => {
    const row = read('ui/components/transactionLedgerRow.ts');
    expect(row).toContain("from '@/features/rewardConversion'");
    expect(row).toContain('cashbackPillLabel(');

    const derived = read('ui/components/transactionFormDerived.ts');
    expect(derived).toContain('cashbackWellLabel');
    expect(derived).toContain('resolveRewardPointValuePaise');
    expect(derived).toContain('formRewardPointValuePaise');

    expect(read('ui/components/useTransactionFormOptions.ts')).toContain(
      'cashbackClosedValueLabel',
    );
    expect(read('ui/components/TransactionFormMetaSection.tsx')).toContain(
      'closedValueLabel={cashbackClosedValueLabel',
    );
    expect(read('ui/components/TransactionDetailView.tsx')).toContain(
      'cashbackWellLabel(',
    );
    expect(read('ui/recurring/RecurringTemplateForm.tsx')).toContain(
      'liveCashbackWellLabel(',
    );
    expect(read('ui/recurring/RecurringTemplateForm.tsx')).toContain(
      'liveAccountRewardPointValuePaise(',
    );

    const catchUp = read('ui/recurring/enrichCatchUpCandidates.ts');
    expect(catchUp).toContain('primaryAccountIdForRewardStamp');
    expect(catchUp).toContain('resolveRewardPointValuePaise(');
    expect(read('ui/components/TransactionLedgerCard.tsx')).toContain(
      'resolveRewardPointValuePaise(line.rewardPointValuePaise)',
    );

    const readme = read('features/rewardConversion/README.md');
    expect(readme.match(/\*\*\[04\]\*\*/g)?.length ?? 0).toBeGreaterThanOrEqual(
      2,
    );
  });

  it('README numbers every spec host hook 1–21 with its file(s)', () => {
    const readme = read('features/rewardConversion/README.md');
    const integration = readme.slice(
      readme.indexOf('## Integration points'),
      readme.indexOf('## Tables / columns'),
    );
    const lines = integration.split(/\r?\n/).map((line) => line.trim());

    const hooks: ReadonlyArray<{ n: number; paths: readonly string[] }> = [
      { n: 1, paths: ['storage/local/schema.ts'] },
      { n: 2, paths: ['storage/local/db.ts'] },
      { n: 3, paths: ['storage/local/accounts.ts'] },
      { n: 4, paths: ['storage/local/transactionTypes.ts'] },
      { n: 5, paths: ['storage/local/transactionCrud.ts'] },
      {
        n: 6,
        paths: [
          'storage/local/transactionCashbackApply.ts',
          'storage/local/cashbackSuggestSpends.ts',
        ],
      },
      { n: 7, paths: ['importExport/excel/commitImport.ts'] },
      { n: 8, paths: ['storage/local/analysis.ts'] },
      { n: 9, paths: ['storage/local/creditCardStatus.ts'] },
      {
        n: 10,
        paths: [
          'ui/cards/accountLedgerLineToAnalysisLine.ts',
          'ui/analysis/analysisLineToLedgerCard.ts',
        ],
      },
      {
        n: 11,
        paths: [
          'domain/creditCardStatus/buildCreditCardStatus.ts',
          'features/cashbackCap/host/lines.ts',
        ],
      },
      { n: 12, paths: ['domain/money/cashback.ts'] },
      {
        n: 13,
        paths: [
          'ui/analysis/useAnalysis.ts',
          'AnalysisCashbackReport.tsx',
          'AnalysisStackScreen.tsx',
          'AnalysisCashbackRatesReport.tsx',
          'cashbackRatesCell.ts',
          'analysisTransactionSheetQuery.ts',
        ],
      },
      { n: 14, paths: ['importExport/fullBackup/tableColumns.ts'] },
      {
        n: 15,
        paths: [
          'importExport/excel/masterHeaders.ts',
          'exportMasters.ts',
        ],
      },
      { n: 16, paths: ['importExport/excel/exportWorkbook.ts'] },
      { n: 17, paths: ['app/settings/cashback-rates.tsx'] },
      {
        n: 18,
        paths: [
          'app/settings/reward-conversion.tsx',
          'app/settings/_layout.tsx',
        ],
      },
      { n: 19, paths: ['ui/components/SelectField.tsx'] },
      {
        n: 20,
        paths: [
          'ui/components/transactionLedgerRow.ts',
          'transactionFormDerived.ts',
          'useTransactionFormOptions.ts',
          'TransactionFormMetaSection.tsx',
          'TransactionDetailView.tsx',
          'ui/recurring/RecurringTemplateForm.tsx',
        ],
      },
      { n: 21, paths: ['docs/IMPLEMENTATION.md', 'AI_LEDGER.md'] },
    ];

    for (const { n, paths } of hooks) {
      const listLine = lines.find((line) => line.startsWith(`${n}. `));
      expect(listLine).toBeDefined();
      for (const hostPath of paths) {
        expect(listLine).toContain(hostPath);
      }
    }
  });

  it('ledger/global mappings and the Excel Accounts master carry the pair', () => {
    expect(read('ui/analysis/analysisLineToLedgerCard.ts')).toContain(
      'line.rewardPointValuePaise',
    );
    expect(read('ui/components/GlobalTransactionLedgerCard.tsx')).toContain(
      'rewardPointValuePaise',
    );
    expect(read('importExport/excel/exportMasters.ts')).toContain(
      'rewardPointValuePaise',
    );
    expect(read('importExport/excel/loadExportData.ts')).toContain(
      'rewardPointValuePaise',
    );
  });

  it('Discard recipe is filled: numbered hooks, columns may stay, 2-arg identity, no down migration', () => {
    const readme = read('features/rewardConversion/README.md');
    expect(readme).toContain('## Discard recipe');
    expect(readme).toContain('Delete `features/rewardConversion/`');
    expect(readme).toContain('Columns may stay');
    expect(readme).toContain('No down migration');
    expect(readme).toContain('cashbackAmountMinor');

    // Flag-off report paths are the 2-arg identity — it must stay exactly 2-arg.
    const money = read('domain/money/cashback.ts');
    expect(money).toMatch(
      /export function cashbackAmountMinor\(\s*amountMinor: number,\s*percentBp: number,\s*\): number/,
    );
  });

  it('README lists every core file that imports the feature (detach honesty)', () => {
    const readme = read('features/rewardConversion/README.md');
    const importers = [
      'app',
      'ui',
      'storage',
      'domain',
      'importExport',
      'application',
      'capture',
      'features',
    ].flatMap(listSourceFiles).filter((rel) => {
      if (rel.startsWith('features/rewardConversion/')) return false;
      return /from ['"]@\/features\/rewardConversion/.test(read(rel));
    });

    expect(importers.length).toBeGreaterThan(0);
    for (const rel of importers) {
      expect(readme).toContain(rel);
    }
  });

  it('README marks all tickets [01]–[08] live; no [08] future claim', () => {
    const readme = read('features/rewardConversion/README.md');
    expect(readme).toContain('**[08]**');
    expect(readme).not.toContain('future ticket');
  });

  it('IMPLEMENTATION and ledger freeze schema 36 + the feature map', () => {
    const impl = read('docs/IMPLEMENTATION.md');
    const ledger = read('AI_LEDGER.md');
    expect(impl).toContain('SCHEMA_VERSION = 38');
    expect(impl).toContain('### 1.1 Reward point conversion');
    expect(impl).not.toContain('5% @ ₹');
    expect(ledger).toContain('features/rewardConversion');
    expect(ledger).toContain('SCHEMA_VERSION = 38');
  });
});
