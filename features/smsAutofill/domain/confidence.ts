import { EMPTY_AUTOFILL_SUGGESTION } from './emptySuggestion';
import { isStrongSignal } from './extractSignal';
import type {
  SmsAutofillConfidenceConfig,
  SmsAutofillLabels,
  SmsAutofillSignal,
  SmsAutofillSuggestion,
} from './types';
import { DEFAULT_AUTOFILL_CONFIDENCE } from './types';

export type LabelObservation = SmsAutofillLabels;

type Dominant = {
  id: string;
  total: number;
  confidence: number;
};

function dominantId(
  values: Array<string | null | undefined>,
): Dominant | null {
  const present = values.filter((v): v is string => Boolean(v));
  if (present.length === 0) return null;

  const counts = new Map<string, number>();
  for (const id of present) {
    counts.set(id, (counts.get(id) ?? 0) + 1);
  }

  let bestId = '';
  let bestCount = 0;
  for (const [id, count] of counts) {
    if (count > bestCount) {
      bestId = id;
      bestCount = count;
    }
  }
  if (!bestId) return null;
  return {
    id: bestId,
    total: present.length,
    confidence: bestCount / present.length,
  };
}

function isConfident(
  dominant: Dominant,
  signal: SmsAutofillSignal,
  config: SmsAutofillConfidenceConfig,
): boolean {
  if (dominant.confidence < config.minAgreement) return false;
  const minSamples = isStrongSignal(signal)
    ? config.minSamplesStrong
    : config.minSamplesWeak;
  return dominant.total >= minSamples;
}

function isValidId(
  id: string,
  allowed: ReadonlySet<string> | undefined,
): boolean {
  return !allowed || allowed.has(id);
}

/**
 * Pure prediction from observations for one signal key.
 * Caller applies feature toggles via options.
 */
export function predictFromObservations(
  signal: SmsAutofillSignal,
  observations: readonly LabelObservation[],
  options?: {
    config?: SmsAutofillConfidenceConfig;
    categoryEnabled?: boolean;
    payeeEnabled?: boolean;
    validCategoryIds?: ReadonlySet<string>;
    validSubcategoryIds?: ReadonlySet<string>;
    validPayeeIds?: ReadonlySet<string>;
  },
): SmsAutofillSuggestion {
  if (signal.kind === 'none' || !signal.key || observations.length === 0) {
    return {
      ...EMPTY_AUTOFILL_SUGGESTION,
      signalKey: signal.kind === 'none' ? null : signal.key,
    };
  }

  const config = options?.config ?? DEFAULT_AUTOFILL_CONFIDENCE;
  const categoryEnabled = options?.categoryEnabled ?? true;
  const payeeEnabled = options?.payeeEnabled ?? true;

  let categoryId: string | null = null;
  let subcategoryId: string | null = null;
  let categoryConfidence: number | null = null;

  if (categoryEnabled) {
    const cat = dominantId(observations.map((o) => o.categoryId));
    if (
      cat &&
      isConfident(cat, signal, config) &&
      isValidId(cat.id, options?.validCategoryIds)
    ) {
      categoryId = cat.id;
      categoryConfidence = cat.confidence;

      const sub = dominantId(
        observations
          .filter((o) => o.categoryId === categoryId)
          .map((o) => o.subcategoryId),
      );
      if (
        sub &&
        isConfident(sub, signal, config) &&
        isValidId(sub.id, options?.validSubcategoryIds)
      ) {
        subcategoryId = sub.id;
      }
    }
  }

  let payeeId: string | null = null;
  let payeeConfidence: number | null = null;

  if (payeeEnabled) {
    const payee = dominantId(observations.map((o) => o.payeeId));
    if (
      payee &&
      isConfident(payee, signal, config) &&
      isValidId(payee.id, options?.validPayeeIds)
    ) {
      payeeId = payee.id;
      payeeConfidence = payee.confidence;
    }
  }

  return {
    categoryId,
    subcategoryId,
    payeeId,
    signalKey: signal.key,
    categoryConfidence,
    payeeConfidence,
  };
}
