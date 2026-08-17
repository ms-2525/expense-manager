/**
 * Copy for catch-up Accept all / Cancel all confirm (WarningDialog).
 * SMS inbox uses the same Keep / batch-action shape via SmsCancelAllDialog.
 */

export type CatchUpBatchKind = 'accept' | 'cancel';

export type CatchUpBatchConfirmCopy = {
  title: string;
  message: string;
  details: ReadonlyArray<{ label: string; value: string }>;
  footnote: string;
  confirmLabel: string;
  confirmDestructive: boolean;
};

export function catchUpBatchConfirmCopy(
  kind: CatchUpBatchKind,
  pendingCount: number,
  templateCount: number,
): CatchUpBatchConfirmCopy {
  const details = [
    { label: 'Pending', value: String(pendingCount) },
    { label: 'Templates', value: String(templateCount) },
  ];

  if (kind === 'accept') {
    return {
      title: 'Accept all pending items?',
      message:
        'Each item becomes a recurring ledger transaction on its scheduled date.',
      details,
      footnote:
        'This writes the ledger now. Back without confirming still defers with no write.',
      confirmLabel: 'Accept all',
      confirmDestructive: false,
    };
  }

  return {
    title: 'Cancel all pending items?',
    message:
      'Each scheduled date is skipped permanently and will not return to this list.',
    details,
    footnote:
      'Skip is saved on the template. Back without confirming still defers with no write.',
    confirmLabel: 'Cancel all',
    confirmDestructive: true,
  };
}

/** Light confirm before a single catch-up row Cancel (not reversible like SMS). */
export function catchUpRowCancelCopy(options?: {
  dateLabel?: string;
  templateName?: string | null;
}): CatchUpBatchConfirmCopy {
  const details: Array<{ label: string; value: string }> = [];
  if (options?.dateLabel) {
    details.push({ label: 'Date', value: options.dateLabel });
  }
  if (options?.templateName) {
    details.push({ label: 'Template', value: options.templateName });
  }
  return {
    title: 'Skip this date?',
    message: 'Skip this date — it will not return.',
    details,
    footnote:
      'Skip is saved on the template. Keep leaves this row pending.',
    confirmLabel: 'Skip',
    confirmDestructive: true,
  };
}
