# Phase A — implementation plan (local tickets)

**Status:** Tickets aligned with **PRD v4.11** (`PRD/PRD.md`) via `/to-tickets` refresh (2026-07-29). Coding **in progress** (**01–03b** implemented). **Next frontier: 04** (masters Global + Others + list order).  

**Canonical product rules:** always win over these tickets if anything drifts. Tickets are implementation slices of the PRD, not a second product.

## Locked decisions (from PRD + owner)

| Decision | Choice |
|----------|--------|
| Ticket size | **14 tickets** (A0–A12 + **A2b** account types) |
| Android testing | Real phone + **Expo Go**, same Wi‑Fi as laptop |
| Git | Simple **`main`** only |
| Tickets on GitHub Issues? | **No** — Markdown files here; sync when you push the repo |
| PRD | `PRD/PRD.md` **v4.11** |
| UI | **§28** canonical; prototype HTML is throwaway |
| Font | **Manrope** |
| Online cache | **Full mirror** — no 10 MB / age window (§7.2, §27.17) |
| Online sync | **§7.2.1** — write-through (cloud then cache) on each successful change; full pull on launch / foreground / back-online / login; no timer sync; no offline-edit queue |
| Save honesty | Success only after confirmed write (Offline: SQLite OK; Online: cloud OK then cache) |
| Refund reverse UI | **§10.8.1** — original detail lists linked children (many→one); query only, no reverse column |
| Card payment due | **`payment_due_day` = grace days after statement** (1–45), **not** day-of-month (§9.2b) |
| Display prefs | `date_display_format` + `amount_display_format` on profile; storage stays ISO + minor units; **editable in ticket 08** |
| Settings IA | **§12.10 / §28.13** — root = **groups + tiles** + summary values; edit only **inside** tile detail; no expanded option dumps on root (**08** shell; **04/03b/06/13** add tiles) |
| Subcategories | **Category-specific** (§12.7) — parent `category_id`; pickers filtered by selected category (**04** manage, **05** form, **09** import) |
| Form chrome | **§28.7–28.8** — side-well Date/Icon, label helpers in brackets, Cancel red / Save green pills |
| Amount entry | **§9.2c / §28.12** — tap amount → calculator; **+ − × ÷**; green tick commit / red cross discard; **signed** finals allowed; decimal-safe in `domain/money` (**05** + retrofit all AmountFields) |
| Account types | **CRUD** (Option C): table `account_types`; **name = natural key**; delete → accounts type **null/blank**; card behaviour via `is_credit_card` flag (**03b**) |
| List order | **§12.9** — `sort_order` on types, accounts, categories, subcategories, modes, tags, payees; manage **A→Z** / **Z→A** one-shot + **drag**; pickers follow saved order |
| Overflow pills | **§28.10** — as many as fit + **…** full chooser; order = **`sort_order`** (types in 03b; tags in 05) |
| Account icons | Optional **emoji** on accounts; masters keep icon **keys** |
| Domain seams | `domain/money` (incl. calculator eval), `domain/dates` (statement period + payment grace), plus masters/recurring/freemium later |
| Stack | Expo RN, TypeScript, expo-sqlite, Supabase, Zod, date-fns, ExcelJS, TanStack Query, NativeWind (§6.2) |
| Schema inventory | **§27 = 13 tables** (incl. `account_types`). Baseline from **02** may lack types/`sort_order` on masters — **03b** / **04** own those migrations |

## Ticket order (blocking graph)

```
01 Shell + mode + theme                    [done]
 └─ 02 DB schema + money helpers           [done]  (baseline; 04 adds master sort_order)
      └─ 03 Accounts                       [done]
           ├─ 03b Account types CRUD + overflow + list order + Settings tile  [done]
           └─ 04 Masters (Global) + Others + list order + Settings tiles  ← frontier
                └─ 05 Transactions + balances + transfers
                     |    [amount calculator · category-specific sub · overflow tags]
                     |    soft-prefer 03b first for OverflowPillRow
                     ├─ 06 Scope Individual (Settings Master-scope tile)
                     ├─ 07 Refund link + reverse + reconcile
                     ├─ 08 Home period + stats + Settings hub shell
                     ├─ 09 Excel import/export
                     └─ 10 Recurring + catch-up
                          └─ 11 Online auth + §7.2.1 sync + one device
                               └─ 12 Freemium
                                    └─ 13 Deletes + PIN + polish  [blocked by 03, 05, 11]
```

Work the **frontier**: prefer **03b** next, or **04** if deferring types.

## Files ↔ PRD slices

