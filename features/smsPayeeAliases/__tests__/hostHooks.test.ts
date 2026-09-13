import * as fs from 'node:fs';
import * as path from 'node:path';

const root = path.join(__dirname, '../../..');

function read(rel: string): string {
  return fs.readFileSync(path.join(root, rel), 'utf8');
}

describe('sms payee aliases host hooks', () => {
  it('creates tables from the feature module', () => {
    expect(read('storage/local/schema.ts')).toContain(
      'getPayeeAliasCreateStatements',
    );
    expect(read('storage/local/db.ts')).toContain('migratePayeeAliasTables');
  });

  it('wipes aliases with the rest of local data', () => {
    expect(read('storage/local/wipeLocalData.ts')).toContain(
      "'payee_aliases'",
    );
  });

  it('includes aliases in full backup after payees', () => {
    expect(read('importExport/fullBackup/types.ts')).toContain(
      "'payee_aliases'",
    );
    expect(read('importExport/fullBackup/tableColumns.ts')).toContain(
      'payee_aliases',
    );
  });

  it('checks name uniqueness against aliases on payee write', () => {
    expect(read('storage/local/payees.ts')).toContain(
      'assertPayeeNameAvailable',
    );
  });

  it('Payees manage config is enhanced from the feature', () => {
    expect(read('ui/masters/simpleMasterConfigs.ts')).toContain(
      'enhancePayeesManageConfig',
    );
  });

  it('SMS New enables payee match and the form consumes it', () => {
    expect(read('app/transactions/new.tsx')).toContain(
      'smsPayeeMatchEnabled={isSmsAdd}',
    );
    expect(read('ui/components/TransactionForm.tsx')).toContain(
      'useSmsPayeeMatch',
    );
    expect(read('ui/components/TransactionForm.tsx')).toContain(
      "features/smsPayeeAliases/ui/useSmsPayeeMatch",
    );
  });

  it('SMS Edit never enables payee match (SMS Add only)', () => {
    expect(read('app/transactions/[id]/edit.tsx')).not.toContain(
      'smsPayeeMatchEnabled',
    );
  });

  it('invalid dialog title is a generic config slot', () => {
    const screen = read('ui/masters/SimpleMasterManageScreen.tsx');
    expect(screen).toContain('extraInvalidTitle');
    expect(screen).toContain("'Could not add'");
    expect(
      read('features/smsPayeeAliases/ui/enhancePayeesManageConfig.tsx'),
    ).toContain("extraInvalidTitle: 'Could not add alias'");
  });

  it('scope conversion carries aliases; deletes clean them up', () => {
    const conversion = read('storage/local/masterScopeConversion.ts');
    expect(conversion).toContain('copyPayeeAliases');
    expect(conversion).toContain('movePayeeAliases');
    expect(read('storage/local/payees.ts')).toContain('deletePayeeAliases');
    expect(read('storage/local/accounts.ts')).toContain(
      'deletePayeeAliasesForAccount',
    );
  });

  it('README lists the discard integration points', () => {
    const readme = read('features/smsPayeeAliases/README.md');
    expect(readme).toContain('masterScopeConversion');
    expect(readme).toContain('extraInvalidTitle');
    expect(readme).toContain('deletePayeeAliases');
  });

  it('Excel export has an Aliases column; import still uses Name + Icon', () => {
    expect(read('importExport/excel/masterHeaders.ts')).toContain(
      'PAYEES_EXPORT_HEADERS',
    );
    expect(read('importExport/excel/exportMasters.ts')).toContain(
      'PAYEES_EXPORT_HEADERS',
    );
    expect(read('importExport/excel/validateMastersImport.ts')).toContain(
      'NAMED_ICON_MASTER_HEADERS',
    );
    expect(read('importExport/excel/validateMastersImport.ts')).not.toContain(
      'PAYEES_EXPORT_HEADERS',
    );
  });
});
