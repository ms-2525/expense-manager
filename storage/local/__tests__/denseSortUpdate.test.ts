import { buildDenseSortOrderUpdate } from '../denseSortUpdate';

describe('buildDenseSortOrderUpdate', () => {
  it('returns null for empty ordered ids', () => {
    expect(buildDenseSortOrderUpdate('accounts', 'id', [], 'user-1')).toBeNull();
  });

  it('builds CASE/IN update with dense 0..n-1 params', () => {
    const result = buildDenseSortOrderUpdate(
      'tags',
      'id',
      ['b', 'a', 'c'],
      'user-1',
    );
    expect(result).not.toBeNull();
    expect(result!.sql).toContain('UPDATE tags');
    expect(result!.sql).toContain('CASE id');
    expect(result!.sql).toContain('WHEN ? THEN ?');
    expect(result!.sql).toContain('WHERE user_id = ? AND id IN');
    // CASE pairs then userId then IN list
    expect(result!.params).toEqual([
      'b',
      0,
      'a',
      1,
      'c',
      2,
      'user-1',
      'b',
      'a',
      'c',
    ]);
  });

  it('supports name column for account_types', () => {
    const result = buildDenseSortOrderUpdate(
      'account_types',
      'name',
      ['Cash', 'Bank'],
      'u',
    );
    expect(result!.sql).toContain('CASE name');
    expect(result!.params).toEqual(['Cash', 0, 'Bank', 1, 'u', 'Cash', 'Bank']);
  });
});
