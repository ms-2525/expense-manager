/**
 * Shared account-header balance line: muted "Bal on" + optional date.
 */

export function accountBalanceCaption(lastTxnDateLabel: string | null): {
  prefix: string;
  date: string | null;
} {
  if (lastTxnDateLabel) {
    return { prefix: 'Bal on', date: lastTxnDateLabel };
  }
  return { prefix: 'Bal', date: null };
}
