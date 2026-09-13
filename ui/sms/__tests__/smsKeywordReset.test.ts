import { diffSmsKeywordsForReset } from '../smsKeywordDefaultsMatch';
import {
  smsKeywordRemoveCopyForSingle,
  smsKeywordResetCopyForClear,
  smsKeywordResetCopyForRestore,
} from '../smsKeywordResetCopy';

describe('diffSmsKeywordsForReset', () => {
  it('splits removed vs added back case-insensitively', () => {
    const diff = diffSmsKeywordsForReset(
      ['Custom1', 'debited'],
      ['debited', 'credited'],
    );
    expect(diff.toRemove).toEqual(['Custom1']);
    expect(diff.toAdd).toEqual(['credited']);
  });

  it('trims before comparing but preserves originals', () => {
    const diff = diffSmsKeywordsForReset(['  UPI '], ['upi', 'NEFT']);
    expect(diff.toRemove).toEqual([]);
    expect(diff.toAdd).toEqual(['NEFT']);
  });

  it('returns empty diff when lists match ignoring order/case', () => {
    const diff = diffSmsKeywordsForReset(['B', 'a'], ['a', 'B']);
    expect(diff).toEqual({ toRemove: [], toAdd: [] });
  });
});

describe('smsKeywordResetCopy', () => {
  it('restore copy names counts for removed + added back', () => {
    const copy = smsKeywordResetCopyForRestore('Expense keywords', 2, 3);
    expect(copy.title).toBe('Reset Expense keywords to defaults?');
    expect(copy.message).toContain('2 keywords will be removed');
    expect(copy.message).toContain('3 keywords will be added back');
    expect(copy.confirmLabel).toBe('Reset to defaults');
    expect(copy.confirmDestructive).toBe(true);
  });

  it('restore copy handles singular', () => {
    const copy = smsKeywordResetCopyForRestore('Currency markers', 1, 1);
    expect(copy.message).toContain('1 keyword will be removed');
    expect(copy.message).toContain('1 keyword will be added back');
  });

  it('clear copy warns nothing is added back', () => {
    const copy = smsKeywordResetCopyForClear('HDFC', 2);
    expect(copy.title).toBe('Reset keywords for HDFC?');
    expect(copy.message).toContain('2 keywords will be removed');
    expect(copy.message).toContain('No defaults will be added back');
    expect(copy.confirmLabel).toBe('Clear keywords');
    expect(copy.confirmDestructive).toBe(true);
  });

  it('single-remove copy names the pill and scope', () => {
    const copy = smsKeywordRemoveCopyForSingle('custom1', 'Expense keywords');
    expect(copy.title).toContain('custom1');
    expect(copy.message).toContain('Expense keywords');
    expect(copy.confirmLabel).toBe('Remove');
    expect(copy.confirmDestructive).toBe(true);
  });
});
