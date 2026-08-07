import type { SmsAutofillSuggestion } from './types';

export const EMPTY_AUTOFILL_SUGGESTION: SmsAutofillSuggestion = {
  categoryId: null,
  subcategoryId: null,
  payeeId: null,
  signalKey: null,
  categoryConfidence: null,
  payeeConfidence: null,
};
