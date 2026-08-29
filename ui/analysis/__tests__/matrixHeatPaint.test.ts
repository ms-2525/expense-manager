import * as fs from 'node:fs';
import * as path from 'node:path';

const root = path.join(__dirname, '../../..');

describe('AnalysisMatrix heatmap paint', () => {
  it('does not hardcode income/expense/transfer/investment RGB', () => {
    const src = fs.readFileSync(
      path.join(root, 'ui/analysis/AnalysisMatrix.tsx'),
      'utf8',
    );
    expect(src).not.toContain('rgba(61, 222, 122');
    expect(src).not.toContain('rgba(255, 122, 138');
    expect(src).not.toContain('rgba(127, 139, 164');
    expect(src).not.toContain('rgba(246, 128, 2');
    expect(src).toContain('moneyFlow');
  });
});
