# Phase A — implementation plan (local tickets)

**Status:** Tickets aligned with **PRD v4.17** (`PRD/PRD.md`). Core Phase A through **10 / 14–17** shipped (see `docs/IMPLEMENTATION.md`). **Open product:** **12** freemium, **12A** App PIN, **13** deletes/wipe polish; **11** Online deferred (offline-only for now). **As-built:** keep `docs/IMPLEMENTATION.md` updated with every user-visible change (PRD §0.1).

**Canonical product rules:** always win over these tickets if anything drifts. Tickets are implementation slices of the PRD, not a second product.

## Locked decisions (from PRD + owner)

| Decision | Choice |
|----------|--------|
| Ticket size | **14 tickets** (A0–A12 + **A2b** account types) |
| Android testing | Real phone + **Expo Go**, same Wi‑Fi as laptop |
| Git | Simple **`main`** only |
| Tickets on GitHub Issues? | **No** — Markdown files here; sync when you push the repo |
| PRD | `PRD/PRD.md` **v4.17** · module depth **§6.4** |
| As-built inventory | **Single file** `docs/IMPLEMENTATION.md` — update with every shipped screen/option change (§0.1) |
| UI | **§28** canonical; prototype HTML is throwaway; soft semantic footers + **WarningDialog** |
| Font | **Manrope** |
| **Libraries first** | **§5.8 / §19.1 / §28.0** — prefer **existing maintained libraries** over reinventing the wheel. When several packages fit a use case, **compare and pick the best** (Android-first, Expo-friendly, themeable to §28, maintained). Switching libraries for a better product fit is allowed; brittle custom engines are not. Examples already shipped: **`react-native-sortables`** (drag lists), **`react-native-ui-datepicker`** (DateField calendar), **`react-native-keyboard-aware-scroll-view`**. Domain dates: **date-fns** only (no Day.js parallel). Excel: **ExcelJS**. Validation: **Zod**. |
| Online cache | **Full mirror** — no 10 MB / age window (§7.2, §27.17) |
| Online sync | **§7.2.1** — write-through (cloud then cache) on each successful change; full pull on launch / foreground / back-online / login; no timer sync; no offline-edit queue |
| Save honesty | Success only after confirmed write (Offline: SQLite OK; Online: cloud OK then cache) |
| Refund reverse UI | **§10.8.1** — original detail lists linked children (many→one); query only, no reverse column |
| Card payment due | **`payment_due_day` = grace days after statement** (1–45), **not** day-of-month (§9.2b) |
| Display prefs | `date_display_format` + `amount_display_format` on profile; storage stays ISO + minor units; **editable in ticket 08** |
| Settings IA | **§12.10 / §28.7** — root = **groups + tiles** + summary values; edit only **inside** tile detail; no expanded option dumps on root (**08** shell; **04/03b/06/13** add tiles) |
| Tab bar | **Home · Settings** only (§12.10 / §28.2). **No** Accounts tab. Future: **CC Tracker**. Accounts manage = **Settings → Masters → Accounts** |
| Subcategories | **Category-specific** (§12.7) — parent `category_id`; pickers filtered by selected category (**04** manage, **05** form, **09** import) |
| Form chrome | **§28.4–28.5** — side-well Date/Icon; label helpers in brackets; footer soft wells: Cancel (`warning`) · Delete (`danger`) · Save (`success`) — **not** neon solid fills |
| Confirms | **`WarningDialog`** for quantified destructive paths; multi-step delete swaps copy |
| DateField | **§28.4** — library sheet (`react-native-ui-datepicker`); toolbar Cancel · **Select date** · Today; **Today** jumps month only; **tap day** commits + closes; ISO storage; optional weekday in-field |
| Select / Toggle | **SelectField** for single-select (account type on form); **Toggle** for booleans; overflow pills still for **tags** multi-select (§28.6) |
| Amount entry | **§9.2c / §28.6** — product rule: calculator screen; **today** AmountField is inline keyboard; ship calculator before txn forms (**05**) |
| Account types | **CRUD** (Option C): table `account_types`; **name = natural key**; delete → accounts type **null/blank**; card behaviour via `is_credit_card` flag (**03b**) |
| List order | **§12.9** — `sort_order` on types, accounts, categories, subcategories, modes, tags, payees; manage **A→Z** / **Z→A** one-shot + **drag** (library); pickers follow saved order |
| Overflow pills | **§28.6** — tags/multi-select: as many as fit + **…** full chooser; order = **`sort_order`**. Account **type** on form = **SelectField**, not pills |
| Account / master icons | **Unified emoji** (`EmojiIconField` + `ui/emoji`); tags name-only |
| Starter seeds | Locked in `storage/local/masterSeeds.ts` (§27.16) — emoji |
| Domain seams | `domain/money`, `domain/dates`, `domain/listOrder`, `domain/masters`; **05 deepens money running balance + calculator** (prep note); recurring/freemium later |
| Stack | Expo RN, TypeScript, expo-sqlite, Supabase, Zod, date-fns, ExcelJS, TanStack Query, NativeWind (§6.2) + feature libs as chosen under library-first |
| Schema inventory | **§27 = 13 tables** (incl. `account_types`). Baseline from **02** may lack types/`sort_order` on masters — **03b** / **04** own those migrations |

