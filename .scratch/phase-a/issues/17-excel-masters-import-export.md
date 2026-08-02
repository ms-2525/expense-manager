# 17 — Excel masters import/export + export Data columns (PRD §14 v4.22)

**PRD:** A8 · §14 (canonical product lock v4.22) · freemium hook §15 · stack ExcelJS/Zod §6.2  
**Blocked by:** 09 — Excel template + transaction import/export (shipped); 04/06 — masters + scope; 05 — transactions + balances  
**Status:** implemented  
**Canonical:** **PRD v4.22 §14**  
**UI / flow reference:** `prototype/excel-masters/` (throwaway HTML; decisions are not)  
**Format samples:** `docs/samples/ExpenseManager-excel-template-v4.21.xlsx` (Export?/Import? legend rows); import-ready twin; in-app Download template = headers on row 1 only  
**Product name:** **Expense Manager** only — never “Expanager” in UI, filenames, or workbook creator  

## Problem Statement

Users can bulk-load **transactions** from Excel and export the ledger, but they cannot seed or back up **global masters** (categories, subcategories, payment modes, tags, payees, cashback rates) through Excel without Full backup. Transaction export also lacked CA-useful columns (time, running balances, SMS text, attachment names/size, timestamps). The Excel hub still reads as “transactions only,” and **Import masters** has no full wizard UI even though product rules and seams are locked.

## Solution

Finish Settings → Data → Backup & Restore → **Excel** to match PRD §14:

1. **Hub** — Download template (multi-sheet, Expense Manager branding); three actions: **Import transactions**, **Import masters**, **Export**.  
2. **Import transactions** — **Transactions** sheet only; all-or-nothing; masters by existing name only.  
3. **Import masters** — master sheets only; create-missing; separate **Icon** column; duplicates collapsed; other errors block all masters.  
4. **Export** — all transactions with full Data columns (§14.4.1); toggle **Include masters** default **off**; when on, global master sheets with Icon where schema allows; Account-wise types empty + inform.  

## User Stories

1. As a user, I want the Excel hub to say masters can be imported and exported (not “transactions only”), so that I understand the full Excel path.  
2. As a user, I want **Download template** to give one multi-sheet file (Instructions + masters + Data), so that I know official columns including Icon.  
3. As a user, I want template and export files branded **Expense Manager**, so that no other product name appears.  
4. As a user, I want **Import transactions** to only read the **Data** sheet, so that master sheets in the same file do not interfere.  
5. As a user, I want one bad transaction row to block the entire transaction import, so that the ledger never half-writes.  
6. As a user, I want **Import masters** as its own hub action, so that I can seed lists without importing transactions.  
7. As a user, I want Import masters to only read the six master sheets, so that Data and random sheets are ignored.  
8. As a user, I want create-missing masters only, so that existing names (including system Others) are never overwritten or deleted.  
9. As a user, I want **Icon** as its own column on Categories, Subcategories, Payment Modes, and Payees, so that emoji is never stuffed into Name.  
10. As a user, I want Icons applied only when a master is **created**, so that re-import does not silently change icons.  
11. As a user, I want Tags and Cashback Rates sheets without Icon, so that the template matches what the app stores.  
12. As a user, I want Subcategories to require Category Kind + Category + Name (+ Icon), so that parent linkage is unambiguous.  
13. As a user, I want duplicate master identities in one sheet collapsed to uniques, so that messy sheets still import.  
14. As a user, I want any other master validation error to import **no** masters, so that lists stay consistent.  
15. As a user, I want Account-wise types with data rows on import to fail clearly, so that I know to switch to Global or use Full backup.  
16. As a user, I want masters-only files to work (no Data required), so that I can seed lists alone.  
17. As a user, I want ≤100 rows per master sheet and ≤1000 Data rows, so that large files fail with a clear cap.  
18. As a user, I want Import masters preview to show create counts only, so that I can confirm before write.  
19. As a user, I want Import masters success to show created counts, so that I know what was added.  
20. As a user, I want Export to always include every transaction, so that backup is complete.  
21. As a user, I want export **Transaction Id** (`T-######`), so that I can match rows to the app.  
22. As a user, I want export **Time**, so that timed rows are not date-only.  
23. As a user, I want **Outflow Running Balance** and **Inflow Running Balance**, so that account balances after each row are visible in the sheet.  
24. As a user, I want export **Tags** as `Tag1, Tag2`, so that multi-tags are spreadsheet-friendly.  
25. As a user, I want **Cashback Amount** calculated on export, so that I see money, not only percent.  
26. As a user, I want **Reconciled**, **Status**, and **SMS Text** on export, so that backup includes markers and SMS evidence text.  
27. As a user, I want **Attachments** filenames comma-separated and **Attachment Size (MB)** as total size with two decimals (e.g. `0.22`), so that I know evidence without embedding file bytes.  
28. As a user, I want **Created At** and **Updated At** on export, so that I have audit timestamps.  
29. As a user, I want **Include masters** off by default on Export, so that slim transaction backups stay one toggle away.  
30. As a user, I want Include masters on to write the same master headers as the template (with Icon), so that re-import is possible after create-missing rules.  
31. As a user, I want Account-wise master types to export empty sheets with a clear tip, so that I am not misled by missing rows.  
32. As a user, I want freemium to count only transaction Data rows, so that master creates do not burn free-tier creates.  
33. As a user, I want unknown sheet names ignored, so that extra tabs never break import.  
34. As a developer, I want one Excel module boundary for validate/commit/export masters and transactions, so that UI stays thin.  
35. As a developer, I want IMPLEMENTATION.md updated when this ships, so that as-built matches PRD §0.1.  

