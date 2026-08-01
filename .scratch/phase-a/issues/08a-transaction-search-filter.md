# 08a — Transaction search + filters (shared)

**PRD:** A7 (Home search §11.4) · upgrades form **Link to another transaction** picker (§10.8) · ledger-style list §10.12 / §28  
**Parent ticket:** [08 — Home period + stats](08-home-period-stats.md)  
**Blocked by:** 05 — Transactions; 05b — ledger row chrome; 08 owns Home entry point  
**Status:** implemented  
**Canonical:** **PRD v4.17** · as-built labels in `docs/IMPLEMENTATION.md`  
**Prototype (throwaway UI):** `prototype/link-transaction/` — behaviour locked here; do not copy HTML into the app.

## Problem Statement

Users need to find a transaction quickly without scrolling forever. Today Home search is underspecified, and the form’s link picker is a popup that searches too many fields in one box. Users want a clear split: type notes or T-id in the search bar, and use a filter button for everything else — same pattern wherever the app asks them to find a transaction.

## Solution

One shared **transaction search + filter** experience:

1. **Full screen** (like the amount calculator) — not a small popup. Route: `/transactions/search` (stub already from 08).
2. **Search field** matches **notes (remarks) and transaction id** only (`T-1042` or `1042`).
3. **Filter button** opens a **bottom sheet** (chip-style sections + Apply / Cancel / Clear all) for structured filters.
4. Results use **ledger-style rows** (Option E look). Tap a row does whatever the host needs (open detail; or set link on form and return).
5. One shared **match brain** in domain decides “does this row match?” — UI stays thin. All hosts reuse it.

### Hosts (one screen, many doorways)

| Host | Open with | Account filter starting state | Tap result |
|------|-----------|-------------------------------|------------|
| **Home** | `/transactions/search` | No accounts pre-selected | Open transaction detail |
| **Global Transactions tab** | same | No accounts pre-selected | Open transaction detail |
| **Account ledger** (any path into account, incl. month card → account) | same + pre-applied account | **That account pre-selected**; user may change / multi-select | Open transaction detail |
| **Form — “Link to another transaction”** | pick mode (e.g. `mode=link`) | None pre-selected (unless product later scopes) | Set `linked_transaction_id` + back; form draft preserved |

**Terminology (locked, as-built):** use **Link to another transaction** and **Reconciled** — not “refund”, “link to original”, or “original/child” in user-facing copy for this ticket.

### Search box (notes + T-id)

| Rule | Detail |
|------|--------|
| Fields | Remarks (notes) and display transaction id only |
| Case | **Case-insensitive** |
| Match style | **Fuzzy subsequence** — query characters must appear **in order** in the haystack, not necessarily contiguous. Example: `mlk` matches `milk`; `104` matches `T-1042`. |
| Empty query | No text constraint (filters alone apply) |
| Live | Results update as the user types (no Apply for the search box) |
| Does **not** match | Category, payee, account name, amount, dates, etc. (filters own those) |

Subsequence algorithm lives in the **domain match brain** (pure, unit-tested) — not reimplemented in UI.

### Filter sheet — shared chrome

| Piece | Behaviour |
|-------|-----------|
| **Apply** | Commit draft filters → refresh list; close sheet |
| **Cancel** | Discard draft; keep previously applied filters |
| **Clear all** | Clear every draft filter group in the sheet |
| **Per-field clear** | Each filter **section title** ends with a small **✕** that clears **only that field’s** draft values (type, dates, accounts, …). Does not Apply by itself — still need Apply to commit, or it only affects draft while sheet is open (same as editing chips). Product intent: quick reset of one group without Clear all. |
| **Active chips under search bar** | After Apply, show applied groups as removable chips; ✕ removes one applied constraint and refreshes immediately |
| **Filter button badge** | Count of **active filter groups** (not individual chip count) |

### Filter sheet fields

