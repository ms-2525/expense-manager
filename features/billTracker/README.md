# Bill trackers

**Discardable feature.** Almost all code lives under `features/billTracker/`.

## What it does

- Track statement close / due dates for credit cards that are **not** ledger accounts.
- Never appear in Add-transaction dropdowns, Home, Analysis, or the Excel **Accounts** sheet (export uses a separate **Bill Trackers** sheet).
- Settings → Accounts → **Bill trackers** master (name, emoji, billing day, grace).
- Cards hub title-line cycle **All / Accounts / Trackers** (`BillTrackerSourceCycle` on `AppHeader` `titleRight`; selected `FilterChip` well + default chip type, smaller than the Cards title; **Trackers** Intelligence purple; totals, not payment-filtered). Tiles show last + current cycle. Hub list mixes trackers with accounts: last-statement Overdue → Due soon → Paid, then earliest due date. Tracker tiles: purple **BILL** corner fold (ledger cards stay unmarked). Name-row warning triangle uses the same hub rule as ledger cards (`showHubDueSoonWarning` orange / `showHubOverdueWarning` red). Cached credit-card tiles paint while trackers load; tracker load failure does not blank the cards list (`cardsHubPaintGate`). A later credit-card refresh fail keeps last tiles + inline Try again. A cards-query fail with no ledger tiles still keeps loaded tracker tiles + inline Try again. Trackers-only keeps last tracker tiles on tracker fail. Detail and cycle log keep last cycles on refresh fail (`listRefreshPaint`). All-cards picker: tracker rows are a purple well + trailing **Bill** chip (not `Name · Bill`, no card icon). Detail uses the same `CardsCycleCard` as a ledger card (open / unpaid / paid) with Due · Paid · Pending and Statement date · Due date · Fully paid on — no CF / charges / cashback. **Paid** is **—** when there are no payment rows (hub tile too). Hub last box omits Due · Paid · Pending when the statement amount is not entered. Fully paid date comes from covering payments, or the tick day. Turning the tick off does **not** un-pay when payments already cover. Inside a cycle: period-range title; three `groupCardBox` shells — statement amount (calculator confirm auto-saves; in-field X clears), payment subcards (date + amount on one line, same size; tap to edit/delete), then Fully paid toggle (heading **Fully paid** plus a purple ** - date** only while on; stores `paid_ticked_on_iso` on, clears off; green **Toggle** / **Payment** pills show which path paid, both when both). Tracker cycle cards and Cards hub last-due chip use compact **Toggle** / **Payment** / **Tog+Pay**. Paid (maths or tick) washes the canvas income-green. Blank statement never auto-pays from payments; only the toggle.
- Names unique across **all accounts** and **all trackers** (trim, case-insensitive).
- One notes pad per tracker (text + files). Android card-reminder bell also covers trackers.

## Integration points (remove these to discard)

1. `storage/local/schema.ts` — `SCHEMA_VERSION`, `PHASE_A_TABLES`, `getBillTrackerCreateStatements`
2. `storage/local/db.ts` — v29 migrate
3. `storage/local/wipeLocalData.ts` — tracker tables in wipe order
4. `storage/local/accounts.ts` — `assertLedgerNameAvailable` on create/update
5. `storage/local/paintInvalidation.ts` — `notifyBillTrackerBooksChanged`
6. `importExport/fullBackup` — table keys, columns, delete/insert order, restore integrity, summary attachment counts. Attachments zip export/restore (`exportAndSharePresent` / `pickAndImport`) must list `listAllBillTrackerNoteAttachments` — `.embackup` is metadata only.
6b. `importExport/excel` — Include masters ON writes **Bill Trackers** (name, icon, billing day, grace, notes, attachment names). Not on the template; Import masters ignores the sheet. Cycles / payments stay Full backup only.
7. `application/cards/syncCardPaymentReminderSchedule.ts` — import from `@/features/billTracker` (pending + statement jobs)
8. Cards hub `app/(tabs)/cards.tsx` — title-line source cycle + tracker tiles. Cycle log UI is `features/billTracker/ui/BillTrackerCycleLog.tsx` (thin `app/cards/trackers/.../cycle` route). Tracker detail notes: `useBillTrackerNotesEntry` (do not open SQLite in the route).
9. Settings `app/settings/accounts.tsx` doorway + `bill-trackers*` routes
10. Root `_layout.tsx` tracker stack screens
11. All attachments (`parentLabel`, `attachmentParentHref`, `AttachmentsAllScreen`)
12. `docs/IMPLEMENTATION.md` + `AI_LEDGER.md`

## Discard recipe

Delete `features/billTracker/` and `app/cards/trackers/`, then remove each numbered host hook. Drop the five `bill_tracker*` tables (or wipe). Schema version can stay; `CREATE IF NOT EXISTS` is gone once the import is removed.

App / application / All-attachments code should import the **feature barrel** (`@/features/billTracker`), not `storage/notes` or `ui/*` files inside the feature.

## Tables

- `bill_trackers` — master
- `bill_tracker_cycles` — closed statements (amounts + tick)
- `bill_tracker_payments` — payment rows on a cycle
- `bill_tracker_notes` / `bill_tracker_note_attachments` — one pad per tracker

## Out of scope

Credit limit · outstanding · Used/Available · mixing into account dropdowns · rewriting old cycle dates when billing day changes · iOS tray.

Parked Cards-hub cleanup tickets (not a rewrite): `docs/superpowers/specs/2026-08-26-cards-hub-maintainability.md`.
