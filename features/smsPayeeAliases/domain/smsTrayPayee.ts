import {
  filterMastersForScope,
  type MasterScope,
} from '@/domain/masters/scope';

import { SMS_PAYEE_ALIASES_ENABLED } from '../config';
import { fillFromHits, resolvePayeeMatches } from './resolveCandidates';

export type SmsTrayPayeeRow = {
  id: string;
  name: string;
  accountId: string | null;
  aliases: readonly string[];
};

/**
 * Payee name for the Bank SMS tray.
 * Same quiet-fill as SMS Add: exactly one name/alias hit in the scoped list.
 * Zero hits and two-or-more hits stay blank (the form shows chips, not a guess).
 */
export function smsTrayPayeeName(
  body: string,
  scope: MasterScope,
  ownerAccountId: string | null,
  payees: readonly SmsTrayPayeeRow[],
): string | null {
  if (!SMS_PAYEE_ALIASES_ENABLED) return null;
  const scoped = filterMastersForScope([...payees], scope, ownerAccountId);
  const fill = fillFromHits(
    resolvePayeeMatches(
      body,
      scoped.map((row) => ({
        id: row.id,
        name: row.name,
        aliases: [...row.aliases],
      })),
    ),
  );
  if (fill.kind !== 'one') return null;
  return fill.hits[0]?.name ?? null;
}
