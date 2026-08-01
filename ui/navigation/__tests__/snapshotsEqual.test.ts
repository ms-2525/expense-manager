import { normalizeSnapshot, snapshotsEqual } from '@/ui/navigation/snapshotsEqual';

describe('snapshotsEqual', () => {
  it('treats key order as irrelevant', () => {
    expect(snapshotsEqual({ a: 1, b: 2 }, { b: 2, a: 1 })).toBe(true);
  });

  it('detects field changes', () => {
    expect(snapshotsEqual({ name: 'A' }, { name: 'B' })).toBe(false);
  });

  it('treats changed-then-reverted as equal', () => {
    const baseline = { amount: '10', tagIds: ['a', 'b'] };
    const current = { amount: '10', tagIds: ['a', 'b'] };
    expect(snapshotsEqual(baseline, current)).toBe(true);
  });

  it('preserves array order', () => {
    expect(snapshotsEqual({ tagIds: ['a', 'b'] }, { tagIds: ['b', 'a'] })).toBe(
      false,
    );
  });

  it('normalizeSnapshot sorts nested object keys', () => {
    expect(normalizeSnapshot({ z: { b: 1, a: 2 }, y: 0 })).toEqual({
      y: 0,
      z: { a: 2, b: 1 },
    });
  });
});
