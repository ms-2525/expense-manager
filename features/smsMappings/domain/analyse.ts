/**
 * Analyse SMS-status transactions into mapping suggestions.
 *
 * One pure pass: extract each body's merchant word (shared body-signal
 * extract), group rows by word, measure per-field agreement, then split
 * words into already-mapped / new suggestions / below the chosen count.
 */

import { extractSmsBodySignal } from './extractSignal';
import {
  MATCH_TERM_RE,
  formatMatchExpression,
  mappingMatchesWord,
} from './matchExpression';
import type {
  SmsMapping,
  SmsMappingAnalysis,
  SmsMappingAlreadyMappedWord,
  SmsMappingFieldAgreement,
  SmsMappingFill,
  SmsMappingSourceRow,
  SmsMappingWordSummary,
} from './types';

/**
 * Lowercase single-token merchant word from an SMS body, or null when the
 * body carries no usable signal (generic bank SMS). The word is always a
 * valid match term, so a suggestion can save as `(word)`.
 */
export function extractMerchantWord(
  body: string | null | undefined,
): string | null {
  const signal = extractSmsBodySignal(body);
  if (signal.kind === 'none' || !signal.displayLabel) return null;
  const parts = signal.displayLabel
    .toLowerCase()
    .split(/[^a-z0-9._@-]+/)
    .filter(Boolean);
  return parts.find((part) => MATCH_TERM_RE.test(part)) ?? null;
}

function fieldAgreement(
  rows: ReadonlyArray<SmsMappingSourceRow>,
  pick: (row: SmsMappingSourceRow) => string | null,
): SmsMappingFieldAgreement {
  const counts = new Map<string, number>();
  let blank = 0;
  for (const row of rows) {
    const value = pick(row);
    if (!value) {
      blank += 1;
      continue;
    }
    counts.set(value, (counts.get(value) ?? 0) + 1);
  }

  const entries = [...counts.entries()]
    .map(([value, count]) => ({ value, count }))
    .sort((a, b) => b.count - a.count || a.value.localeCompare(b.value));

  const filled = rows.length - blank;
  if (filled === 0 || entries.length === 0) {
    return {
      status: 'empty',
      value: null,
      filled: 0,
      blank,
      total: rows.length,
      entries,
    };
  }
  const always = entries.length === 1 && blank === 0;
  return {
    status: always ? 'always' : 'mixed',
    value: always ? entries[0]!.value : null,
    filled,
    blank,
    total: rows.length,
    entries,
  };
}

function wouldFillFromAgreement(
  category: SmsMappingFieldAgreement,
  subcategory: SmsMappingFieldAgreement,
  payee: SmsMappingFieldAgreement,
): SmsMappingFill {
  const categoryId = category.status === 'always' ? category.value : null;
  return {
    categoryId,
    subcategoryId:
      categoryId && subcategory.status === 'always' ? subcategory.value : null,
    payeeId: payee.status === 'always' ? payee.value : null,
  };
}

/**
 * Spec: subcategory is only “always” when category is also always.
 * Keep the value counts so mixed Add still lists what the SMS used.
 */
function subcategoryAgreement(
  category: SmsMappingFieldAgreement,
  subcategory: SmsMappingFieldAgreement,
): SmsMappingFieldAgreement {
  if (subcategory.status !== 'always' || category.status === 'always') {
    return subcategory;
  }
  return { ...subcategory, status: 'mixed', value: null };
}

function summariseWord(
  word: string,
  rows: SmsMappingSourceRow[],
): SmsMappingWordSummary {
  const category = fieldAgreement(rows, (row) => row.categoryId);
  const subcategory = subcategoryAgreement(
    category,
    fieldAgreement(rows, (row) => row.subcategoryId),
  );
  const payee = fieldAgreement(rows, (row) => row.payeeId);
  return {
    word,
    count: rows.length,
    rows,
    match: formatMatchExpression([[word]]),
    category,
    subcategory,
    payee,
    wouldFill: wouldFillFromAgreement(category, subcategory, payee),
  };
}

/**
 * Analyse already-saved SMS transactions against the live mappings.
 * Pure — the caller decides which rows to load and the minimum count.
 */
export function analyseSmsMappings(input: {
  rows: ReadonlyArray<SmsMappingSourceRow>;
  mappings: ReadonlyArray<SmsMapping>;
  minCount: number;
}): SmsMappingAnalysis {
  const byWord = new Map<string, SmsMappingSourceRow[]>();
  let noMerchantWord = 0;
  for (const row of input.rows) {
    const word = extractMerchantWord(row.body);
    if (!word) {
      noMerchantWord += 1;
      continue;
    }
    const existing = byWord.get(word);
    if (existing) existing.push(row);
    else byWord.set(word, [row]);
  }

  const alreadyMapped: SmsMappingAlreadyMappedWord[] = [];
  const suggestions: SmsMappingWordSummary[] = [];
  const belowMinCount: SmsMappingWordSummary[] = [];
  const coveredRuleIds = new Set<string>();

  for (const [word, rows] of byWord) {
    const summary = summariseWord(word, rows);
    const covering = input.mappings.filter((mapping) =>
      mappingMatchesWord(word, mapping),
    );
    if (covering.length > 0) {
      alreadyMapped.push({ word: summary, mappings: covering });
      for (const mapping of covering) coveredRuleIds.add(mapping.id);
      continue;
    }
    if (summary.count < input.minCount) {
      belowMinCount.push(summary);
      continue;
    }
    suggestions.push(summary);
  }

  const byWordAsc = (
    a: { word: string },
    b: { word: string },
  ): number => a.word.localeCompare(b.word);
  alreadyMapped.sort((a, b) => byWordAsc(a.word, b.word));
  suggestions.sort(byWordAsc);
  belowMinCount.sort(byWordAsc);

  return {
    scanned: input.rows.length,
    noMerchantWord,
    alreadyMapped,
    mappedRuleCount: coveredRuleIds.size,
    suggestions,
    belowMinCount,
  };
}
