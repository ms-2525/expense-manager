/**
 * Confirm copy for bulk cashback apply — same WarningDialog as other writes.
 */

export function cashbackApplySelectedCountLabel(n: number): string {
  if (n <= 0) return 'None selected';
  return n === 1 ? '1 selected' : `${n} selected`;
}

export function cashbackApplySaveLabel(selectedCount: number): string {
  if (selectedCount <= 0) return 'Apply';
  return `Apply · ${selectedCount}`;
}

export function cashbackApplyDockHint(
  reason: 'no_account' | 'no_rates' | 'no_rate' | 'no_selection' | null,
): string | null {
  if (reason === 'no_account') {
    return 'Pick one account in Filters — each card has its own cashback % list.';
  }
  if (reason === 'no_rates') {
    return 'This account has no cashback rates yet. Add them in Settings.';
  }
  return null;
}

export function cashbackApplyConfirmCopy(args: {
  percentLabel: string;
  selectedCount: number;
  overwriteCount: number;
}): {
  title: string;
  message: string;
  details: { label: string; value: string }[];
  footnote: string;
} {
  const spendWord = args.selectedCount === 1 ? 'spend' : 'spends';
  return {
    title: `Apply ${args.percentLabel} cashback?`,
    message:
      'This writes the rate onto each selected spend — the same Cashback % field as Edit.',
    details: [
      { label: 'Rate', value: args.percentLabel },
      {
        label: 'Transactions',
        value: `${args.selectedCount} ${spendWord}`,
      },
    ],
    footnote:
      args.overwriteCount > 0
        ? `${args.overwriteCount} of these already have a different %. Those will change.`
        : 'Earn ₹ on the Cashback report updates from these rates.',
  };
}
