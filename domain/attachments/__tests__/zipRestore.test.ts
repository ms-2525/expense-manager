import { planZipRestore } from '../zipRestore';

describe('planZipRestore', () => {
  it('rejects entire import when zero UUIDs match', () => {
    expect(
      planZipRestore(['a', 'b'], new Set(['x', 'y'])),
    ).toEqual({
      outcome: 'reject_all',
      reason: 'no_matches',
    });
  });

  it('plans partial match: restore matched, skip missing records', () => {
    expect(
      planZipRestore(['a', 'b', 'c'], new Set(['a', 'c', 'z'])),
    ).toEqual({
      outcome: 'apply',
      matchedIds: ['a', 'c'],
      skippedIds: ['b'],
    });
  });

  it('plans full match', () => {
    expect(planZipRestore(['a'], new Set(['a']))).toEqual({
      outcome: 'apply',
      matchedIds: ['a'],
      skippedIds: [],
    });
  });
});
