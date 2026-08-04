# 12 — Extract transaction form masters hook

**What to build:** New and edit transaction screens load the same master data, profile formats, scope map, and display-id preview — but through one shared hook instead of duplicated focus-effect blocks in each screen.

**Blocked by:** 03 — Move presentation out of domain

**Status:** done

- [x] `useTransactionFormMasters` (or equivalent) loads accounts, scope-aware masters, profile formats, master scope map
- [x] New-transaction screen also gets next display ID from the hook
- [x] `new` and `edit` transaction screens are thin adapters over `TransactionForm`
- [x] Add/edit transaction flows unchanged on device
- [x] `npm test` and `npm run typecheck` pass