## Ticket order (blocking graph)

```
01 Shell + mode + theme                    [done]
 └─ 02 DB schema + money helpers           [done]  (baseline; 04 adds master sort_order)
      └─ 03 Accounts                       [done]  (DateField lib; form chrome; Settings→Accounts)
           ├─ 03b Account types CRUD + SelectField + list order + Settings tile  [done]
           └─ 04 Masters (Global) + Others + list order + Settings tiles  [done]
                └─ 04a Icon write boundary + simple master storage DRY  [done]
                     ├─ 04b Shared manage UI (tags / payees / payment modes)  [done]
                     │    └─ 04c Subcategories reuse shared primitives  [done]
                     └─ 04d Unique-error honesty + settings load feedback  [done]
                          └─ 05 Transactions + balances + transfers  [done]
                               |    [amount calculator · category-specific sub · overflow tags]
                               ├─ 05a Transaction form layout + master gears  [done]
                               ├─ 05b Account ledger Option E + unified scroll  [done — owner]
                               ├─ 06 Scope Individual (Settings Master-scope tile)  [done]
                               ├─ 07 Refund link + reverse + reconcile  [done]
                               ├─ 08 Home period + stats + Settings hub  [done]
                               │    └─ 08a Transaction search + filters (shared; Home + ledger + link picker)  [done]
                               ├─ 09 Excel import/export          [done]
                               ├─ 10 Recurring + catch-up         [done]
                               ├─ 14–17 SMS / backup / attachments / Excel masters  [done]
                               ├─ 12 Freemium (unlock code)       ← ready
                               ├─ 12A App PIN (4-digit)           ← ready (prototype `prototype/app-pin/`)
                               └─ 13 Deletes + local wipe polish  [PIN removed → 12A; cloud wipe waits on 11]
                                    └─ 11 Online auth + sync       [deferred — offline-only for now]
```

Work the **frontier**: **12A** PIN and/or **12** freemium next.

### Maintainability pack (04a–04d)

From `/clean-maintainable-code` audit — prefactor **before** transactions so 05 does not multiply master clones.

| Ticket | Role |
|--------|------|
| **04a** | Icon normalize at storage write; DRY tags/payees/modes storage |
| **04b** | Shared Settings manage UI for tags / payees / payment modes |
| **04c** | Subcategories use shared list/editor primitives |
| **04d** | Tight unique-error detection; settings load/save honesty |

**After 05 (not separate tickets — folded in):** Home split → **08**; Alert / styling / optional typed errors / oversized chrome → **13**. Feature hooks emerge while writing **05** (do not invent a global hook layer first).

## Files ↔ PRD slices

