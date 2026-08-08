# Investment categories — design spec

**Labels:** `ready-for-agent`  
**Date:** 2026-08-08  
**Status:** ready-for-agent  
**Source:** Grilling freeze (investment category flag; presentation-only flow)

---

## Problem Statement

Users put SIP / mutual-fund / similar outflows through normal **expense** transactions so balances stay correct, but those amounts pollute **spending** totals on Home and Analysis. There is no way to mark a category as investment, exclude it from lifestyle expense, and still see it clearly as investment — without inventing a new transaction type or investment accounts.

## Solution

Add an **`is_investment` flag on expense categories only**.

1. **Record path unchanged:** users still create **expense** transactions; investment categories appear in the expense category dropdown with a small **Inv** badge.
2. **Reporting path only:** after save, Home and Analysis **reclassify** expense lines whose category is investment into an **Investment** presentation bucket (not a fourth transaction type in storage).
3. **Math identity preserved:**  
   `Expense_display + Investment = former all-expense total` (form-signed, refunds included).  
   Investment remains an **outflow** for net. Balances, transfer rules, and ledger amounts do not change.
4. **Live flag (F1):** toggling investment on/off on a category rebuckets **all** past and future reporting immediately — no per-transaction migration.
5. **No dedicated Investment report tile** — use the existing Analysis **flow chip** (Expense | Income | Transfer | **Investment**) on reports that already support flow.

---

## User Stories

### Category master

1. As a user, I want to mark an **expense** category as **Investment** when creating it, so that future spends in that category report as investment, not lifestyle expense.
2. As a user, I want to toggle Investment on or off when editing an expense category, so that I can reclassify without recreating the category.
3. As a user, I want the categories list to show a small **Investment** badge on flagged rows, so that I can scan which categories are investment.
4. As a user, I do **not** want an Investment toggle on **income** categories in v1, so that the model stays simple.
5. As a user, I cannot mark system **Others** as investment, so that the catch-all category stays a plain expense bucket.
6. As a user, when Investment is on, I cannot change kind to **Income** until I turn Investment off, so that I never leave an invalid income+investment state.
7. As a user, I want subcategories to follow the parent category’s investment flag automatically, so that I do not manage a flag per subcategory.
8. As a user, I want no starter/seed investment categories, so that I choose my own names (SIP, etc.).
9. As a user with account-wise masters, I want the investment flag to work the same on each category row, so that scope mode does not change the meaning of investment.
10. As a user converting master scope, I want the investment flag **copied** with the category, so that conversion does not silently drop marks.

### Transaction entry

11. As a user, I want to enter investment spends as **Expense** only (same form as today), so that account balances and cash movement stay correct.
12. As a user, I want investment categories listed in the **expense** category dropdown, so that I do not need a separate type.
13. As a user, I want an **Inv** badge on investment options in that dropdown, so that I can tell them apart without renaming categories.
14. As a user, I want validation to keep requiring an expense category for expense txs (including investment-flagged ones), so that kind/type rules stay coherent.
15. As a user, I want recurring templates and SMS-saved txs that use an investment category to reclassify live at report time, so that I do not re-save old rows when I toggle the flag.

### Reporting math (global rules)

16. As a user, I want **Expense** totals to **exclude** investment-category expense txs, so that “spend” means lifestyle spend.
17. As a user, I want **Investment** totals to include only expense txs whose category is investment, so that SIP-like outflows are visible.
18. As a user, I want `Expense + Investment` (form-signed) to equal today’s pre-feature expense total for the same data, so that the feature does not invent or destroy money.
19. As a user, I want **negative** expense amounts on investment categories to **reduce Investment** (not become Income), so that refunds/reversals match expense refund behaviour.
20. As a user, I want **Income** and **Transfer** totals unchanged by this flag in v1, so that only the expense split is new.
21. As a user, I want **account balances** and running ledger math unchanged, so that investment is classification only.
22. As a user, I want toggling the category flag to update Home and Analysis **everywhere automatically**, so that I never migrate transactions by hand.
23. As a user, when I delete an investment category and txs move to system Others, I want those txs to count as normal **Expense** again, so that Others stays non-investment.

