/**
 * Account archive / unarchive confirm + view-only copy.
 */

export const ARCHIVE_ACCOUNT_CONFIRM = {
  title: 'Archive this account?',
  message:
    'It stays in history and on this account’s ledger. It will leave new-transaction pickers and Home live balances. Recurring templates on this account will pause. You can unarchive later from Settings.',
  confirmLabel: 'Archive',
} as const;

export const UNARCHIVE_ACCOUNT_CONFIRM = {
  title: 'Unarchive this account?',
  message:
    'It will show in pickers and on Home again. Recurring templates stay paused — turn them back on yourself.',
  confirmLabel: 'Unarchive',
} as const;

export const ARCHIVED_ACCOUNT_VIEW_ONLY_HINT =
  'This account is archived · view only';