| File | PRD | Title | Status | v4.13 highlights |
|------|-----|--------|--------|------------------|
| [issues/01-app-shell-mode-theme.md](issues/01-app-shell-mode-theme.md) | A0 | App shell + mode + theme | implemented | Tab allowlist Home·Settings; library-first shell |
| [issues/02-database-money-helpers.md](issues/02-database-money-helpers.md) | A1 | Schema + money helpers | implemented | 13-table deltas → 03b/04; no float money |
| [issues/03-accounts-end-to-end.md](issues/03-accounts-end-to-end.md) | A2 | Accounts + form chrome | implemented | DateField lib UX; Cancel yellow; Accounts under Settings |
| [issues/03b-account-types-crud.md](issues/03b-account-types-crud.md) | A2b | Account types + order | implemented | SelectField type; sortables drag; Settings tile |
| [issues/04-masters-global-others.md](issues/04-masters-global-others.md) | A3 | Masters Global + Others | implemented | Library drag; tiles; category-specific subs; sort_order; ManageListToolbar + denseSortUpdate reuse |
| [issues/04a-master-icon-boundary-storage-dry.md](issues/04a-master-icon-boundary-storage-dry.md) | — | Prefactor: icon boundary + simple master storage DRY | implemented | Before 05; tags/payees/modes shared storage path |
| [issues/04b-shared-master-manage-ui.md](issues/04b-shared-master-manage-ui.md) | — | Prefactor: shared manage UI (tags/payees/modes) | implemented | Blocked by 04a |
| [issues/04c-subcategories-shared-primitives.md](issues/04c-subcategories-shared-primitives.md) | — | Prefactor: subcategories shared primitives | implemented | Blocked by 04b |
| [issues/04d-unique-errors-settings-load.md](issues/04d-unique-errors-settings-load.md) | — | Prefactor: unique errors + settings load honesty | implemented | Blocked by 04a; parallel with 04b/c |
| [issues/05-transactions-balances-transfers.md](issues/05-transactions-balances-transfers.md) | A4 | Transactions + balances + transfers | implemented | Calculator; running balance; ledger; T-ids; form chrome; [prep](issues/05-prep-running-balance-and-seams.md) |
| [issues/05a-transaction-form-layout-master-gears.md](issues/05a-transaction-form-layout-master-gears.md) | A4 UX | Transaction form layout + master gears | implemented | Option A layout; stronger tint; Category·Sub / From·To boxes; tags button; FieldLabel gears → Settings; draft preserved |
| [issues/05b-account-ledger-option-e.md](issues/05b-account-ledger-option-e.md) | A4 UX | Account ledger Option E + unified scroll | implemented *(owner)* | Split-ledger rows; scroll-away chrome; scroll-to-top — shipped by owner |
| [issues/06-master-scope-individual.md](issues/06-master-scope-individual.md) | A5 | Scope Individual | implemented | **Six** switches (incl. cashback); **Option A** manage (tile→account→list); conversions + form resolution |
| [issues/07-refund-link-reconcile.md](issues/07-refund-link-reconcile.md) | A6 | Refund link + reverse UI + reconcile | implemented | Detail screen; search link; reconcile toggle; Add refund shortcut |
| [issues/08-home-period-stats.md](issues/08-home-period-stats.md) | A7 | Home + Settings hub + display prefs | implemented | Period + stats + Transactions tab + currency/FY; search host wires to **08a** |
| [issues/08a-transaction-search-filter.md](issues/08a-transaction-search-filter.md) | A7 UX | Shared transaction search + filters | implemented | Fuzzy notes+T-id; full filter sheet (link both sides, reco ✓/✕); account always on + ledger pre-select; form link picker |
| [issues/09-excel-import-export.md](issues/09-excel-import-export.md) | A8 | Excel | implemented | + masters via **17** |
| [issues/10-recurring-catch-up.md](issues/10-recurring-catch-up.md) | A9 | Recurring | shipped | Catch-up modal; freemium stub → **12** |
| [issues/11-online-auth-cache-one-device.md](issues/11-online-auth-cache-one-device.md) | A10 | Online + §7.2.1 sync | deferred | Offline-only launch; not blocking **12** / **12A** |
| [issues/12-freemium-create-limits.md](issues/12-freemium-create-limits.md) | A11 | Freemium | ready-for-agent | Cap 100 rows; unlock code `unlock`; no RevenueCat yet |
| [issues/12a-app-pin.md](issues/12a-app-pin.md) | — | App PIN | implemented | 4-digit; lock every foreground; forgot → wipe; `prototype/app-pin/` |
| [issues/13-deletes-pin-polish.md](issues/13-deletes-pin-polish.md) | A12 | Deletes + wipe polish | ready-for-agent | PIN owned by **12A**; cloud wipe waits on **11** |
| [issues/14-sms-helper.md](issues/14-sms-helper.md) | SMS | SMS Helper | implemented | Android; see `docs/IMPLEMENTATION.md` §5.20 |
| [issues/15-full-backup-restore.md](issues/15-full-backup-restore.md) | — | Full backup + restore | implemented | `.embackup` |
| [issues/16-transaction-attachments.md](issues/16-transaction-attachments.md) | Attachments | Transaction attachments | implemented | A01–A07 done |
| [issues/17-excel-masters-import-export.md](issues/17-excel-masters-import-export.md) | — | Excel masters | implemented | Import masters + export Include masters |
| [issues/18-analysis-hub.md](issues/18-analysis-hub.md) | C | Analysis tab + reports | ready-for-agent | Overview + gallery; cat matrix; calendar; compare; `prototype/analysis/` |
| [issues/19-account-notes.md](issues/19-account-notes.md) | — | Account notes | ready-for-agent | Per-account pad + attachments; Settings + months hub entry; `prototype/account-notes/` |

