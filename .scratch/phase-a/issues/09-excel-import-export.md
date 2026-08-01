# 09 — Excel template + import wizard + full export

**PRD:** A8 · §14, §15 (hook), Excel stack §6.2 · Settings IA §12.10 / §28.7  
**Blocked by:** 04 — Masters (Global) + Others + Settings CRUD; 05 — Transactions + running balances + transfers; 05b — Account ledger / Global list chrome (preview reuses)  
**Status:** ready-for-agent  
**Canonical:** **PRD v4.17** (+ owner locks in this ticket where noted)  
**UI / flow reference (owner-approved):** `prototype/excel-import-export/` — implement product + screens to match; HTML is throwaway, decisions are not.

## Problem Statement

Users need CA-trustworthy bulk load and backup of transactions: an official template, import that never half-writes the ledger, a clear preview before commit, and a full export they can share on Android. Settings must leave room for a later full-app backup without burying Excel under unrelated Data tiles.

## Solution

Ship **Settings → Backup & Export → Excel**: hub with header **Template**, **Import** wizard (pick → validate → errors or preview → confirm → success), and **Export** summary (display-only, account-wise I/E/T) then system share of a fixed-name `.xlsx`.

Import is all-or-nothing (≤1000 data rows): Zod/domain validate every row before any write; errors show count + examples with column names; preview shows full list in **Global Transactions** chrome (virtualized) with **day-wise E/I/T counts**; commit assigns new display ids, source status **Excel Import**, recalculates balances. Export always includes all transactions (incl. Reconciled); no filters. Freemium remaining-creates: real check if present, else stub for ticket 12.

## User Stories

1. As a user, I want Settings grouped under **Backup & Export**, so that Excel and a future full backup live in one place.
2. As a user, I want an **Excel** tile under that group, so that I can open the hub without a wall of options on root Settings.
3. As a user, I want a muted **Full backup** placeholder in the same group, so that I understand a one-tap everything-restore is coming later (not this ticket).
4. As a user, I want an Excel hub with Import and Export, so that each job is one clear action.
5. As a user, I want **Download template** as a small control next to the Excel title, so that the hub stays uncluttered.
6. As a user, I want an official template (Instructions + Data + sample row), so that I know exact columns and rules.
7. As a user, I want to pick an `.xlsx` with the system document picker, so that I can import files from Drive/Files.
8. As a user, I want validation of every row before any database write, so that a bad row cannot half-break my ledger.
9. As a user, I want a clear validating state, so that I know work is in progress (not a frozen app).
10. As a user, I want the entire file blocked when any row fails, so that import stays all-or-nothing.
11. As a user, I want an error count plus a few examples with **column names** and Excel row numbers, so that I can fix the sheet.
12. As a user, I want to re-pick a fixed file after errors, so that I can retry without hunting for the hub.
13. As a user, I want a preview of grand Income / Expense / Transfer counts, so that I confirm volume before write.
14. As a user, I want preview metadata (file name, date range, new ids on save, source status, no Reconciled on import, balances after insert), so that I understand side effects.
15. As a user, I want to scroll **all** validated rows in preview, so that I can audit the bulk load.
16. As a user, I want that list to look like **Global Transactions** (Option E cards, account pills, day sections), so that preview feels native.
17. As a user, I want each day header to show **date-wise E / I / T counts** (and day total) for the rows that day, so that I can scan volume by day.
18. As a user, I want preview to stay smooth even near 1000 rows, so that the app feels fast and does not crash.
19. As a user, I want to cancel at preview with no write, so that I stay in control.
20. As a user, I want Confirm to insert all rows only after I tap it, so that nothing is committed by accident.
21. As a user, I want success UI only after storage commit succeeds, so that save honesty holds.
22. As a user, I want imported rows to carry source status **Excel Import**, so that I can tell them apart from hand-entered rows.
23. As a user, I want new display ids (`T-######`) assigned on insert, so that import never reuses spreadsheet ids as ledger ids.
24. As a user, I want same-day order to follow file row order, so that bulk loads stay stable without times.
25. As a user, I want masters (accounts, categories, etc.) resolved by existing name only, so that import never invents masters.
26. As a user, I want subcategory validated against the row’s category, so that category-specific rules hold (§12.7).
27. As a user, I want ambiguous regional text dates rejected, so that wrong days never land silently.
28. As a user, I want export of **all** transactions every time, so that backup is complete (no filters or partial export).
29. As a user, I want an export summary screen that is **display only**, so that I see what will leave the device without customisation options.
30. As a user, I want grand Income / Expense / Transfer and total row counts on export, so that I trust the backup size.
31. As a user, I want **per-account** Income / Expense / Transfer (and row) counts on export, so that I see bank/account-wise volume.
32. As a user, I want Reconciled included on export (not accepted/applied on import), so that backup is complete and import stays clean.
33. As a user, I want export to open the system share sheet with the ready `.xlsx`, so that I can send to Drive / WhatsApp / Files.
34. As a user, I want a fixed export file name stamp `YYYY-MM-DD_HH-MM` (24-hour), so that files sort predictably and do not follow Settings date/time format.
35. As a free-tier user (when 12 ships), I want over-limit import blocked entirely, so that freemium limits stay honest.
36. As an Offline user, I want copy that reminds me to export periodically, so that Excel is my safety net.
37. As a user, I want Offline import to write SQLite only after validate + confirm, with success only on confirmed write.
38. As a developer later wiring Online (ticket 11), I want import/export seams that can become cloud-first without rewriting product rules.

