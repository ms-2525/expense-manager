/**
 * Display label for All-attachments “linked to” column (txn id or account notes).
 */

export type AttachmentParentKind =
  | 'transaction'
  | 'account_note'
  | 'bill_tracker_note';

/**
 * Ticket 19: note rows show “Account notes · {account name}”, not a T-id.
 * Transactions keep their display id (or em dash when missing).
 */
export function attachmentParentLabel(
  kind: AttachmentParentKind,
  linkedName: string | null | undefined,
): string {
  const name = (linkedName ?? '').trim();
  if (kind === 'account_note') {
    return `Account notes · ${name.length > 0 ? name : 'Account'}`;
  }
  if (kind === 'bill_tracker_note') {
    return `Card tracker · ${name.length > 0 ? name : 'Tracker'}`;
  }
  return name.length > 0 ? name : '—';
}
