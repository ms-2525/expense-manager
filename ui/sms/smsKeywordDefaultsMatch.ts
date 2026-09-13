/** True when keyword list matches app defaults (order-insensitive, case-insensitive). */
export function smsKeywordsMatchDefaults(
  current: readonly string[],
  defaults: readonly string[],
): boolean {
  if (current.length !== defaults.length) return false;
  const norm = (items: readonly string[]) =>
    [...items].map((s) => s.trim().toLowerCase()).sort();
  const a = norm(current);
  const b = norm(defaults);
  return a.every((value, index) => value === b[index]);
}

export function copyDefaultSmsKeywords(defaults: readonly string[]): string[] {
  return [...defaults];
}

export type SmsKeywordResetDiff = {
  /** Current items missing from defaults — will be removed on reset. */
  toRemove: string[];
  /** Default items missing from current — will be added back on reset. */
  toAdd: string[];
};

/**
 * Case-insensitive diff for the reset-to-defaults confirm.
 * Preserves original casing/order; trims before comparing.
 */
export function diffSmsKeywordsForReset(
  current: readonly string[],
  defaults: readonly string[],
): SmsKeywordResetDiff {
  const norm = (s: string) => s.trim().toLowerCase();
  const defaultSet = new Set(defaults.map(norm));
  const currentSet = new Set(current.map(norm));
  return {
    toRemove: current.filter((item) => !defaultSet.has(norm(item))),
    toAdd: defaults.filter((item) => !currentSet.has(norm(item))),
  };
}
