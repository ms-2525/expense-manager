/**
 * SMS mappings — owner-defined match rules that prefill SMS Add.
 * Discard: see ./README.md
 */

export {
  SMS_MAPPINGS_ALLOW_WEAK_TOKEN,
  SMS_MAPPINGS_DEFAULT_MIN_COUNT,
  SMS_MAPPINGS_ENABLED,
  SMS_MAPPINGS_MIN_COUNT_OPTIONS,
} from './config';

export {
  SMS_MAPPINGS_SETTINGS_PATH,
  SMS_MAPPINGS_SUGGESTIONS_PATH,
} from './routes';

export {
  MATCH_FORMAT_ERROR,
  analyseSmsMappings,
  applyMappingsToBody,
  bodyHasTerm,
  extractMerchantWord,
  extractSmsBodySignal,
  findOverlappingMapping,
  formatMatchExpression,
  groupMatchesBody,
  isStrongSignal,
  matchExpressionsOverlap,
  matchGroupsOverlap,
  mappingMatchesWord,
  matchingGroupSize,
  normalizeUpiLocalPart,
  overlapErrorMessage,
  parseMatchExpression,
  pickWinningMapping,
  stripStoredSmsFooter,
  type ParsedMatchExpression,
  type SmsBodySignal,
  type SmsBodySignalKind,
  type SmsMapping,
  type SmsMappingAlreadyMappedWord,
  type SmsMappingAnalysis,
  type SmsMappingFieldAgreement,
  type SmsMappingFieldValue,
  type SmsMappingFill,
  type SmsMappingSourceRow,
  type SmsMappingWordSummary,
} from './domain';

export {
  getSmsMappingCreateStatements,
  SMS_MAPPING_TABLES,
} from './storage/tables';

export {
  SmsMappingError,
  clearSmsMappingCategoryRefs,
  clearSmsMappingPayeeRefs,
  clearSmsMappingSubcategoryRefs,
  createSmsMapping,
  deleteSmsMapping,
  getSmsMapping,
  listSmsMappings,
  updateSmsMapping,
  type SmsMappingWriteInput,
} from './storage/store';

export {
  emptySmsMappingFill,
  resolveSmsMappingFill,
} from './application/resolveFill';

export {
  applySmsMappingFillToSeed,
  useSmsMappingSeed,
  useSmsMappingTransactionSeed,
} from './ui/useSmsMappingSeed';

export { SmsMappingEditorSheet, type SmsMappingDraft } from './ui/SmsMappingEditorSheet';
export { SmsMappingListRow } from './ui/SmsMappingListRow';
export { SmsMappingsScreen } from './ui/SmsMappingsScreen';
export { SmsSuggestionsScreen } from './ui/SmsSuggestionsScreen';
