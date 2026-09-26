/**
 * SMS payee aliases — name + helper words fill SMS Add Payee.
 * Discard: see ./README.md
 */

export {
  SMS_PAYEE_ALIASES_ENABLED,
  SMS_PAYEE_ALIAS_MAX_LENGTH,
  SMS_PAYEE_ALIAS_MIN_LENGTH,
} from './config';

export {
  ALIAS_COMMA_ERROR,
  ALIAS_EMPTY_ERROR,
  ALIAS_MAX_ERROR,
  ALIAS_MIN_ERROR,
  bodyHasExactPhrase,
  duplicateInList,
  fillFromHits,
  findPhraseConflict,
  smsTrayPayeeName,
  phraseConflictMessage,
  phraseUniqueKey,
  poolFromPayeeRows,
  resolvePayeeMatches,
  skipOwnAliases,
  skipOwnName,
  trimPhraseEnds,
  validateAlias,
  validateNewAlias,
  type NewAliasContext,
  type NewAliasResult,
  type PayeeMatchCandidate,
  type PayeeMatchFill,
  type PayeeMatchHit,
  type PhraseKind,
  type PhrasePoolEntry,
} from './domain';

export {
  getPayeeAliasCreateStatements,
  PAYEE_ALIAS_TABLES,
} from './storage/tables';

export {
  assertPayeeNameAvailable,
  copyPayeeAliases,
  deletePayeeAliases,
  deletePayeeAliasesForAccount,
  groupAliasesByPayee,
  listPayeeAliasesForPayee,
  listPayeeAliasesForUser,
  listPayeesWithAliases,
  loadPhrasePool,
  movePayeeAliases,
  replacePayeeAliases,
  type PayeeAlias,
} from './storage/store';

export { enhancePayeesManageConfig } from './ui/enhancePayeesManageConfig';
export { PayeeAliasEditor } from './ui/PayeeAliasEditor';
export { PayeeAliasListPills } from './ui/PayeeAliasListPills';
export { SmsPayeeMatchPills } from './ui/SmsPayeeMatchPills';
export { usePayeeAliasIndex } from './ui/usePayeeAliasIndex';
export { useSmsPayeeMatch } from './ui/useSmsPayeeMatch';
export { loadSmsTrayPayeeName } from './loadSmsTrayPayeeName';