| # | Filter | Behaviour |
|---|--------|-----------|
| 1 | **Transaction type** | Multi-select chips with type glyph: Expense / Income / Transfer. Empty = all types. |
| 2 | **Time frame** | **Start date ~ end date** in the user’s `date_display_format`. Same date in both = that one day. Blank = no date limit. Swapped dates → **normalize** order (start ≤ end). |
| 3 | **Account** | Multi-select chips with **emoji** when the account has one. **Always shown** on every host (Home, global list, ledger, link picker). Empty = all accounts. **Ledger open:** pre-select the current account in **applied** filters; user can add more, remove it, or switch. |
| 4 | **Category** | Multi-select chips with emoji when set. Empty = any. |
| 5 | **Subcategory** | Only children of **currently selected** categories (union if several), each with icon when set. Hint until a category is picked. Deselecting a category drops orphaned subcategory picks. |
| 6 | **Payee** | Multi-select chips with emoji when set; list order where practical. |
| 7 | **Payment mode** | Multi-select chips with emoji when the mode has one; list order where practical. |
| 8 | **Amount** | Min ~ Max in display units; convert to minor units at boundary. Compare **absolute** primary amount. Blank bound = open. Min/max swapped → normalize. |
| 9 | **Link** | Two options: **Has link** / **No link**. Neither selected = do not filter on link. **Has link** matches a row if it is **either side** of a link: (a) this row has `linked_transaction_id` set, **or** (b) some other row points at this row. Example: user links **A → B** (A stores B’s id) → **Has link** shows **both A and B**. **No link** = neither (a) nor (b). Both options selected = same as neither (no link constraint). |
| 10 | **Reconciled** | Section title **Reconciled Marked**. Two chips: **Reco Tag ✓** (is reconciled / `is_reconciled = true`) and **Reco Tag ✕** (not reconciled). Neither selected = no reconcile constraint. Both = same as neither. |

**Icons on filter chips:** Show the master’s emoji (account, category, subcategory, payee, payment mode) when set — same emoji already stored on masters. Transaction type chips use a small type glyph. Reco chips use tick / x as the visual (not master emoji). Date and amount fields have no icons. Name-only masters stay text-only. Do not invent a second icon system.

## User Stories