## Seams (testing / modules — PRD §6.3)

Prefer these boundaries; do not put money math in UI:

| Seam | Responsibility |
|------|----------------|
| `domain/money` | Minor units, signed deltas, running balance, amount display format, **amount calculator eval** |
| `domain/dates` | ISO storage; display/parse; statement period; payment grace due examples (**date-fns** only) |
| `domain/masters` | Global/Account-wise resolution, Others, conversions, category↔sub validation |
| `domain/recurring` | Next due, catch-up list, caps |
| `domain/sms` | Keyword gate, parse, fingerprint, duplicate flag, sync window (ticket **14** / `PRD/PRD-sms.md`) |
| `domain/attachments` | Limits, preview kind, freemium mutate policy, missing-file, zip UUID match/reject, filename sort (ticket **16** / `PRD/PRD-attachments.md`) |
| `importExport/excel` | Template, parse, Zod validate, export (**ExcelJS**) |
| `storage/local` | SQLite (Offline truth + Online cache); accounts + **account_types** + masters |
| `storage/cloud` | Supabase auth + Postgres |
| `storage/mode` | Offline vs Online adapter selection |
| `ui/*` | Screens only; call domain/storage; **SelectField**, **DateField**, **OverflowPillRow**, **AmountCalculator**, Settings hub |

**Highest test seams:** domain money/dates/masters/recurring/freemium and Excel validation — not UI internals.

## After each ticket

1. Automated tests for that ticket’s acceptance criteria.
2. Phone + Expo Go smoke checklist on the ticket.
3. Commit with a clear message.
4. When happy → push to GitHub.

## Out of scope for all Phase A tickets

Budgets, attachments, AI/SMS/chat, web UI, multi-device simultaneous edit, offline-edit in Online mode, master Excel import, partial import, investment accounts, multi-currency, Hindi UI, refund toggle (use negative expense), system Transfers category, user-edited running balance, formal period lock, RevenueCat live billing, Offline→Online migration wizard (later).

## Ticket audit notes (v4.13 refresh)

| Gap found | Fix applied |
|-----------|-------------|
| All tickets stamped **PRD v4.11** | Stamped **v4.13** |
| Library-first only implied | Explicit **§5.8 / §19.1 / §28.0** on README + every ticket’s Implementation Decisions |
| DateField / system dialog assumptions | **03** / **05** / chrome notes: locked **react-native-ui-datepicker** UX (Select date · Today jump · day-tap commit) |
| Cancel = red in older chrome notes | Footer: **Cancel yellow (`warning`)** · Delete red · Save green (**§28.4–28.5**) |
| Account type as overflow pills | **SelectField** on account form; pills remain for **tags** (**03b** / **05**) |
| Accounts as bottom tab | **Home · Settings** only; manage via **Settings → Masters → Accounts** |
| Drag lists hand-rolled risk | Prefer **`react-native-sortables`** (or better candidate after compare) for **04** manage lists |
| Excel custom parsers | **09** insists ExcelJS + Zod; no hand-rolled XLSX engine |
| Ticket **02** follow-ups for types/`sort_order` | Still owned by **03b** (done) / **04** (pending) |
| Amount calculator | Still owned by **05** (retrofit accounts) |
| Subcategories category-specific | **04** manage, **05** form, **06** clone, **09** import |
| Online mirror | **11** requires full §27 including `account_types` + `sort_order` |
| Clean-code audit (2026-07-30) | Shared **ManageListToolbar**, **buildDenseSortOrderUpdate**, **sqliteErrors**, pure **buildAccountInput** landed in code. **04** / **05** tickets updated with Agent implementation guides — reuse those helpers; no silent reorder catch; re-read after A→Z; no god screens |