### Home

24. As a user, I want the Home period-flow summary to show a **2×2** of **Expense · Investment / Income · Transfer**, so that investment is first-class next to spend.
25. As a user, I want each Home **account card** to show the same **2×2** period stats, so that per-account investment is not hidden on the summary only.
26. As a user, I want that 2×2 to stay **height-conscious** (tight grid, short labels if needed, no large new section), so that cards do not become tall.
27. As a user, I want Investment styling to use existing **orange** accent tokens, so that the UI stays on-brand without a new palette.
28. As a user, I want the balances summary page (Balance · Outstanding · Net stock) unchanged, so that stock views stay as they are.
29. As a user, I want period counts on Investment to reflect investment txs in the window, so that “N txn(s)” stays meaningful.

### Analysis

30. As a user, I want Analysis **flow chrome** to include **Investment** wherever Expense | Income | Transfer already appears, so that one chip switches the lens.
31. As a user, I want choosing **Investment** on Categories (and other flow reports) to show the same report shape filtered to investment-category expense, so that I do not need a separate Investment report tile.
32. As a user, I do **not** want a dedicated hub gallery tile only for Investment if the flow chip already provides it, so that the gallery stays lean.
33. As a user, I want overview / compare / trends / top / breakdown / cash-flow calendar expense-side totals to **exclude** investment when the flow is Expense, so that no Analysis screen disagrees with Home.
34. As a user, I want Investment flow rankings and matrices to include only investment-category expense lines, so that top spends on Investment are real investment lines.
35. As a user, I want Compare and Trends to include an Investment series/total consistent with E1, so that period comparison is complete.
36. As a user, I want the Cashback report rules unchanged (still expense txs + rates; investment spends may still earn cashback), so that cashback is not redesigned in this work.
37. As a user, I understand Investment flow is **visualisation/presentation only** after recording, so that I never think a fourth transaction type was stored.

### Import / export / backup

38. As a user, I want Excel masters Categories export to include an **Investment** column (Yes/No), so that marks survive spreadsheet round-trips.
39. As a user, I want Excel import to set the flag for expense rows from that column (blank = No), so that bulk setup works.
40. As a user, I want Income + Investment=Yes on import to **fail validation** clearly, so that bad sheets do not write invalid data.
41. As a user, I want full backup export to include the investment flag on categories, so that device restore keeps marks.
42. As a user restoring an **older** full backup without the column, I want every category to restore as Investment **off** and the restore to **succeed**, so that backups never break.
43. As a user restoring a new backup, I want the flag round-tripped exactly, so that I do not re-toggle categories after restore.

### Quality / docs

44. As a user, I want IMPLEMENTATION (and UI notes if needed) updated when this ships, so that as-built docs match behaviour.
45. As a maintainer, I want pure classification/totals tested at domain seams, so that UI churn cannot silently re-merge expense and investment.

---

## Implementation Decisions

### Product locks (from grilling)

| ID | Decision |
|----|----------|
| A | Flag on expense categories (`is_investment`), **not** a third category kind |
| E1 | Expense display excludes investment; Investment separate |
| Math | `Expense_display + Investment = old Expense`; investment still outflow for net |
| R1 | Negative investment stays in Investment |
| F1 | Live category flag; no per-txn storage of investment |
| Y2 | Expense categories only in v1 (no income-side investment) |
| S1 | Settings create/edit toggle + list badge |
| O1 | System Others cannot be investment |
| K2 | Block kind → Income while Investment is on |
| M1 | Dropdown trailing **Inv** badge |
| Home | 2×2 on summary **and** account cards; compact height |
| Analysis | Add **Investment** to existing flow chrome; **no** dedicated Investment report |
| X1 | Excel Investment column |
| Backup | Column + old backup default off |
| Seeds | None |
| Color | Existing orange |

### Architecture & clean maintainability (required)

