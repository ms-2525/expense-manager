import * as fs from 'node:fs';
import * as path from 'node:path';

const root = path.join(__dirname, '../../..');

function read(rel: string): string {
  return fs.readFileSync(path.join(root, rel), 'utf8');
}

describe('analysis matrix row alignment', () => {
  it('locks sticky-split data cells to the row height, not a nested copy of it', () => {
    const src = read('ui/analysis/AnalysisMatrix.tsx');
    expect(src).toContain('ANALYSIS_MATRIX_ROW_H');
    expect(src).toContain('ANALYSIS_MATRIX_FOOTER_H');
    expect(src).toContain('height: ROW_H');
    expect(src).toContain('height: FOOTER_H');
    expect(src).toMatch(/amountRow:[\s\S]*height: ROW_H/);
    expect(src).toMatch(/labelRow:[\s\S]*height: ROW_H/);
    expect(src).not.toMatch(/amountCell:[\s\S]*height: ROW_H/);
    expect(src).not.toMatch(/periodHeader:[\s\S]*height: HEADER_H/);
    expect(src).not.toMatch(/footerAmountCell:[\s\S]*height: FOOTER_H/);
  });

  it('uses the shared cashback row box as height on both sticky columns', () => {
    const src = read('ui/analysis/AnalysisCashbackRatesReport.tsx');
    expect(src).toContain('cashbackRatesRowHeight');
    expect(src).toContain('{ height: h }');
    expect(src).toContain('{ height: cashbackRatesRowHeight(');
    expect(src).not.toContain('minHeight: h');
    expect(src).not.toContain('minHeight: cashbackRatesRowHeight(');
    expect(src).not.toMatch(/colHeader:[\s\S]*height: HEADER_H/);
  });

  it('lays calendar Type KPI, Budget pace, and Cap buckets out as rows, not independent columns', () => {
    const calendar = read('ui/analysis/AnalysisCalendarTypeKpiMatrix.tsx');
    const pace = read('features/budget/ui/BudgetPaceSheet.tsx');
    const cap = read(
      'features/cashbackCap/ui/CashbackCapBucketsSection.tsx',
    );
    for (const src of [calendar, pace, cap]) {
      expect(src).toContain('analysisMatrixRowAlign');
      expect(src).toMatch(/rows\.map\(\(row/);
    }
    expect(calendar).not.toMatch(
      /labelCol[\s\S]*matrix\.rows\.map[\s\S]*typeCol[\s\S]*matrix\.rows\.map/,
    );
  });
});
