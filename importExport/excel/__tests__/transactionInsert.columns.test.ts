/**
 * Mechanical coverage: the Excel transaction INSERT lists the same columns
 * as CREATE TABLE transactions and as createTransaction. Excel keeps the
 * known literals (reconciled off, status excel_import, no SMS or recurring link).
 */

import * as fs from 'node:fs';
import * as path from 'node:path';

import { getCreateStatements } from '@/storage/local/schema';

const root = path.join(__dirname, '../../..');

const EXCEL_LITERALS: Record<string, string> = {
  is_reconciled: '0',
  status: "'excel_import'",
  sms_body: 'NULL',
  recurring_template_id: 'NULL',
};

function read(rel: string): string {
  return fs.readFileSync(path.join(root, rel), 'utf8');
}

function extractTableBody(ddl: string, table: string): string | null {
  const needle = `CREATE TABLE IF NOT EXISTS ${table}`;
  const start = ddl.indexOf(needle);
  if (start < 0) return null;
  const open = ddl.indexOf('(', start);
  if (open < 0) return null;
  return sliceParen(ddl, open);
}

function columnsFromTableBody(body: string): string[] {
  const stripped = body.replace(/\/\*[\s\S]*?\*\//g, '');
  const skip = /^(PRIMARY KEY|UNIQUE|CHECK|FOREIGN KEY|CONSTRAINT)\b/i;
  const cols: string[] = [];
  for (const part of splitTopLevel(stripped)) {
    if (!part || skip.test(part)) continue;
    const name = part.match(/^"?(\w+)"?/)?.[1];
    if (name) cols.push(name);
  }
  return cols;
}

function sliceParen(source: string, openIndex: number): string {
  let depth = 0;
  let quote: "'" | '"' | null = null;
  for (let i = openIndex; i < source.length; i += 1) {
    const ch = source[i]!;
    if (quote) {
      if (ch === quote) {
        if (quote === "'" && source[i + 1] === "'") {
          i += 1;
          continue;
        }
        quote = null;
      }
      continue;
    }
    if (ch === "'" || ch === '"') {
      quote = ch;
      continue;
    }
    if (ch === '(') depth += 1;
    else if (ch === ')') {
      depth -= 1;
      if (depth === 0) return source.slice(openIndex + 1, i);
    }
  }
  throw new Error('Unbalanced parenthesis in SQL.');
}

function splitTopLevel(body: string): string[] {
  const parts: string[] = [];
  let buf = '';
  let depth = 0;
  let quote: "'" | '"' | null = null;
  for (let i = 0; i < body.length; i += 1) {
    const ch = body[i]!;
    if (quote) {
      buf += ch;
      if (ch === quote) {
        if (quote === "'" && body[i + 1] === "'") {
          buf += body[i + 1];
          i += 1;
          continue;
        }
        quote = null;
      }
      continue;
    }
    if (ch === "'" || ch === '"') {
      quote = ch;
      buf += ch;
      continue;
    }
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
  return parts.filter((part) => part.length > 0);
}

type SqlInsert = { columns: string[]; values: string[] };

function insertLists(source: string, table: string): SqlInsert[] {
  const needle = `INSERT INTO ${table}`;
  const lists: SqlInsert[] = [];
  let from = 0;
  while (from < source.length) {
    const start = source.indexOf(needle, from);
    if (start < 0) break;
    const open = source.indexOf('(', start + needle.length);
    const columnsBody = sliceParen(source, open);
    const afterColumns = open + columnsBody.length + 2;
    const valuesAt = source.indexOf('VALUES', afterColumns);
    if (valuesAt < 0) {
      throw new Error(`INSERT INTO ${table} is missing VALUES.`);
    }
    const valuesOpen = source.indexOf('(', valuesAt);
    const valuesBody = sliceParen(source, valuesOpen);
    const columns = splitTopLevel(
      columnsBody.replace(/\/\*[\s\S]*?\*\//g, ''),
    ).map((part) => {
      const name = part.match(/^"?(\w+)"?/)?.[1];
      if (!name) throw new Error(`Cannot read INSERT column from: ${part}`);
      return name;
    });
    lists.push({ columns, values: splitTopLevel(valuesBody) });
    from = valuesOpen + valuesBody.length + 2;
  }
  return lists;
}

function functionBody(source: string, name: string): string {
  const marker = `function ${name}(`;
  const start = source.indexOf(marker);
  if (start < 0) throw new Error(`Missing function ${name}.`);
  const nextExport = source.indexOf('\nexport ', start + marker.length);
  return source.slice(start, nextExport < 0 ? source.length : nextExport);
}

function sorted(columns: readonly string[]): string[] {
  return [...columns].sort();
}

function columnDelta(actual: readonly string[], expected: readonly string[]) {
  const actualSet = new Set(actual);
  const expectedSet = new Set(expected);
  return {
    omitted: expected.filter((col) => !actualSet.has(col)).sort(),
    extra: actual.filter((col) => !expectedSet.has(col)).sort(),
  };
}

describe('Excel transaction INSERT columns', () => {
  it('matches CREATE TABLE transactions and createTransaction', () => {
    const ddl = getCreateStatements().join('\n\n');
    const body = extractTableBody(ddl, 'transactions');
    expect(body).not.toBeNull();
    const tableColumns = columnsFromTableBody(body!);

    const commitSrc = read('importExport/excel/commitImport.ts');
    expect(commitSrc).not.toMatch(/\bcreateTransaction(?:InWrite)?\s*\(/);

    const excelInserts = insertLists(commitSrc, 'transactions');
    expect(excelInserts).toHaveLength(1);
    const excel = excelInserts[0]!;

    const crudSrc = read('storage/local/transactionCrud.ts');
    const createInserts = [
      ...insertLists(
        functionBody(crudSrc, 'createTransactionInWrite'),
        'transactions',
      ),
      ...insertLists(functionBody(crudSrc, 'createTransaction'), 'transactions'),
    ];
    expect(createInserts).toHaveLength(1);
    const created = createInserts[0]!;

    expect(columnDelta(excel.columns, tableColumns)).toEqual({
      omitted: [],
      extra: [],
    });
    expect(columnDelta(created.columns, tableColumns)).toEqual({
      omitted: [],
      extra: [],
    });
    expect(columnDelta(excel.columns, created.columns)).toEqual({
      omitted: [],
      extra: [],
    });
    expect(sorted(excel.columns)).toEqual(sorted(tableColumns));
    expect(sorted(created.columns)).toEqual(sorted(tableColumns));

    expect(excel.values).toHaveLength(excel.columns.length);
    expect(created.values).toHaveLength(created.columns.length);
    const excelValue = new Map(
      excel.columns.map((col, index) => [col, excel.values[index]]),
    );
    for (const [column, literal] of Object.entries(EXCEL_LITERALS)) {
      expect(excelValue.get(column)).toBe(literal);
    }
    for (const column of excel.columns) {
      if (column in EXCEL_LITERALS) continue;
      expect(excelValue.get(column)).toBe('?');
    }
  });
});