1. As a user on Home, I want to open search on a full screen, so that I have room to find a transaction without losing my place in a tiny popup.
2. As a user, I want to type in a search box for notes, so that I can find “milk” or “airport” in remarks with case-insensitive fuzzy subsequence match.
3. As a user, I want the same search box to find transaction ids, so that I can jump to `T-1042` or type `1042` (subsequence, case-insensitive).
4. As a user, I do not want the search box to also be category/payee/date search, so that the box stays simple and predictable.
5. As a user, I want a filter button beside search, so that I can narrow by other fields when notes/T-id are not enough.
6. As a user, I want the filter UI to be a bottom sheet with Apply and Cancel, so that I can draft filters without instantly changing the list until I apply.
7. As a user, I want Clear all on the filter sheet, so that I can reset every group quickly.
8. As a user, I want a small ✕ on each filter **section title**, so that I can clear only that field’s draft without clearing the whole sheet.
9. As a user, I want to filter by transaction type (expense/income/transfer), so that I only see the kind I care about.
10. As a user, I want start and end dates for time frame, so that I can search a range.
11. As a user, I want to put the same date in start and end, so that I can search one particular day.
12. As a user, I want date fields to follow my display format setting, so that I type dates the way I read them elsewhere.
13. As a user, I want an Account filter on every search host, so that I can narrow by account even when I opened search from a ledger.
14. As a user opening search from an account ledger, I want that account already selected, so that I start scoped but can still change the account filter.
15. As a user, I want to filter by category, so that I can find Food or Transport spends.
16. As a user, I want subcategory options to appear only after I pick categories, so that I never pick a subcategory that does not belong to those parents.
17. As a user, when I select two categories, I want to see subcategories from both, so that multi-category filters stay logical.
18. As a user, when I deselect a category, I want its subcategory picks removed automatically, so that filters cannot become inconsistent.
19. As a user, I want to filter by payee, so that I can find Swiggy or Uber rows.
20. As a user, I want to filter by payment mode, so that I can find UPI or card rows.
21. As a user, I want amount min and max, so that I can find large or small transactions.
22. As a user, I want to filter by whether a transaction is linked (**Has link** / **No link**), so that I can find connected or unconnected rows.
23. As a user, when A is linked to B, I want **Has link** to show **both A and B**, so that either side of the relationship appears.
24. As a user, I want to filter by reconcile state with **Reco Tag ✓** / **Reco Tag ✕** under **Reconciled Marked**, so that I can find statement-matched vs unmatched rows.
25. As a user, I want applied filters shown as chips under search, so that I can see what is active without reopening the sheet.
26. As a user, I want to remove one filter chip with ✕, so that I can loosen the search without clearing everything.
27. As a user, I want a badge on the filter button showing how many filter groups are active, so that I know filters are on.
28. As a user, I want results listed like the account ledger, so that scanning feels familiar.
29. As a user, I want matches highlighted in notes or T-id when useful, so that I see why a row matched.
30. As a user, I want an empty state when nothing matches, so that I know to clear search or filters.
31. As a user, I want Discard / back to leave the search screen without changing my underlying form or Home draft, so that search feels safe.
32. As a user setting **Link to another transaction** on the form, I want the same search + filter screen instead of the old popup, so that finding a transaction is consistent.
33. As a user setting a link, I want tapping a result to set the link and return to the form, so that my form draft is preserved.
34. As a user on Home / Transactions / ledger search, I want tapping a result to open that transaction detail, so that search leads somewhere useful.
35. As a developer, I want one shared match function for “does this transaction match query + filters?”, so that hosts never drift apart.
36. As a developer, I want date parse/format to reuse the existing dates module, so that we do not invent a second date language.
37. As a developer, I want subcategory-vs-parent rules to reuse the existing masters rules, so that filter logic matches form rules.
38. As a user, I want Cancel on the sheet to discard draft filter edits, so that accidental taps do not stick.
39. As a user, I want Apply to commit the draft filters and refresh the list, so that I control when filtering happens.
40. As a user with no categories selected, I want a short hint under Subcategory, so that I understand why the list is empty.
41. As a user, I want leaving start and end blank to mean “any date”, so that date filter is optional.
42. As a user, if I swap start and end by mistake, I want the app to treat them as a proper range (normalize order), so that I am not stuck with zero results for a silly typo.
43. As a user, I want payment mode and payee chips ordered by saved list order where practical, so that filters match how pickers feel elsewhere.
44. As a user, I want filter chips to show the same emoji icons I see elsewhere for accounts/categories/payees/modes, so that I recognise options faster.
45. As a user, when a master has no icon, I want a plain text chip, so that missing icons do not look broken.

## Implementation Decisions

- **Clean / maintainable (library-first, KISS, separate UI from rules):**
  - Prefer existing libraries already in the stack (`date-fns` via `domain/dates`, Zod at boundaries if validating filter drafts, existing overlay/sheet motion patterns, ledger row presentation).
  - Do **not** invent a second date parser, a second category↔subcategory rule, or free-text matchers in the UI.
  - Do **not** over-abstract for hypothetical future hosts — Home, global Transactions, ledger, and form link picker are the known hosts.
- **Primary shared module (the match brain):** pure functions in the transactions domain for:
  - Case-insensitive **fuzzy subsequence** on remarks + display T-id.
  - Structured filters including link membership and reconcile flags.
- **Filter shape:**

```text
query: string  // notes + T-id only; case-insensitive fuzzy subsequence

filters:
  types: Expense | Income | Transfer[]   // empty = all
  startDateIso: string | empty
  endDateIso: string | empty            // same day ⇒ start === end; normalize order
  accountIds: string[]                  // empty = all; ledger host may pre-select one
  categoryIds: string[]
  subcategoryIds: string[]              // must be children of selected categories
  payeeIds: string[]
  paymentModeIds: string[]
  minAmountMinor: number | empty        // absolute primary amount
  maxAmountMinor: number | empty
  linkPresence: 'any' | 'has' | 'none'  // 'has' = either side of a link (see below)
  reconciled: 'any' | 'yes' | 'no'      // maps to Reco Tag ✓ / Reco Tag ✕
```

