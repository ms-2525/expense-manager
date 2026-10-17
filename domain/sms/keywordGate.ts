/** ASCII letters, digits, underscore — used as word-boundary neighbors. */
const WORD_CHAR = /[a-z0-9_]/i;

/** ASCII letter, digit, or underscore. Empty is not a word character. */
export function isSmsWordChar(ch: string | undefined): boolean {
  if (!ch) return false;
  return WORD_CHAR.test(ch);
}

function isBoundaryBefore(body: string, index: number): boolean {
  if (index === 0) return true;
  return !isSmsWordChar(body[index - 1]);
}

function isBoundaryAfter(body: string, start: number, length: number): boolean {
  const after = start + length;
  if (after >= body.length) return true;
  return !isSmsWordChar(body[after]);
}

/**
 * Case-insensitive whole-word / adjacent-phrase match for keyword chips.
 * Multi-word keywords require words to appear adjacent (whitespace between).
 */
export function findKeywordIndices(body: string, keyword: string): number[] {
  const trimmed = keyword.trim();
  if (!trimmed) return [];

  const lowerBody = body.toLowerCase();
  const lowerKeyword = trimmed.toLowerCase();
  const indices: number[] = [];

  if (lowerKeyword.includes(' ')) {
    const parts = lowerKeyword.split(/\s+/).filter(Boolean);
    if (parts.length === 0) return [];

    let searchFrom = 0;
    while (searchFrom < lowerBody.length) {
      const firstIdx = lowerBody.indexOf(parts[0], searchFrom);
      if (firstIdx < 0) break;

      if (!isBoundaryBefore(body, firstIdx)) {
        searchFrom = firstIdx + 1;
        continue;
      }

      let pos = firstIdx + parts[0].length;
      let matched = true;
      for (let i = 1; i < parts.length; i++) {
        while (pos < body.length && /\s/.test(body[pos])) pos += 1;
        if (lowerBody.slice(pos, pos + parts[i].length) !== parts[i]) {
          matched = false;
          break;
        }
        pos += parts[i].length;
      }

      const span = pos - firstIdx;
      if (matched && isBoundaryAfter(body, firstIdx, span)) {
        indices.push(firstIdx);
      }
      searchFrom = firstIdx + 1;
    }
    return indices;
  }

  let searchFrom = 0;
  while (searchFrom < lowerBody.length) {
    const idx = lowerBody.indexOf(lowerKeyword, searchFrom);
    if (idx < 0) break;
    if (
      isBoundaryBefore(body, idx) &&
      isBoundaryAfter(body, idx, trimmed.length)
    ) {
      indices.push(idx);
    }
    searchFrom = idx + 1;
  }
  return indices;
}

export function bodyContainsKeyword(body: string, keyword: string): boolean {
  return findKeywordIndices(body, keyword).length > 0;
}

export function bodyMatchesAnyKeyword(
  body: string,
  keywords: readonly string[],
): boolean {
  return keywords.some((kw) => bodyContainsKeyword(body, kw));
}

export type TypeGuessResult =
  | { kind: 'expense' }
  | { kind: 'income' }
  | { kind: 'none' };

/**
 * Expense/income keyword gate — expense wins when both match (PRD §6.1).
 */
export function classifySmsType(
  body: string,
  expenseKeywords: readonly string[],
  incomeKeywords: readonly string[],
): TypeGuessResult {
  const hasExpense = bodyMatchesAnyKeyword(body, expenseKeywords);
  const hasIncome = bodyMatchesAnyKeyword(body, incomeKeywords);
  if (hasExpense) return { kind: 'expense' };
  if (hasIncome) return { kind: 'income' };
  return { kind: 'none' };
}
