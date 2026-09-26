export {
  SMS_PAYEE_ALIASES_ENABLED,
  SMS_PAYEE_ALIAS_MAX_LENGTH,
  SMS_PAYEE_ALIAS_MIN_LENGTH,
} from '../config';

export { phraseUniqueKey, trimPhraseEnds } from './normalize';
export { bodyHasExactPhrase } from './match';
export {
  fillFromHits,
  resolvePayeeMatches,
} from './resolveCandidates';
export { smsTrayPayeeName, type SmsTrayPayeeRow } from './smsTrayPayee';
export {
  ALIAS_COMMA_ERROR,
  ALIAS_EMPTY_ERROR,
  ALIAS_MAX_ERROR,
  ALIAS_MIN_ERROR,
  phraseConflictMessage,
  validateAlias,
} from './validateAlias';
export {
  duplicateInList,
  findPhraseConflict,
  poolFromPayeeRows,
  skipOwnAliases,
  skipOwnName,
} from './uniqueness';
export {
  validateNewAlias,
  type NewAliasContext,
  type NewAliasResult,
} from './validateNewAlias';
export type {
  PayeeMatchCandidate,
  PayeeMatchFill,
  PayeeMatchHit,
  PhraseKind,
  PhrasePoolEntry,
} from './types';
