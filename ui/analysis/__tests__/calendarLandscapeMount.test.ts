import * as fs from 'node:fs';
import * as path from 'node:path';

const root = path.join(__dirname, '../../..');

describe('AnalysisCalendarLandscape overlay mount', () => {
  it('uses useOverlayMount and does not unmount solely on !visible', () => {
    const src = fs.readFileSync(
      path.join(root, 'ui/analysis/AnalysisCalendarLandscape.tsx'),
      'utf8',
    );
    expect(src).toContain('useOverlayMount');
    expect(src).toContain('if (!mounted)');
    expect(src).toContain('showContent');
    expect(src).not.toMatch(/if\s*\(\s*!visible\s*\)\s*return\s+null/);
  });
});