## Implementation Decisions

### Settings IA & navigation (owner lock)

- New Settings **section: Backup & Export** (not under **Data**).
- Tiles in that section:
  - **Excel** → Excel hub (this ticket).
  - **Full backup** — muted / later placeholder only (one-tap restore of masters, formats, prefs, everything). **No implementation in 09.**
- Root Settings remains groups + tiles only (§12.10 / §28.7).
- Route shape: stack under settings for hub, import steps, export summary (match app navigation patterns used by other settings tiles).

### UI screens — implement against approved prototype

**Primary reference:** `prototype/excel-import-export/index.html` (+ README). Owner accepted this flow and chrome; ship equivalent RN screens (theme §28, Manrope, existing components).

| Screen | Purpose |
|--------|---------|
| Settings | **Backup & Export** group; Excel tile; Full backup placeholder |
| Excel hub | Header title **Excel** + small **Template** button; body: **Import transactions**, **Export all transactions**; offline backup tip |
| Import · pick | Steps chrome; document picker; file chip; rules; **Validate** (no writes) |
| Import · blocked | Error count + few examples (Excel row + **column name** + message); re-pick / back |
| Import · preview | Ready summary; grand I/E/T; metadata; **full list**; Confirm / Cancel |
| Import · success | After commit only; id range; **Excel Import** status |
| Export summary | Display-only totals + **by account** I/E/T; file name preview; Export → share |

Export share is the **system share sheet**, not a custom product browser. Build progress toast/indicator while the workbook is generated is fine.

### Template

- Official workbook: **Instructions** sheet + **Data** sheet + **one sample row**.
- Headers **exact** PRD §14.5; forbidden columns as PRD (Reconciled, Balance, Id UUID, etc. not on import template).
- Template affordance: **small header button** on Excel hub (not a large third action card).

### Import pipeline

