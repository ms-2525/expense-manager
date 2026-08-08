import { analysisFlowLabel, analysisFlowNoun } from '../analysisFlowLabels';

describe('analysisFlowLabel', () => {
  it('labels all presentation flows without falling through investment → expense', () => {
    expect(analysisFlowLabel('expense')).toBe('expense');
    expect(analysisFlowLabel('income')).toBe('income');
    expect(analysisFlowLabel('transfer')).toBe('transfer');
    expect(analysisFlowLabel('investment')).toBe('investment');
  });
});

describe('analysisFlowNoun', () => {
  it('uses investments for empty / top copy (not expenses)', () => {
    expect(analysisFlowNoun('expense')).toBe('expenses');
    expect(analysisFlowNoun('income')).toBe('income');
    expect(analysisFlowNoun('transfer')).toBe('transfers');
    expect(analysisFlowNoun('investment')).toBe('investments');
  });
});