## Implementation Decisions

### Product locks (from grilling + PRD §14)

- Product name **Expense Manager** only (template filename `ExpenseManager_import_template.xlsx`; export stamp `all_transactions_export_YYYY-MM-DD_HH-MM.xlsx`; workbook creator Expense Manager).  
- Two import entry points; one export file; one Download template.  
- Global masters only in Excel; Account-wise: empty export sheet + tip; import with data rows → fail that masters import.  
- Create-missing only; duplicates → uniques; Icon separate column; Tags/Cashback no Icon.  
- Export Data columns exactly PRD §14.4.1; multi-value lists `a, b`; Attachment Size (MB) = sum of all attachment bytes on that transaction / 1024², two decimals.  
- Running balances recalculated with the same domain engine as account ledger (outflow and inflow sides).  
- Documented sample may include Export?/Import? legend rows for humans; **in-app template and real import** require headers on **row 1** (no legend).  

### Seams to test / extend (preferred: existing module)

**Primary seam (keep one):** Excel import/export module — validate (no writes) → preview model → commit; export load → build workbook → share.

| Seam | Role |
|------|------|
| Transaction validate / commit | Already shipped; only sheet **Transactions**; do not create masters |
| Master validate / commit | Create-missing candidates; Icon on create; all-or-nothing masters unit |
| Export load + build workbook | Full Data columns; optional master sheets when toggle on |
| Template builder | Multi-sheet import-ready workbook |
| UI hub + wizards | Thin: picker, steps, counts, share |

Do **not** invent a second Excel stack or put money/master rules in screens.

### As-built vs remaining (for the agent)

**Likely already in code (verify, do not rewrite if correct):** export Data columns; Include masters toggle + master sheets with Icon; multi-sheet template builder; master validate/commit seams; Expense Manager template naming.

**Must finish for this ticket:**

1. Excel **hub** — three cards (Import transactions, Import masters, Export); intro copy per §14; Download template multi-sheet.  
2. **Import masters** full wizard UI (pick → validate → errors | preview counts → confirm → success) matching prototype chrome.  
3. Wire master validate/commit into that wizard; load scopes + existing identities for create-missing.  
4. Transaction import copy: Data only; other sheets ignored.  
5. Export summary copy aligned with full columns + masters toggle behaviour.  
6. Tests for master import (Icon create, skip existing, Account-wise fail, caps) and export list/MB formatting if not already green.  
7. Update `docs/IMPLEMENTATION.md` §5.4a / status matrix when done.  

### UI

- Match shipped Excel screens, Toggle, Soft footer buttons, WarningDialog patterns (`docs/UI.md`).  
- Prototype: `prototype/excel-masters/` for flow only.  

### Schema

- No schema change required (icons already on masters that support them; tags/cashback have no icon).  

## Testing Decisions

- Test **external behaviour** at the Excel module boundary: given workbook-like sheet models + master context → validate result; commit creates expected rows; export maps produce correct cells.  
- Do **not** assert internal helper names or SQLite SQL text.  
- Prior art: transaction import validate/commit tests; export workbook list/MB tests; master import icon tests if present.  
- UI: smoke that routes open and toggle/share paths call seams (optional thin); heavy logic stays unit-tested off-device.  

## Out of Scope

- Full backup / restore (ticket 15)  
- Attachment file **bytes** inside xlsx (names + size only)  
- Account **types** / scope conversion from Excel; **importing** Accounts via Excel (Accounts sheet is **export-only** when Include masters is ON)  
- Updating or deleting masters via Excel  
- Partial transaction import  
- Online/cloud-first import (ticket 11)  
- Real freemium paywall (ticket 12; keep stub if unlimited)  
- Renaming historical reference image files on disk  

## Further Notes

- PRD §14 is the product authority; this ticket closes the gap between partial code and user-visible complete Excel.  
- Freemium: master creates do not count; Data row count does.  
- After ship: hub must not claim “transactions only.”  

---

## Acceptance criteria

- [x] Excel hub shows **Import transactions**, **Import masters**, and **Export**, with accurate intro and **Download template** multi-sheet (Expense Manager naming).  
- [x] Import transactions: sheet **Transactions** only; all-or-nothing; unknown/master sheets ignored.  
- [x] Import masters wizard: pick → validate → errors or preview counts → confirm → success; create-missing only; Icon on create; Tags/Cashback without Icon; Account-wise data rows fail whole masters import with clear copy.  
- [x] Export always all transactions with PRD §14.4.1 columns (Transaction Id, Time, running balances, Tags `a, b`, Cashback Amount, Reconciled, Status, SMS Text, Attachments, Attachment Size MB two decimals, Created/Updated).  
- [x] Export **Include masters** default **off**; when on, **Accounts** (export-only) + global master sheets with separate Icon columns; Account-wise empty + tip; Download template stays import-only (no Accounts / no export-only tx columns).  
- [x] No “Expanager” string in app UI, template/export filenames, or workbook creator.  
- [x] Module tests cover master import create/skip/fail and export formatting where applicable.  
- [x] `docs/IMPLEMENTATION.md` updated for shipped Excel §14 behaviour.  

## Blocked by

- None for remaining work beyond shipped **09** / masters / transactions (already available) — **can start immediately**.  
