/**
 * Mechanical coverage: every product table except device_session is in
 * `.embackup`, and INSERT columns match CREATE TABLE.
 */

import {
  getCreateStatements,
  PHASE_A_PRODUCT_TABLES,
} from '@/storage/local/schema';

import {
  DELETE_ORDER,
  INSERT_ORDER,
  TABLE_COLUMNS,
} from '../tableColumns';
import { BACKUP_TABLE_KEYS, type BackupTableKey } from '../types';

const EXCLUDED_FROM_BACKUP = ['device_session'] as const;

function extractTableBody(ddl: string, table: string): string | null {
  const needle = `CREATE TABLE IF NOT EXISTS ${table}`;
  const start = ddl.indexOf(needle);
  if (start < 0) return null;
  const open = ddl.indexOf('(', start);
  if (open < 0) return null;
  let depth = 0;
  for (let i = open; i < ddl.length; i++) {
    const ch = ddl[i];
    if (ch === '(') depth += 1;
    else if (ch === ')') {
      depth -= 1;
      if (depth === 0) return ddl.slice(open + 1, i);
    }
  }
  return null;
}

function columnsFromTableBody(body: string): string[] {
  const stripped = body.replace(/\/\*[\s\S]*?\*\//g, '');
  const parts: string[] = [];
  let buf = '';
  let depth = 0;
  for (const ch of stripped) {
    if (ch === '(') depth += 1;
    if (ch === ')') depth -= 1;
    if (ch === ',' && depth === 0) {
      parts.push(buf.trim());
      buf = '';
    } else {
      buf += ch;
    }
  }
  if (buf.trim()) parts.push(buf.trim());

  const skip = /^(PRIMARY KEY|UNIQUE|CHECK|FOREIGN KEY|CONSTRAINT)\b/i;
  const cols: string[] = [];
  for (const part of parts) {
    if (!part || skip.test(part)) continue;
    const name = part.match(/^"?(\w+)"?/)?.[1];
    if (name) cols.push(name);
  }
  return cols;
}

describe('full backup covers every product table', () => {
  it('exports every product table except device_session', () => {
    const expected = PHASE_A_PRODUCT_TABLES.filter(
      (t) => !(EXCLUDED_FROM_BACKUP as readonly string[]).includes(t),
    );
    expect([...BACKUP_TABLE_KEYS].sort()).toEqual([...expected].sort());
  });

  it('has INSERT columns for every backup table', () => {
    expect(Object.keys(TABLE_COLUMNS).sort()).toEqual(
      [...BACKUP_TABLE_KEYS].sort(),
    );
  });

  it('inserts every backup table except user_profile (updated in place)', () => {
    expect([...INSERT_ORDER]).toEqual(
      BACKUP_TABLE_KEYS.filter((k) => k !== 'user_profile'),
    );
  });

  it('deletes every backup table except user_profile, plus device_session', () => {
    const required = [
      ...BACKUP_TABLE_KEYS.filter((k) => k !== 'user_profile'),
      'device_session',
    ];
    for (const table of required) {
      expect(DELETE_ORDER).toContain(table);
    }
  });

  it('INSERT column lists match CREATE TABLE', () => {
    const ddl = getCreateStatements().join('\n\n');
    for (const table of BACKUP_TABLE_KEYS) {
      const body = extractTableBody(ddl, table);
      expect(body).not.toBeNull();
      const ddlColumns = columnsFromTableBody(body!);
      expect(ddlColumns.sort()).toEqual(
        [...TABLE_COLUMNS[table as BackupTableKey]].sort(),
      );
    }
  });
});