Follow **pragmatic** clean code: **KISS / YAGNI / SOC / DRY** — ship the feature, share the money-classification truth, do **not** build a framework.

**Pragmatic bar (must):**

- One shared domain rule for “is this expense line lifestyle spend or investment?”  
- Home and Analysis **both call that shared code** — never two independent `if (isInvestment)` trees that can drift.  
- Prefer a **small pure module** (classifier + totals fold) over a new package hierarchy, DI layer, or generic “reporting engine.”  
- Duplicate once is wrong for this rule; abstracting “all future cash-flow products” is also wrong (YAGNI).  
- Reuse Zod, existing tokens, existing form/badge patterns — no new libraries for a boolean flag.

1. **Shared domain SSOT (Home + Analysis must share)**  
   Own the split in **one pure domain place**, used by both Home period-flow and Analysis:

   - **Classifier (tiny):**  
     `(txnType, categoryIsInvestment) → 'income' | 'expense' | 'investment' | 'transfer'`  
     Rules: expense+flag→investment; expense+!flag→expense; income→income; transfer→transfer.  
   - **Totals fold (same module or same export surface):**  
     Given lines that already carry `type`, form-signed amount, and `categoryIsInvestment` (or equivalent), produce  
     `{ income, expense, investment, transfer }` minors + counts.  
     Identity: **form-signed expense lines only** → `expenseMinor + investmentMinor === sum(all expense amounts)`; refunds stay in their bucket (R1).

   **Wiring (pragmatic, not purist):**

   | Consumer | How it shares |
   |----------|----------------|
   | **Home** period summary + per-account period stats | Call the **shared totals fold** (after window filter / transfer undouble as today). Do not reimplement the expense/investment split in the hook or AccountCard. |
   | **Analysis** period totals, overview, compare, trends | Call the **same totals fold** (or classifier inside existing aggregation so every path hits the same function). |
   | **Analysis** matrix / top / breakdown / calendar filters | Filter lines with the **same classifier** (`flow === 'expense' | 'investment' | …`). Do not special-case investment only inside one report component. |

   **What “share” does *not* mean:** merging Home UI with Analysis UI; one mega-hook; forcing identical line DTOs end-to-end. Adapters may map storage rows → a minimal line shape the shared fold accepts. That is fine and preferred over a grand unified model.

2. **Presentation-only flow**  
   Storage transaction `type` remains `income | expense | transfer`. Analysis/Home “Investment” is a **reporting flow** only — not a schema txn type.

3. **Layer placement**  
   - **Domain (shared):** classifier + flow totals; category flag rules (Others, K2, expense-only).  
   - **Storage:** persist flag; Zod write; scope conversion copies flag; attach `categoryIsInvestment` (or flag) when loading lines for Home/Analysis.  
   - **UI:** chrome only (toggle, badge, 2×2, flow chip, orange). **No** re-bucketing math in components.  
   - **Import/export:** Excel + full backup.  
   - **App routes:** thin.

4. **Schema**  
   - Additive `is_investment` (default off).  
   - Keep `kind` as `income | expense` only.  
   - Old DBs / old backups stay safe via defaults.

5. **Category write rules**  
   - Flag only when `kind === expense`.  
   - System Others: no investment.  
   - Kind → income while flag on → **error (K2)**.  
   - Zod at write boundary.

6. **Home**  
   Totals shape gains `investmentMinor` / `investmentCount` from the **shared fold**.  
   Summary widget and account cards both consume that shape (2×2).  
   Preserve existing transfer undoubling / window rules; only the expense split is new.

7. **Analysis**  
   Extend flow union with `investment`; `showFlow` reports get the chip.  
   All expense-side aggregation goes through shared classifier/totals.  
   No dedicated Investment report id.  
   Compare/trends include investment via the same SSOT.

8. **Cashback**  
   Unchanged (still expense txs + rates; investment spends may still earn cashback).

9. **Excel**  
   Investment Yes/No (blank = No); income + Yes fails validation.