- Cap: **≤ 1000 data rows** (excluding header). Over cap → whole file fails.
- Library-first: **ExcelJS** read; **Zod** at import boundary; domain/master resolution; **no hand-rolled XLSX engine**.
- File I/O: expo-document-picker (+ file-system as needed).
- Flow: pick → validate all → (errors | preview) → user confirm → insert all → recalc balances → success.
- All-or-nothing; **no partial insert**.
- Dates: Excel serial dates + text `YYYY-MM-DD`; reject ambiguous regional text-only dates.
- Masters: name match (trimmed), must already exist in scope rules; **no create-on-import**.
- Subcategory if set must belong to that row’s category (§12.7).
- Cashback **percent** may import; cashback **amount** from file is not authoritative (domain calculates when %).
- Linked Transaction Id if set must exist as `T-######`.
- Assign **new** display ids; **sort_key** / same-day order from **file row order**.
- **Source status: `Excel Import`** (owner lock).  
  - Today’s schema CHECK allows `manual` | `recurring` | `sms`. **Extend** status (or equivalent stored source) so Excel-sourced rows are distinguishable from hand entry.  
  - Align PRD §10 status table / as-built docs when shipping (PRD still said `manual` for Excel; this ticket supersedes for Phase A shipping UI).
- Reconciled: **not** on import (always false / unset on new rows).
- Save honesty: success UI only after Offline SQLite commit succeeds. Online cloud-first path remains ticket **11**.
- Freemium: call freemium remaining-creates if present; else unlimited stub + TODO for **12**. Over limit → block **entire** import.

### Import preview (performance owner lock)

- Show **all** validated rows (user can audit full file).
- **UI chrome = Global Transactions / Option E**: day sections, type rail, account pill (incl. transfer from→to), category/sub, payee/mode/cashback pills, amount; **no running balance** on this list.
- **Day header summary:** date-wise **Expense / Income / Transfer counts** (+ day total count), computed from rows under that day (not static placeholders).
- **Must virtualize** (reuse day-sectioned list used by Global Transactions / ledger — e.g. SectionList path). **Never** mount 1000 non-virtualized full cards (`ScrollView` + map of all rows).
- Grand totals / day counts come from the **validated result model**, not from measuring rendered views.
- Validate/commit may show a spinner; list scroll at ≤1000 must remain usable (same class of performance as Global list).

### Export pipeline

- Always **all** transactions; include **Reconciled**; transaction dates in file as `YYYY-MM-DD`.
- **No customisation:** no date range, account multi-select, type filter, or column toggles on the export screen.
- Export screen is **read-only display**:
  - Grand I / E / T + total rows.
  - **Per account:** row total + Income / Expense / Transfer counts (account-wise “bank” breakdown).
  - Clarify if needed: per-account participation may count a transfer under both accounts; the file still has **one row per transaction**.
- File name scheme (fixed, owner lock):  
  **`Expanager_export_YYYY-MM-DD_HH-MM.xlsx`**  
  - Stamp is wall-clock at export time.  
  - **Always** `YYYY-MM-DD` + **24-hour** `HH-MM`.  
  - **Not** Settings date display format or 12-hour time format.
- Build with ExcelJS → expo-sharing (Android share sheet).
- Optional columns for readability (e.g. running balance) only if PRD allows and they do not break the import template contract.

### Module & seams

- Module ownership: **`importExport/excel`** (parse, validate, template, export workbook). Balances only via domain after insert — never hand-write running balances in Excel code.
- Prefer **few high seams** (ideal: one validate + one commit + one export build):

  1. **`validateImport(workbook | rows, context) → ok | errors`**  
     Pure enough for unit tests: headers, row cap, Zod, master existence, subcategory parent, freemium remaining, linked id. **No DB writes.**

  2. **`commitImport(validatedRows, context) → result`**  
     Transactional insert all, new ids, status Excel Import, same-day order, then domain balance recalc. Failure → no partial ledger.

  3. **`buildExportWorkbook(transactions, …) → file`** + share.  
     Filename stamp helper pure: always fixed scheme above.

- UI wires picker/share only; business rules stay in import/export + domain, not screen components.

## Testing Decisions

