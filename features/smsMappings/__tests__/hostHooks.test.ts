import * as fs from 'node:fs';
import * as path from 'node:path';

const root = path.join(__dirname, '../../..');

function read(rel: string): string {
  return fs.readFileSync(path.join(root, rel), 'utf8');
}

describe('sms mappings host hooks', () => {
  it('creates tables from the feature module', () => {
    expect(read('storage/local/schema.ts')).toContain(
      'getSmsMappingCreateStatements',
    );
    expect(read('storage/local/db.ts')).toContain('migrateSmsMappingTables');
  });

  it('wipes mappings with the rest of local data', () => {
    expect(read('storage/local/wipeLocalData.ts')).toContain(
      "'sms_mappings'",
    );
  });

  it('includes mappings in full backup', () => {
    expect(read('importExport/fullBackup/types.ts')).toContain(
      "'sms_mappings'",
    );
  });

  it('SMS New seeds from live mappings and writes no silent learner', () => {
    const screen = read('app/transactions/new.tsx');
    expect(screen).toContain('useSmsMappingSeed');
    expect(screen).toContain('useSmsMappingTransactionSeed');
    expect(screen).toContain("features/smsMappings/ui/useSmsMappingSeed");
    expect(screen).not.toContain('tryRecordSmsAutofillFromSave');
    expect(screen).not.toContain('useSmsAutofillSeed');
  });

  it('SMS edit writes no silent learner', () => {
    expect(read('app/transactions/[id]/edit.tsx')).not.toContain(
      'tryRecordSmsAutofillFromSave',
    );
  });

  it('is deliberately off until the owner asks', () => {
    expect(read('features/smsMappings/config.ts')).toMatch(
      /SMS_MAPPINGS_ENABLED = false/,
    );
    expect(read('app/(tabs)/settings.tsx')).toContain('SMS_MAPPINGS_ENABLED');
    expect(read('features/smsMappings/ui/useSmsMappingSeed.ts')).toContain(
      'SMS_MAPPINGS_ENABLED',
    );
  });

  it('settings tile is Android Intelligence and the route stays thin', () => {
    const settings = read('app/(tabs)/settings.tsx');
    expect(settings).toContain("title=\"SMS mappings\"");
    expect(settings).toContain('/settings/sms-mappings');
    expect(settings).toContain('{SMS_MAPPINGS_ENABLED ? (');

    const route = read('app/settings/sms-mappings.tsx');
    expect(route).toContain('features/smsMappings/ui/SmsMappingsScreen');
    expect(route).not.toContain('openAppDatabase');

    const layout = read('app/settings/_layout.tsx');
    expect(layout).toContain('name="sms-mappings"');
  });

  it('live list sparkle opens the suggestions route', () => {
    const screen = read('features/smsMappings/ui/SmsMappingsScreen.tsx');
    expect(screen).toContain("icon=\"sparkles-outline\"");
    expect(screen).toContain('SMS_MAPPINGS_SUGGESTIONS_PATH');

    const suggestionsRoute = read('app/settings/sms-mappings-suggestions.tsx');
    expect(suggestionsRoute).toContain(
      'features/smsMappings/ui/SmsSuggestionsScreen',
    );
    expect(suggestionsRoute).not.toContain('openAppDatabase');

    const layout = read('app/settings/_layout.tsx');
    expect(layout).toContain('name="sms-mappings-suggestions"');
    expect(layout).toContain("title: 'SMS suggestions'");
  });

  it('suggestions host runs the one engine over saved SMS rows', () => {
    const screen = read('features/smsMappings/ui/SmsSuggestionsScreen.tsx');
    expect(screen).toContain('analyseSmsMappings');
    expect(screen).toContain('listSmsMappingAnalysisRows');
    expect(screen).toContain('buildSmsSuggestionsModel');
    expect(screen).not.toContain('parseMatchExpression');
  });

  it('suggestions stay empty until Analyse and clear when the min count changes', () => {
    const screen = read('features/smsMappings/ui/SmsSuggestionsScreen.tsx');
    expect(screen).toContain('useState<SmsMappingAnalysis | null>(null)');
    expect(screen).toContain('Nothing analysed yet');
    expect(screen).toMatch(
      /function handleMinCountChange\([^)]*\) \{\s*setMinCount\(next\);\s*setAnalysis\(null\);/,
    );
    expect(screen).toContain('onPress={() => void runAnalyse()}');
    const focusBlock = screen.slice(
      screen.indexOf('useFocusEffect'),
      screen.indexOf('const model'),
    );
    expect(focusBlock).toContain('void load()');
    expect(focusBlock).not.toContain('runAnalyse');
  });

  it('a failed Analyse keeps the last summary', () => {
    const screen = read('features/smsMappings/ui/SmsSuggestionsScreen.tsx');
    expect(screen).toContain("Could not analyse");
    expect(screen).not.toMatch(
      /catch \(e\) \{\s*setAnalysis\(null\);\s*setAnalysedMin\(null\);/,
    );
  });
});