- **Link presence (“Has link”):** a row matches **has** if:
  1. `row.linkedTransactionId != null`, **or**
  2. `row.id` appears as `linkedTransactionId` on **any** other transaction (reverse side).
  Match brain needs enough data: either each candidate carries `isLinkedAsParent` / `hasOutboundLink`, or the matcher receives a `Set` of ids that participate in any link. Prefer pure inputs on the row or a companion set — no SQLite inside domain.
- **Reconciled chips:** UI labels **Reco Tag ✓** / **Reco Tag ✕** under section **Reconciled Marked**; storage flag `is_reconciled`.
- **Icons on chips:** reuse master emoji helpers. Type glyphs + reco tick/x as fixed UI. No icons on date/amount inputs.
- **Account filter always visible.** Ledger (and any single-account entry) **pre-selects** that account in applied filters; user can change. Do **not** hide the Account section; do **not** hard-lock the account.
- **UI shell:** full-screen search host. Search field + filter button. Filter sheet with section titles + per-field ✕, chips, date start~end, amount min~max, link, reconciled, Apply / Cancel / Clear all. Active filter chips under search. Results = existing ledger row look.
- **Dates:** inputs shown/parsed with `date_display_format`; stored/compared as ISO via `domain/dates`.
- **Category → subcategory:** reuse masters parent rules; prune invalid subcategory selections.
- **Amount:** display units in sheet → minor units at boundary; absolute primary amount for min/max.
- **Data load:** storage loads candidate rows (reasonable limits); for link filter, load enough link graph info so both ends of a link can match. **Matching** stays pure domain.
- **Form link picker:** replace centered popup with this full-screen flow (`mode=link`); select sets link and returns; form draft preserved.
- **Browse hosts (Home / Transactions / ledger):** tap result → transaction detail.
- **No schema change** for Phase A; query + UI + domain matching. Link reverse membership may use existing index on `linked_transaction_id`.

## Testing Decisions

- **Good tests** assert external behaviour of the match brain: given rows + query/filters, which rows match. Do not test React layout, chip styling, or sheet animation.
- **Cover at least:**
  - Empty query + empty filters → all candidates match.
  - Query: case-insensitive subsequence on remarks and on T-id / bare number form (contiguous and non-contiguous examples).
  - Query does **not** need to match category/payee/mode by itself.
  - Date range inclusive; same start/end = single day; blank bounds = open; swapped bounds normalized.
  - Type / account / category / payee / mode / amount min-max filters.
  - Subcategory filter empty when no categories; only children of selected categories; pruning when parent removed.
  - **Link has:** if A → B, both A and B match **has**; neither matches **none**. Unlinked C matches **none** only.
  - **Reconciled:** yes / no / any.
  - Pre-selected account from ledger is a normal `accountIds` filter (can be cleared/changed), not a separate code path that hard-fails other accounts when user deselects.
- **Prior art:** existing transactions link-search tests; dates display/parse tests; masters `subcategoryMatchesCategory` tests.
- Light UI checks optional; not a substitute for domain tests.

## Out of Scope

- Attachments filter (attachments not Phase A).
- Full-text search across every master field in the search box (that is what filters are for).
- Charts, budgets, net-worth search.
- Changing Home period dropdown rules (owned by parent 08).
- Inventing a generic “filter framework” for non-transaction screens.
- Copying prototype HTML into production.
- Hiding Account filter when opened from ledger (superseded — always show, pre-select).

## Further Notes

- Parent ticket **08** already wired Home + Transactions tab to `/transactions/search` (notes/T-id stub). This ticket completes filter sheet, domain match brain, ledger pre-select, and form link picker replacement.
- Functional inspiration for “notes search + filter for the rest”: Expanager-style split. Sheet UI inspiration: chip sections + Apply. Visual chrome: our dark theme + ledger rows — not a clone of competitor screens.
- Display format settings from 08: search date fields must honour them immediately.
- Keep `docs/IMPLEMENTATION.md` updated when this ships (§0.1).
