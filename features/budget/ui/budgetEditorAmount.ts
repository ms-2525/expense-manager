/**
 * Add/Edit amount field → integer paise.
 * Calculator confirm uses Settings grouping (`5,000.00`); parseAmountToMinor
 * strips commas. Bare displayToMinor rejects that string.
 */

import {
  parseAmountToMinor,
  type AmountDisplayFormat,
} from '@/domain/money';

export function budgetEditorAmountMinor(
  amountText: string,
  amountFormat: AmountDisplayFormat,
): number {
  try {
    return parseAmountToMinor(amountText, amountFormat);
  } catch {
    return 0;
  }
}
