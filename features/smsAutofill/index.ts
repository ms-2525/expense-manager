/**
 * SMS Autofill — learn category/subcategory/payee from SMS transactions.
 * Discard: see ./README.md · knobs: ./config.ts
 */

export {
  SMS_AUTOFILL_MIN_AGREEMENT,
  SMS_AUTOFILL_MIN_AGREEMENT_PERCENT,
  SMS_AUTOFILL_MIN_SAMPLES_STRONG,
  SMS_AUTOFILL_MIN_SAMPLES_WEAK,
  SMS_AUTOFILL_ALLOW_WEAK_TOKEN,
  SMS_AUTOFILL_MAX_OBSERVATIONS_PER_SIGNAL,
} from './config';

export { SMS_AUTOFILL_SETTINGS_PATH } from './routes';

export type {
  SmsAutofillLabels,
  SmsAutofillSettings,
  SmsAutofillSignal,
  SmsAutofillSuggestion,
} from './domain';

export { extractSmsAutofillSignal, DEFAULT_AUTOFILL_CONFIDENCE } from './domain';

export {
  ensureSmsAutofillTables,
  getSmsAutofillSettings,
  updateSmsAutofillSettings,
  clearSmsAutofillLearnings,
  countSmsAutofillObservations,
} from './storage/store';

export {
  getSmsAutofillCreateStatements,
  SMS_AUTOFILL_TABLES,
} from './storage/tables';

export { predictSmsAutofill } from './application/predict';
export {
  recordSmsAutofillFromSave,
  tryRecordSmsAutofillFromSave,
  labelsFromTxnFields,
} from './application/record';
export { relearnSmsAutofillFromTransactions } from './application/relearn';

export {
  useSmsAutofillSeed,
  useSmsAutofillTransactionSeed,
  applySmsAutofillToSeed,
} from './ui/useSmsAutofillSeed';

export { SmsAutofillSettingsSection } from './ui/SmsAutofillSettingsSection';
