# 01 — Delete orphaned link-search overlay stack

**What to build:** Remove the unused link-picker overlay path. Form link mode already uses `/transactions/search`; `TransactionLinkSearchOverlay` and `useTransactionLinkSearch` have no app imports. Clean the dead UI/hook and decide whether `searchTransactionsForLink` + `matchesTransactionLinkSearch` stay as a thin storage helper for tests only or get deleted/redirected to the shared search brain.

**Blocked by:** None — can start immediately.

**Status:** ready-for-agent

## Acceptance criteria

- [ ] `TransactionLinkSearchOverlay` deleted (or quarantined with zero production imports — prefer delete).
- [ ] `useTransactionLinkSearch` deleted.
- [ ] No app/ui route or form still depends on the overlay.
- [ ] Link mode on `/transactions/search` still works (browse + link pick).
- [ ] Either: storage `searchTransactionsForLink` removed and tests updated, **or** it remains as a documented thin wrapper used only if something still needs it — no second live UI.
- [ ] Relevant tests / typecheck green.

## Explicit non-goals

- Rewriting the shared `matchesTransactionSearch` filter sheet.
- Changing refund link product rules.
