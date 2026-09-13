import { duplicateInList, findPhraseConflict, skipOwnAliases } from './uniqueness';
import { phraseConflictMessage, validateAlias } from './validateAlias';
import type { PhrasePoolEntry } from './types';

export type NewAliasContext = {
  aliases: readonly string[];
  payeeName: string;
  payeeId: string | null;
  pool: readonly PhrasePoolEntry[];
};

export type NewAliasResult =
  | { ok: true; value: string }
  | { ok: false; error: string };

/**
 * Single validator for adding one alias — popup live-check and submit share
 * this (one validator per entity; UI never re-implements the rules).
 *
 * Same rule order as the old inline add: shape → in-list duplicate → pool
 * conflict (skipping this payee's own aliases, which are being replaced) →
 * own-name conflict.
 */
export function validateNewAlias(
  draft: string,
  ctx: NewAliasContext,
): NewAliasResult {
  const parsed = validateAlias(draft);
  if (!parsed.ok) return parsed;
  if (duplicateInList(parsed.value, ctx.aliases)) {
    return { ok: false, error: phraseConflictMessage(parsed.value) };
  }
  const skip = ctx.payeeId ? skipOwnAliases(ctx.payeeId) : undefined;
  if (findPhraseConflict(parsed.value, ctx.pool, skip)) {
    return { ok: false, error: phraseConflictMessage(parsed.value) };
  }
  if (
    findPhraseConflict(parsed.value, [
      { payeeId: ctx.payeeId ?? '', kind: 'name', text: ctx.payeeName },
    ])
  ) {
    return { ok: false, error: phraseConflictMessage(parsed.value) };
  }
  return parsed;
}
