import { ANALYSIS_FLOWS } from '@/domain/analysis';

import {
  analysisFlowChipLabel,
  analysisFlowLabel,
  analysisFlowNoun,
  analysisZeroAmountCopy,
} from '../analysisFlowLabels';

describe('analysisFlowChipLabel', () => {
  it('uses title-case chip words including All', () => {
    expect(analysisFlowChipLabel('all')).toBe('All');
    expect(analysisFlowChipLabel('expense')).toBe('Expense');
    expect(analysisFlowChipLabel('investment')).toBe('Investment');
    expect(analysisFlowChipLabel('income')).toBe('Income');
    expect(analysisFlowChipLabel('transfer')).toBe('Transfer');
    expect(ANALYSIS_FLOWS.map(analysisFlowChipLabel)).toEqual([
      'All',
      'Expense',
      'Investment',
      'Income',
      'Transfer',
    ]);
  });
});

describe('analysisFlowLabel', () => {
  it('labels all presentation flows without falling through investment → expense', () => {
    expect(analysisFlowLabel('expense')).toBe('expense');
    expect(analysisFlowLabel('income')).toBe('income');
    expect(analysisFlowLabel('transfer')).toBe('transfer');
    expect(analysisFlowLabel('investment')).toBe('investment');
    expect(analysisFlowLabel('all')).toBe('all types');
  });
});

describe('analysisFlowNoun', () => {
  it('uses investments for empty / top copy (not expenses)', () => {
    expect(analysisFlowNoun('expense')).toBe('expenses');
    expect(analysisFlowNoun('income')).toBe('income');
    expect(analysisFlowNoun('transfer')).toBe('transfers');
    expect(analysisFlowNoun('investment')).toBe('investments');
    expect(analysisFlowNoun('all')).toBe('transactions');
  });
});

describe('analysisZeroAmountCopy', () => {
  it('uses the profile symbol, not a hardcoded rupee', () => {
    expect(analysisZeroAmountCopy('₹')).toBe('₹0');
    expect(analysisZeroAmountCopy('$')).toBe('$0');
  });
});