10. **Full backup**  
    Export flag; missing column on restore → off; must not fail.

11. **UI chrome**  
    Existing orange tokens; existing badge patterns; compact 2×2 — no second design system.

12. **Libraries**  
    Zod; date-fns only via existing date domain; minor units only via domain money. No new state library.

13. **Docs**  
    IMPLEMENTATION updated with user-visible behaviour in the same change set.

14. **YAGNI**  
    No income investment, investment accounts, dedicated Investment report route, bulk-mark, per-txn override, or “pluggable reporting pipeline.”

### Testing seams (few, high — shared first)

**Primary seam (required SSOT — one suite, Home and Analysis both depend on it):**  
Shared pure **classifier + flow totals** (lines with `type`, `categoryIsInvestment`, form-signed amount → I/E/Inv/T).

Assert:

- `expenseMinor + investmentMinor === sum(expense-type amounts)` (E1 identity)  
- Negative expense on investment reduces **investment**, not income (R1)  
- Income/transfer unchanged by the flag  
- Same inputs → same totals whether the caller is “Home-shaped” or “Analysis-shaped” (one function, not two copies)

**Secondary seams (boundaries only):**

- Category write rules (Others, K2, expense-only)  
- Excel Investment column  
- Full backup restore default when column omitted  

**Avoid:** separate Home vs Analysis total tests that re-encode the split; UI layout snapshots; testing that only one screen “got the memo.”

---

## Testing Decisions

### What good tests look like

- External behaviour of the **shared** pure fold and write boundaries.  
- No implementation-detail coupling (SQL text, React trees, private helper names).  
- One strong domain suite for E1 identity; Home/Analysis UI tests only if needed for chrome wiring, not re-proving math.

### Modules / areas to test

1. **Shared domain classifier + flow totals** (primary — single suite).  
2. **Domain category flag rules** (Others, K2, expense-only).  
3. **Storage** flag round-trip only if not already covered by integration elsewhere.  
4. **Excel** masters Investment column validation.  
5. **Full backup** old file without column → flag off, restore succeeds.

### Prior art in this codebase

- Analysis aggregation / period totals tests.  
- Home period summary I/E/T tests (extend or redirect through shared fold).  
- Category / transaction kind validation tests.  
- Excel masters validate tests.  
- Full backup omit-column defaults tests.

---

## Out of Scope

- Income categories marked as investment  
- New transaction type `investment`  
- Investment accounts / net-worth / portfolio product  
- Dedicated Analysis hub **Investment** report tile/route  
- Seeded investment categories  
- Bulk “mark as investment” on category list  
- Section headers inside category dropdown (badge only)  
- Per-transaction investment override or effective-dated flag  
- Changing cashback eligibility rules for investment spends  
- Budgets, AI, multi-currency, online sync  
- Ledger list chrome that marks investment txs (optional later)  
- Categories list filter chip for Investment only  

---

## Further Notes

- **Flow is post-record visualisation only:** recording stays expense; Investment appears in Home/Analysis presentation after data exists (and whenever the category flag changes).  
- **Net:** do not invent “operating net that ignores investment.” Combined outflow for economic net remains expense_display + investment (≡ old expense). Transfer handling stays as today.  
- **Subcategories:** flag lives only on parent category.  
- **Delete → Others:** Others is never investment → reassigned txs become normal expense in reports.  
- **Shared, not grandiose:** one small pure classifier + totals fold; Home and Analysis both call it. Adapters map rows → minimal line shape. Do not unify all UI or invent a reporting framework.  
- Issue tracker for this repo: publish under `docs/superpowers/specs/` with **`ready-for-agent`**.

---

## Seams checklist (locked)

| Seam | Role |
|------|------|
| **1. Shared domain classifier + flow totals** | **SSOT** — Home period flow and Analysis both use this; primary tests |
| **2. Category write rules** | Flag, Others, K2 |
| **3. Excel + full backup boundaries** | Column + old-backup default |

No extra seams without need. Sharing Home/Analysis math is **required**; sharing their UI is **not**.
