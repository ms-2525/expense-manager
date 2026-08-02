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
