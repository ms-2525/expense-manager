import { phraseUniqueKey } from './normalize';
import type { PhraseKind, PhrasePoolEntry } from './types';

/**
 * First pool row with the same unique key as `phrase`, skipping entries
 * that `skip` accepts. Empty phrase → no conflict.
 */
export function findPhraseConflict(
  phrase: string,
  pool: readonly PhrasePoolEntry[],
  skip?: (entry: PhrasePoolEntry) => boolean,
): PhrasePoolEntry | null {
  const key = phraseUniqueKey(phrase);
  if (!key) return null;
  for (const entry of pool) {
    if (skip?.(entry)) continue;
    if (phraseUniqueKey(entry.text) === key) return entry;
  }
  return null;
}

/** Skip this payee's current name (replacing it) — aliases of self still count. */
export function skipOwnName(
  payeeId: string,
): (entry: PhrasePoolEntry) => boolean {
  return (entry) => entry.payeeId === payeeId && entry.kind === 'name';
}

/** Skip this payee's aliases (replacing the whole list) — own name still counts. */
export function skipOwnAliases(
  payeeId: string,
): (entry: PhrasePoolEntry) => boolean {
  return (entry) => entry.payeeId === payeeId && entry.kind === 'alias';
}

export function duplicateInList(
  phrase: string,
  others: readonly string[],
): boolean {
  const key = phraseUniqueKey(phrase);
  if (!key) return false;
  return others.some((item) => phraseUniqueKey(item) === key);
}

export function poolFromPayeeRows(
  rows: readonly {
    id: string;
    name: string;
    aliases?: readonly string[];
  }[],
): PhrasePoolEntry[] {
  const out: PhrasePoolEntry[] = [];
  for (const row of rows) {
    out.push({ payeeId: row.id, kind: 'name', text: row.name });
    for (const alias of row.aliases ?? []) {
      out.push({ payeeId: row.id, kind: 'alias', text: alias });
    }
  }
  return out;
}

export type { PhraseKind, PhrasePoolEntry };
