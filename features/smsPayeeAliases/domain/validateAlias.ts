import {
  SMS_PAYEE_ALIAS_MAX_LENGTH,
  SMS_PAYEE_ALIAS_MIN_LENGTH,
} from '../config';
import { trimPhraseEnds } from './normalize';

export const ALIAS_EMPTY_ERROR = 'Enter an alias.';
export const ALIAS_COMMA_ERROR = 'Aliases cannot contain a comma.';
export const ALIAS_MIN_ERROR = `Use at least ${SMS_PAYEE_ALIAS_MIN_LENGTH} characters.`;
export const ALIAS_MAX_ERROR = 'Alias is too long.';

export function validateAlias(raw: string): { ok: true; value: string } | {
  ok: false;
  error: string;
} {
  const value = trimPhraseEnds(raw);
  if (!value) return { ok: false, error: ALIAS_EMPTY_ERROR };
  if (value.includes(',')) return { ok: false, error: ALIAS_COMMA_ERROR };
  if (value.length < SMS_PAYEE_ALIAS_MIN_LENGTH) {
    return { ok: false, error: ALIAS_MIN_ERROR };
  }
  if (value.length > SMS_PAYEE_ALIAS_MAX_LENGTH) {
    return { ok: false, error: ALIAS_MAX_ERROR };
  }
  return { ok: true, value };
}

export function phraseConflictMessage(raw: string): string {
  const shown = trimPhraseEnds(raw);
  return `“${shown}” is already used as a payee name or alias.`;
}