- Test **external behavior** at the seams above — not ExcelJS internals or RN list virtualization implementation details.
- **validateImport:** good file passes; bad category / subcategory parent / ambiguous date / over 1000 / freemium over-limit → fail entire set; error payloads include column names; no storage writes on fail.
- **commitImport:** all rows inserted; status Excel Import; ids assigned; same-day order follows file order; balances recalculated; failure path leaves no partial insert (integration or transactional test as repo patterns allow).
- **export filename / stamp:** pure helper — fixed `YYYY-MM-DD_HH-MM`, 24h, independent of profile date/time format.
- **export counts:** pure aggregation of account-wise and grand I/E/T matches fixture set (if exported as domain/helper pure functions).
- Prior art: domain money/date tests; storage transaction tests; ledger period stats / day totals for count aggregation patterns.
- UI: manual Expo Go pass against prototype screens; performance smoke: large-but-≤1000 preview scroll without freeze/crash.

## What to build (demoable)

1. Settings **Backup & Export** section + **Excel** tile (+ Full backup placeholder).
2. Excel hub: header **Template**, Import, Export.
3. Import wizard: pick → validate → errors | preview (global list chrome + day counts) → confirm → success (**Excel Import**).
4. Export summary (account-wise I/E/T) → share with fixed file name.
5. `importExport/excel` + tests at validate/commit/export-name seams.
6. Update `docs/IMPLEMENTATION.md` for shipped screens.

## Acceptance criteria

- [ ] Settings: **Backup & Export** group; **Excel** tile; **Full backup** later placeholder only
- [ ] Excel hub matches prototype structure: **Template** header control; Import + Export actions
- [ ] Template downloadable (Instructions + Data + sample row); headers exact §14.5
- [ ] Import wizard steps; ≤1000 data rows; validate all before write
- [ ] Any validation error blocks entire file; count + few examples with **column names**
- [ ] Preview: grand I/E/T + metadata + **full** list in **Global Transactions** chrome
- [ ] Preview day headers: **date-wise E / I / T counts** (+ day total) from that day’s rows
- [ ] Preview list **virtualized**; usable at ≤1000 rows (no non-virtualized map of all rows)
- [ ] Confirm → insert all; new T-ids; same-day file row order; balances recalc
- [ ] Source status **Excel Import** (schema/status extended as needed)
- [ ] Success UI only after storage commit succeeds
- [ ] Masters by name only; subcategory must belong to category; no create-on-import
- [ ] Export: all txs + Reconciled; dates YYYY-MM-DD in file
- [ ] Export screen: **display only** grand + **per-account** I/E/T; no filters/options
- [ ] Export file name `Expanager_export_YYYY-MM-DD_HH-MM.xlsx` (24h stamp; not Settings format)
- [ ] Android system share sheet with built file
- [ ] Freemium over-limit: stub or real block for ticket 12
- [ ] Excel via **ExcelJS** + Zod — no hand-rolled XLSX engine
- [ ] `docs/IMPLEMENTATION.md` updated

## Out of Scope

- Master bulk import / export of masters  
- Partial import / “import only good rows”  
- Full app backup / restore (placeholder tile only)  
- Live freemium paywall UI (ticket 12)  
- Online cloud-first import path (ticket 11)  
- Export customisation (date range, account filter, column picker)  
- Changing user’s Settings date/time format to drive export **file name** stamp  

## Further Notes

- Offline tip copy on hub/settings: export periodically; Excel is the safety net until Full backup exists.
- Prototype path for implementers: `prototype/excel-import-export/` — product + UI source of truth for this ticket; do not invent alternate IA without owner change.
- PRD §14.3 import wizard remains the product workflow; this ticket adds owner IA (Backup & Export), preview list parity with Global Transactions, day-wise counts, export summary screen, fixed export filename, and **Excel Import** status.
- Canonical PRD: **v4.17**; where this ticket and older PRD wording conflict on status (`manual` vs **Excel Import**) or Settings placement, **this ticket + owner prototype win for shipping 09**, then fold into PRD/as-built.
