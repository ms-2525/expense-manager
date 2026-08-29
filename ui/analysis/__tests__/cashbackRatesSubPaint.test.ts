import * as fs from 'node:fs';
import * as path from 'node:path';

const root = path.join(__dirname, '../../..');

describe('AnalysisCashbackRatesReport nested sub rows', () => {
  it('spans the label column instead of shrinking the pressable to the name', () => {
    const src = fs.readFileSync(
      path.join(root, 'ui/analysis/AnalysisCashbackRatesReport.tsx'),
      'utf8',
    );
    expect(src).toContain('fullLabelHit');
    expect(src).toContain("alignSelf: 'stretch'");
    expect(src).toMatch(
      /onPress=\{\(\) => pressCategoryRow\(cat, sub\)\}[\s\S]*styles\.fullLabelHit[\s\S]*styles\.subLabelRow/,
    );
  });
});
