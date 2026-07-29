# Phase A — implementation plan (local tickets)

**Status:** Tickets rewritten to match **PRD v4.6** (`PRD/PRD.md`). Coding starts only after owner says so (e.g. **“PRD approved, start coding”** / **“start ticket 01”**).

**Canonical product rules:** always win over these tickets if anything drifts. Tickets are implementation slices of the PRD, not a second product.

## Locked decisions (from PRD + owner)

| Decision | Choice |
|----------|--------|
| Ticket size | **13 tickets** (PRD slices A0–A12) |
| Android testing | Real phone + **Expo Go**, same Wi‑Fi as laptop |
| Git | Simple **`main`** only |
| Tickets on GitHub Issues? | **No** — Markdown files here; sync when you push the repo |
| PRD | `PRD/PRD.md` **v4.6** |
| UI | **§28** canonical; prototype HTML is throwaway |
| Font | **Manrope** |
| Online cache | **Full mirror** — no 10 MB / age window (§7.2, §27.17) |
| Online sync | **§7.2.1** — write-through (cloud then cache) on each successful change; full pull on launch / foreground / back-online / login; no timer sync; no offline-edit queue |
| Save honesty | Success only after confirmed write (Offline: SQLite OK; Online: cloud OK then cache) |
| Refund reverse UI | **§10.8.1** — original detail lists linked children (many→one); query only, no reverse column |
| Stack | Expo RN, TypeScript, expo-sqlite, Supabase, Zod, date-fns, ExcelJS, TanStack Query, NativeWind (§6.2) |

## Ticket order (blocking graph)

```
01 Shell + mode + theme
 └─ 02 DB schema + money helpers
      └─ 03 Accounts
           └─ 04 Masters (Global) + Others
                └─ 05 Transactions + balances + transfers
                     ├─ 06 Scope Individual          [blocked by 05]
                     ├─ 07 Refund link + reverse + reconcile  [blocked by 05]
                     ├─ 08 Home period + stats + settings (currency/FY)  [blocked by 05]
                     ├─ 09 Excel import/export       [blocked by 04, 05]
                     └─ 10 Recurring + catch-up      [blocked by 05]
                          └─ 11 Online auth + §7.2.1 sync + one device
                               └─ 12 Freemium              [blocked by 05, 09, 10]
                                    └─ 13 Deletes + PIN + polish  [blocked by 03, 05, 11]
```

Work the **frontier**: next ticket whose blockers are all done. Start with **01**.

## Files ↔ PRD slices

| File | PRD | Title |
|------|-----|--------|
| [issues/01-app-shell-mode-theme.md](issues/01-app-shell-mode-theme.md) | A0 | App shell + mode + theme |
| [issues/02-database-money-helpers.md](issues/02-database-money-helpers.md) | A1 | Schema + money helpers |
| [issues/03-accounts-end-to-end.md](issues/03-accounts-end-to-end.md) | A2 | Accounts |
| [issues/04-masters-global-others.md](issues/04-masters-global-others.md) | A3 | Masters Global + Others |
| [issues/05-transactions-balances-transfers.md](issues/05-transactions-balances-transfers.md) | A4 | Transactions + balances + transfers |
| [issues/06-master-scope-individual.md](issues/06-master-scope-individual.md) | A5 | Scope Individual |
| [issues/07-refund-link-reconcile.md](issues/07-refund-link-reconcile.md) | A6 | Refund link + reverse UI + reconcile |
| [issues/08-home-period-stats.md](issues/08-home-period-stats.md) | A7 | Home + currency/FY settings |
| [issues/09-excel-import-export.md](issues/09-excel-import-export.md) | A8 | Excel |
| [issues/10-recurring-catch-up.md](issues/10-recurring-catch-up.md) | A9 | Recurring |
| [issues/11-online-auth-cache-one-device.md](issues/11-online-auth-cache-one-device.md) | A10 | Online + §7.2.1 sync |
| [issues/12-freemium-create-limits.md](issues/12-freemium-create-limits.md) | A11 | Freemium |
| [issues/13-deletes-pin-polish.md](issues/13-deletes-pin-polish.md) | A12 | Deletes + PIN + polish |

## Seams (testing / modules — PRD §6.3)

Prefer these boundaries; do not put money math in UI:

| Seam | Responsibility |
|------|----------------|
| `domain/money` | Minor units, signed deltas, running balance, sort order |
| `domain/masters` | Global/Individual resolution, Others, conversions |
| `domain/recurring` | Next due, catch-up list, caps |
| `domain/freemium` | Create counting, limit checks |
| `importExport/excel` | Template, parse, Zod validate, export |
| `storage/local` | SQLite (Offline truth + Online cache) |
| `storage/cloud` | Supabase auth + Postgres |
| `storage/mode` | Offline vs Online adapter selection |
| `ui/*` | Screens only; call domain/storage |

**Highest test seams:** domain money/masters/recurring/freemium and Excel validation — not UI internals.

## After each ticket

1. Automated tests for that ticket’s acceptance criteria.  
2. Phone + Expo Go smoke checklist on the ticket.  
3. Commit with a clear message.  
4. When happy → push to GitHub.

## Out of scope for all Phase A tickets

Budgets, attachments, AI/SMS/chat, web UI, multi-device simultaneous edit, offline-edit in Online mode, master Excel import, partial import, investment accounts, multi-currency, Hindi UI, refund toggle (use negative expense), system Transfers category, user-edited running balance, formal period lock, RevenueCat live billing, Offline→Online migration wizard (later).
