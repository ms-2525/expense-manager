/**
 * Presentation model for the Suggestions screen. Pure — turns the engine
 * partition into labelled field views (name lookups passed in) and merges
 * mixed analyse values ahead of the master picker options.
 */

import type {
  SmsMapping,
  SmsMappingAnalysis,
  SmsMappingFieldAgreement,
  SmsMappingWordSummary,
} from '../domain';

export const SMS_MIX_BLANK_LABEL = '(blank)';

export type SmsMixItem = {
  /** Master id; null for the `(blank)` bucket. */
  id: string | null;
  label: string;
  count: number;
};

export type SmsFieldView = {
  status: SmsMappingFieldAgreement['status'];
  /** Resolved name when every SMS agreed; null for mixed / empty. */
  valueLabel: string | null;
  /** Mixed values, most-used first; includes `(blank)` when some were unset. */
  mix: SmsMixItem[];
};

export type SmsWordView = {
  word: SmsMappingWordSummary;
  category: SmsFieldView;
  subcategory: SmsFieldView;
  payee: SmsFieldView;
  /** Resolved names for the fields Add mapping would prefill. */
  wouldFill: {
    category: string | null;
    subcategory: string | null;
    payee: string | null;
  };
};

export type SmsMappedView = {
  view: SmsWordView;
  mappings: SmsMapping[];
};

export type SmsSuggestionsModel = {
  scanned: number;
  noMerchantWord: number;
  ruleCount: number;
  belowMinCount: SmsWordView[];
  mapped: SmsMappedView[];
  suggestions: SmsWordView[];
};

export type SmsNameLookup = (id: string) => string;

export function smsFieldView(
  agreement: SmsMappingFieldAgreement,
  resolveName: SmsNameLookup,
): SmsFieldView {
  return {
    status: agreement.status,
    valueLabel:
      agreement.status === 'always' && agreement.value
        ? resolveName(agreement.value)
        : null,
    mix: [
      ...agreement.entries.map((entry) => ({
        id: entry.value,
        label: resolveName(entry.value),
        count: entry.count,
      })),
      ...(agreement.blank > 0
        ? [{ id: null, label: SMS_MIX_BLANK_LABEL, count: agreement.blank }]
        : []),
    ],
  };
}

export function smsWordView(
  word: SmsMappingWordSummary,
  resolveName: SmsNameLookup,
): SmsWordView {
  return {
    word,
    category: smsFieldView(word.category, resolveName),
    subcategory: smsFieldView(word.subcategory, resolveName),
    payee: smsFieldView(word.payee, resolveName),
    wouldFill: {
      category: word.wouldFill.categoryId
        ? resolveName(word.wouldFill.categoryId)
        : null,
      subcategory: word.wouldFill.subcategoryId
        ? resolveName(word.wouldFill.subcategoryId)
        : null,
      payee: word.wouldFill.payeeId ? resolveName(word.wouldFill.payeeId) : null,
    },
  };
}

export function buildSmsSuggestionsModel(
  analysis: SmsMappingAnalysis,
  resolveName: SmsNameLookup,
): SmsSuggestionsModel {
  return {
    scanned: analysis.scanned,
    noMerchantWord: analysis.noMerchantWord,
    ruleCount: analysis.mappedRuleCount,
    belowMinCount: analysis.belowMinCount.map((word) =>
      smsWordView(word, resolveName),
    ),
    mapped: analysis.alreadyMapped.map((entry) => ({
      view: smsWordView(entry.word, resolveName),
      mappings: entry.mappings,
    })),
    suggestions: analysis.suggestions.map((word) =>
      smsWordView(word, resolveName),
    ),
  };
}

/**
 * Editor select options for a mixed field: the analyse values first (with
 * their SMS counts), then the rest of the master list. Always-agreeing
 * fields just show the plain master list. Blank is never a selectable value.
 */
export function mixedSelectOptions(
  field: SmsFieldView | undefined,
  options: ReadonlyArray<{ value: string; label: string }>,
): { value: string; label: string }[] {
  if (!field || field.status !== 'mixed') return [...options];
  const byValue = new Map(options.map((option) => [option.value, option]));
  const seen = new Set<string>();
  const out: { value: string; label: string }[] = [];
  for (const item of field.mix) {
    if (item.id == null || seen.has(item.id)) continue;
    seen.add(item.id);
    const label = byValue.get(item.id)?.label ?? item.label;
    out.push({ value: item.id, label: `${label} (${item.count})` });
  }
  for (const option of options) {
    if (seen.has(option.value)) continue;
    seen.add(option.value);
    out.push(option);
  }
  return out;
}
