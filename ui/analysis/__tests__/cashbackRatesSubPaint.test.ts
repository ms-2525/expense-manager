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
    expect(src).toMatch(
      /onPress=\{\(\) => pressPayeeRow\(row, mode\)\}[\s\S]*styles\.fullLabelHit[\s\S]*styles\.subLabelRow/,
    );
  });

  it('does not keep a second Categories/Payees strip under the title', () => {
    const src = fs.readFileSync(
      path.join(root, 'ui/analysis/AnalysisCashbackRatesReport.tsx'),
      'utf8',
    );
    expect(src).not.toContain('FilterChipStrip');
  });

  it('wires Categories/Payees onto the Analysis chrome row', () => {
    const stack = fs.readFileSync(
      path.join(root, 'ui/analysis/AnalysisStackScreen.tsx'),
      'utf8',
    );
    const chrome = fs.readFileSync(
      path.join(root, 'ui/analysis/AnalysisChrome.tsx'),
      'utf8',
    );
    expect(stack).toContain('CASHBACK_RATES_DIM_CHIPS');
    expect(stack).toContain('afterChips');
    expect(stack).toContain('showAccount={!lockScope}');
    expect(chrome).toContain('afterChips');
  });
});
