/**
 * Categories / Subcategories kind chips: shared FilterChipStrip, not a first-load.
 */

import * as fs from 'node:fs';
import * as path from 'node:path';

import {
  isMasterKindFilterKey,
  masterKindChangeIsFirstLoad,
  MASTER_KIND_FILTER_CHIPS,
} from '@/ui/masters/kindFilterChips';

const root = path.join(__dirname, '../../..');

function read(rel: string): string {
  return fs.readFileSync(path.join(root, rel), 'utf8');
}

describe('kind filter chips', () => {
  it('kind change is not a first-load (must not blank chips + list)', () => {
    expect(masterKindChangeIsFirstLoad()).toBe(false);
  });

  it('All / Expense / Income use FilterChipStrip tones', () => {
    expect(MASTER_KIND_FILTER_CHIPS).toEqual([
      { key: 'all', label: 'All', tone: 'blue' },
      { key: 'expense', label: 'Expense', tone: 'red' },
      { key: 'income', label: 'Income', tone: 'green' },
    ]);
    expect(isMasterKindFilterKey('all')).toBe(true);
    expect(isMasterKindFilterKey('transfer')).toBe(false);
  });

  it('Categories does not setLoading on kind chip tap', () => {
    const src = read('app/settings/categories.tsx');
    expect(src).toContain('FilterChipStrip');
    expect(src).toContain('MASTER_KIND_FILTER_CHIPS');
    expect(src).not.toMatch(/setLoading\(true\)/);
  });

  it('Subcategories uses the same FilterChipStrip chips', () => {
    const src = read('app/settings/subcategories.tsx');
    expect(src).toContain('FilterChipStrip');
    expect(src).toContain('MASTER_KIND_FILTER_CHIPS');
    expect(src).not.toMatch(/filterChipAllActive/);
  });
});
