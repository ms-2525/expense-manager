# Account archive — locked spec

Archive = hide a closed pot. Delete = destroy the account and every touching transaction.

The `is_archived` column already exists. `listAccounts` already omits archived rows. This feature turns the flag on from Edit account and locks new money.

## Manage

- Archive / unarchive only on **Settings → Accounts → Edit account** (Archived switch). New account cannot start archived.
- Save when the switch changed → confirm both ways, then save the whole form.
- Archive confirm: history stays; hidden from pickers and Home live stack; recurring templates on this account pause.
- Unarchive confirm: pot is usable again; templates stay paused.
- Full form stays editable. Delete stays (two-step destroy). Last live account may be archived.

## Closed pot

- Hidden from every new-money picker and from account-wise master pickers (not listed, not greyed).
- No `+`, no SMS header on that account’s hub / month / recent.
- Transaction detail: hide Edit and Copy if **either** account is archived. Strip must **not** say “Tap Edit”.
- Storage / Excel / SMS cannot post onto an archived account.
- Notes stay editable.

## Recurring

Archiving auto-pauses templates that use the account. Unarchive does not resume them.

## Home

- Live stack + live balance / period widgets = active accounts only.
- Collapsed **Archive** at the bottom (Cards pattern) when at least one account is archived. Same account cards. Tap → months hub (browse).

## Settings → Accounts

Live list / A→Z / drag = active only. Collapsed Archive at the end. Tap → Edit account.

## History

- Rows stay on Transactions tab, that account’s ledger, search, Analysis All accounts.
- Search includes archived-account rows by default. Filter: **Hide archived accounts**. Account chips stay live-only.
- Analysis picker does not list archived accounts.