| File | PRD | Title | Status | v4.11 highlights |
|------|-----|--------|--------|------------------|
| [issues/01-app-shell-mode-theme.md](issues/01-app-shell-mode-theme.md) | A0 | App shell + mode + theme | implemented | Settings placeholder → hub later |
| [issues/02-database-money-helpers.md](issues/02-database-money-helpers.md) | A1 | Schema + money helpers | implemented | Notes 13-table deltas → 03b/04 |
| [issues/03-accounts-end-to-end.md](issues/03-accounts-end-to-end.md) | A2 | Accounts + form chrome | implemented | Calculator follow-up → 05 |
| [issues/03b-account-types-crud.md](issues/03b-account-types-crud.md) | A2b | Account types + overflow + order | implemented | Settings tile §12.10 |
| [issues/04-masters-global-others.md](issues/04-masters-global-others.md) | A3 | Masters Global + Others | ready-for-agent | Tiles; category-specific subs; sort_order |
| [issues/05-transactions-balances-transfers.md](issues/05-transactions-balances-transfers.md) | A4 | Transactions + balances + transfers | ready-for-agent | Calculator; sub filter; Manage→detail |
| [issues/06-master-scope-individual.md](issues/06-master-scope-individual.md) | A5 | Scope Individual | ready-for-agent | Scope tile drill-in |
| [issues/07-refund-link-reconcile.md](issues/07-refund-link-reconcile.md) | A6 | Refund link + reverse UI + reconcile | ready-for-agent | Reuse 05 chrome/calc |
| [issues/08-home-period-stats.md](issues/08-home-period-stats.md) | A7 | Home + Settings hub + display prefs | ready-for-agent | Groups→tiles→detail shell |
| [issues/09-excel-import-export.md](issues/09-excel-import-export.md) | A8 | Excel | ready-for-agent | Sub must match category |
| [issues/10-recurring-catch-up.md](issues/10-recurring-catch-up.md) | A9 | Recurring | ready-for-agent | Calculator + sub rules |
| [issues/11-online-auth-cache-one-device.md](issues/11-online-auth-cache-one-device.md) | A10 | Online + §7.2.1 sync | ready-for-agent | Full §27 incl. account_types |
| [issues/12-freemium-create-limits.md](issues/12-freemium-create-limits.md) | A11 | Freemium | ready-for-agent | Settings tile not root dump |
| [issues/13-deletes-pin-polish.md](issues/13-deletes-pin-polish.md) | A12 | Deletes + PIN + polish | ready-for-agent | Security/danger tiles; hub polish |

## Seams (testing / modules — PRD §6.3)

Prefer these boundaries; do not put money math in UI:

| Seam | Responsibility |
|------|----------------|
| `domain/money` | Minor units, signed deltas, running balance, amount display format, **amount calculator eval** |
| `domain/dates` | ISO storage; display/parse; statement period; payment grace due examples |
| `domain/masters` | Global/Individual resolution, Others, conversions, category↔sub validation |
| `domain/recurring` | Next due, catch-up list, caps |
| `domain/freemium` | Create counting, limit checks |
| `importExport/excel` | Template, parse, Zod validate, export |
| `storage/local` | SQLite (Offline truth + Online cache); accounts + **account_types** + masters |
| `storage/cloud` | Supabase auth + Postgres |
| `storage/mode` | Offline vs Online adapter selection |
| `ui/*` | Screens only; call domain/storage; **OverflowPillRow**, **AmountCalculator**, Settings hub |

**Highest test seams:** domain money/dates/masters/recurring/freemium and Excel validation — not UI internals.

## After each ticket

1. Automated tests for that ticket’s acceptance criteria.  
2. Phone + Expo Go smoke checklist on the ticket.  
3. Commit with a clear message.  
4. When happy → push to GitHub.

## Out of scope for all Phase A tickets

Budgets, attachments, AI/SMS/chat, web UI, multi-device simultaneous edit, offline-edit in Online mode, master Excel import, partial import, investment accounts, multi-currency, Hindi UI, refund toggle (use negative expense), system Transfers category, user-edited running balance, formal period lock, RevenueCat live billing, Offline→Online migration wizard (later).

## Ticket audit notes (v4.11 refresh)

| Gap found | Fix applied |
|-----------|-------------|
| Several tickets still said **PRD v4.7 / v4.9 / v4.10** | All stamped **v4.11** |
| Ticket **02** said “12 tables” | Documented 13-table inventory + 03b/04 migration ownership |
| Schema missing `account_types` / master `sort_order` in code | Explicit follow-ups on **02**; criteria on **03b** / **04** |
| Settings expanded formats on root | **08** owns hub shell; **04/03b/06/13/12** drill-in tiles |
| Amount calculator | Owned by **05** (retrofit accounts); noted on 03/07/10 |
| Subcategories category-specific | **04** manage, **05** form, **06** clone, **09** import |
| Manage deep-link from forms | **05** → Settings **list detail**, not root dump |
| Online mirror | **11** requires full §27 including `account_types` + `sort_order` |
| Soft dep **05 → 03b** | Documented for OverflowPillRow reuse (not hard block) |
