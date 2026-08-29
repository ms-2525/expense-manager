# Budget + Cards re-audit (2026-08-29)

**Audit 2026-08-29; fixes landed the same day.** Plan: `docs/superpowers/plans/2026-08-29-budget-cards-reaudit-fixes.md`. Closed 12-module tables in `AUDIT_PROGRESS.md` stay closed. Parked items were not wired.

This is **not** the closed 12-module audit (`AUDIT_PROGRESS.md`, closed 2026-08-28, zero Open IDs). Old Module 6 / Module 7 paragraphs in `docs/COMPREHENSIVE-AUDIT-REPORT.md` are **background only**. Live code was re-read. Parked items were not turned into findings.

| Meta | Value |
|------|--------|
| Surfaces | Budget tab · Cards tab (ledger credit cards **and** bill trackers that mix on the hub, plus Settings → Bill trackers) |
| New IDs | `B-01`… Budget · `C-01`… Cards |
| P0 / P1 | **None** |
| Old M6 / M7 / M12-02 / M4-01 | **Still Fixed** — no regressions |

---

## 1. File map + gold siblings

### Budget (Surface 1)

| Area | Files actually read |
|------|---------------------|
| Tab | `app/(tabs)/budget.tsx` (thin → `BudgetScreen`) |
| Feature | `features/budget/**` — domain (`box`, `project`, `match`, `pace`, `assertWrite`, `flow`, `wouldExceed`), storage (`store`, `tables`), UI (`BudgetScreen`, `useBudgetPage`, `BudgetEditor`, cards/grains/category boards, chips, period stepper, parent ⋮ / Linked / pace / breakup / category filter sheets), README, barrel, tests |
| Host hooks | schema / db / wipe / category+sub delete / master-scope / Excel+full backup / Settings warnings / tab bar (`hostHooks.test.ts` + live call sites) |
| Docs | `docs/IMPLEMENTATION.md` Budget shipped row + architecture table · `AI_LEDGER.md` feature row · `features/budget/README.md` |

**Gold siblings used:** Analysis `fyChunkRange` (April Q2 = 1 Jul–30 Sep) · Home type-group panels (`BudgetGrainSection`) · Recurring `FilterChipStrip` count badges · CenteredOverlay + `selectSheetStyles.sheet` + FormFooter `safeArea={false}` (editor family) · `listRefreshPaint` / Home last-paint.

### Cards (Surface 2)

| Area | Files actually read |
|------|---------------------|
| Hub | `app/(tabs)/cards.tsx` · `ui/cards/CardsHubCard` / `CardsHubFilterChips` / `cardsHubFilter` / `hubDueSoon` / `useCreditCardStatus` |
| Ledger card | `app/cards/[accountId]/index.tsx` · statement `CardStatementCategoryScreen` + `useCardStatementData` · Paid tile · cashback href |
| Reminder | `useCardPaymentReminderChrome` · `CardPaymentReminderProvider` · `application/cards/syncCardPaymentReminderSchedule` · `domain/creditCardStatus.buildCreditCardStatus` |
| Trackers | `features/billTracker/**` (domain paid/hub/windows, store, hub paint/gate, cycle log, form, notes) · Settings `app/settings/bill-trackers.tsx` · tracker routes under `app/cards/trackers/` |
| Docs | IMPLEMENTATION §1 + §5.3b2 · `AI_LEDGER.md` Cards/tracker rows · `features/billTracker/README.md` · parked T1/T2 spec (not findings) |

**Gold siblings used:** Home / `listRefreshPaint` last-paint · statement `error && !ledger` · cycle-log **Statement not found** EmptyState · `showHubDueSoonWarning` only · `navigateToTab` for tray tap · `AnalysisTransactionSheet` (`groupByDay`) for statement drills.

Lookalike that **must stay separate** (do not merge): tracker hub paint vs ledger `buildCreditCardStatus` FIFO; `formatPeriodRangeLabel` vs `formatIsoRangeForDisplay` (same-day collapse). Cited in `docs/superpowers/specs/2026-08-26-cards-hub-maintainability.md` and `docs/NEAR-DUPLICATE-LOGIC-AUDIT.md` — no merge pass.

---

## 2. Re-verify — old IDs still Fixed?

| Old ID | What it was | Live check | Status |
|--------|-------------|------------|--------|
| **M6-01** | Double-tap Add budget → two overlapping cards | FormFooter `onSave={handleSave}` **returns** the async `save`. `assertWrite` runs **inside** `runDbWrite` in `createBudget` / `updateBudget`. Shared `createExclusiveActionLock` — not `() => void handleSubmit()`. | **Still Fixed** |
| **M6-02** | Refresh fail kept bars, no error | `listRefreshPaint({ rowCount: page.rows.length })`. `useBudgetPage.reload` catch is `setError` only (does not `setRows([])`). Full-screen error only when there is nothing to show. Soft refresh via `useSoftRefreshLoading`. | **Still Fixed** |
| **M6-03** | Add-sub with no sub said “need a parent” | Blank sub → `sub_blank` → **Pick a sub-category**. True missing parent stays “Need a category budget first”. Zod `Pick a category.` Locked in `assertWrite.test.ts` + `budgetNotices.test.ts`. | **Still Fixed** |
| **M6-04** | Architecture row still said Analysis pill | Architecture row: tab **Budget**, no Analysis header pill. `hostHooks.test.ts` fails if Analysis grows a pill. | **Still Fixed** |
| **M7-01** | Double-tap Add payment → two rows | Cycle log FormFooter `onSave={savePayment}` (async) + existing cycle-log exclusive lock for calculator/toggle. Do **not** add a second Save lock. | **Still Fixed** |
| **M7-02** | Tracker Add/Edit Save double-tap | `BillTrackerForm` `onSave={handleSave}` (async). | **Still Fixed** |
| **M7-03** | Delete tracker leaked note photo files | Collect keys → SQLite DELETE → `purgeAttachmentBytesByKeys`. Locked in `deleteTrackerPurge.test.ts`. | **Still Fixed** |
| **M7-04** | Hub refresh fail, silent keep | `showCardsErrorInline` when `hasCards`. | **Still Fixed** (new gap when there are **no** credit-card tiles but trackers exist → **C-01**, not a regression of this ID) |
| **M7-05** | Detail / cycle / Trackers-only hid last paint | Card/tracker detail + cycle log use `listRefreshPaint`. Trackers-only keeps last tracker tiles. | **Still Fixed** |
| **M7-06** | Excel deep-imported tracker folders | `loadExportData.ts` imports `@/features/billTracker`. Host-hook test locks the barrel. | **Still Fixed** |
| **M7-07** | “Excel does not carry trackers” | Include masters writes **Bill Trackers** masters; not cycles/payments. | **Still Fixed** |
| **M12-02** | Reminder homemade Buttons | FormFooter `safeArea={false}` `onSave={onSave}`. Chrome test locks it. | **Still Fixed** |
| **M4-01** | Tracker notes Delete → blank editor | Delete `replace`s to `/cards/trackers/{id}` via `notesPadParentHref`. Index/read empty→Edit is doorway only. | **Still Fixed** |

No M6 / M7 / M12-02 / M4-01 **regression**.

---

## 3. New findings

### Budget — B-*

| ID | What we found | Why it matters | Where | Recommended fix | Priority |
|----|---------------|----------------|-------|-----------------|----------|
| **B-01** | The long as-built Budget paragraph still says **“the parent + is the add affordance”** in the same cell that correctly describes the **⋮** menu (Add sub-category / Linked). Live parent cards do **not** use `GroupAddRing`. Same inventory: the §2 nav **tree** lists tabs without **Budget** (the visible tab-bar sentence later in the file is correct). One leftover `\buildDaySections` (backslash ate the **b**). | **What this means for you:** A later session that trusts that one “parent +” line could put a **+** back on Groceries and fight the ⋮ you already have. The missing Budget line in the route tree could make someone think the tab should not exist. Your live Budget tab is fine today. | `docs/IMPLEMENTATION.md` Budget / Wayfinder shipped row; §2 `/(tabs)` tree vs **Tab bar (visible)** sentence. Live: `BudgetCard` ⋮ → `BudgetParentMenuSheet`. | Rewrite the parent-+ sentence so Add is **only** ⋮ → Add sub-category. Add `budget` to the §2 tree. Fix the `buildDaySections` typo. Do not change live chrome. | **P3** |
| **B-02** | Domain file header says Remaining is fill minus counted spend **“(never below 0)”**. Live `remainingMinor` is signed. Over-cap shows **Over by** (tests lock that). The counted *walk* is what never goes below ₹0. | **What this means for you:** An agent “fixing” Remaining to never go negative would hide **Over by** and make an overspent Groceries bar look fully used with ₹0 left. Your numbers today are correct. | `features/budget/domain/project.ts` module comment vs `remainingMinor = args.fill - spentMinor`; `walkCounted` uses `Math.max(0, …)`. | Change the comment: counted spend never below 0; Remaining may be negative (Over by). Do not clamp Remaining. | **P3** |
| **B-03** | The “don’t wire over-budget warnings” tripwire only walks `app/transactions`, `application/sms`, `ui/recurring`, `importExport/excel`. It does **not** walk `ui/components` (`TransactionForm`) or `storage/local` (create/update transaction). Repo-wide grep today: still unwired. | **What this means for you:** Someone could hook the parked helper into Save and this test would still pass. You would start seeing over-budget popups on Add/Edit without asking. Nothing is wired today. | `features/budget/__tests__/wouldExceed.unwired.test.ts` `SAVE_GLOBS` | Add `ui/components` and `storage/local` (or walk the repo except `features/budget`). Do **not** wire `wouldExceedBudgets`. | **P3** |
| **B-04** | Parent and leftover cards announce **“View {name} transactions”**, but the tap opens the **breakup** overlay first (subs, then Show all). Named sub cards really do open the transaction list. | **What this means for you:** TalkBack / VoiceOver users hear “transactions” and get a breakup list. Sighted tap path is the one you designed. | `features/budget/ui/BudgetCard.tsx` `accessibilityLabel` vs `onPressBudgetCard` / `budgetCardOpensBreakup` | Use breakup wording on parent/leftover; keep “transactions” on named sub cards. | **P3** |

### Cards — C-*

| ID | What we found | Why it matters | Where | Recommended fix | Priority |
|----|---------------|----------------|-------|-----------------|----------|
| **C-01** | Hub paint treats “credit-card query failed and there are **no** credit-card tiles” as a **full-screen** error, even when bill-tracker tiles already loaded. The test named “full-screen cards error only when there are no tiles” uses `hasTrackers: false`, so this case is untested. | **What this means for you:** If you only use bill trackers (no HDFC-style credit-card accounts) and the credit-card list hiccups, Cards can show “Could not load cards” and **hide trackers that did load**. Retry still works; the tiles should have stayed. People who have at least one credit-card tile already get the inline Try again (that old fix still holds). | `cardsHubPaintGate` in `features/billTracker/ui/cardsHubSelect.ts` (`showCardsError = cardsError && !hasCards`); hub `app/(tabs)/cards.tsx`. Test: `cardsHubSelect.test.ts`. | Full-screen cards error only when there is **nothing** to show (`!hasCards && !hasTrackers`). If trackers are present, keep them and use `showCardsErrorInline`. Add a gate test for `cardsError` + `hasTrackers: true`. | **P2** |
| **C-02** | Statement landing never reads `notFound`. After the gold `error && !ledger` check it does `if (!data.ledger) return null`. Card **detail** already uses EmptyState “Card not found”. Tracker **cycle log** uses “Statement not found”. If the ledger exists but this cycle id is missing, the page still paints empty categories + Paid ₹0 with no not-found. | **What this means for you:** Delete the card (or turn off credit-card type) while a statement is open, or open a stale statement link, and you can get a **blank page** with no Back / explanation. A failed *refresh* that still has a cached ledger is still the intended gold (keep last paint). | `ui/cards/CardStatementCategoryScreen.tsx`; `useCardStatementData` (`notFound` when account missing / not a card). Gold: `app/cards/[accountId]/index.tsx`; `BillTrackerCycleLog`. | Match card detail / cycle log: `notFound` or `!ledger` after a finished load → EmptyState + Back. If ledger exists but the cycle id is missing, same not-found (not an empty category list). | **P2** |
| **C-04** | Settings → Accounts → **Bill trackers** list does not use `listRefreshPaint`. Catch always pops a notice. First fail = LoadErrorState **and** a popup. Later fail with rows = popup only, **no** inline Try again. Retry sets `loading=true` (list blinks away). Hub / tracker detail already match Home. | **What this means for you:** The Settings list that feeds the Cards hub can look empty or flash a spinner on a hiccup, and you may see the same error twice. Your trackers are still there. The Cards tab itself is not this screen. | `app/settings/bill-trackers.tsx` `load` / render. Gold: other manage lists + Cards hub. | Use `listRefreshPaint`: full-screen error only when there are no rows; otherwise keep the list + inline Try again. Drop the extra notice when LoadErrorState is already on screen. Do not `setLoading(true)` after the first successful paint. | **P2** |
| **C-05** | As-built docs that would send a later AI the wrong way: (1) §2 `/cards` tree only shows `[accountId]` / statement — omits `/cards/trackers/**` and Settings `bill-trackers*`. (2) §5.3b2 **“No new DB tables/columns”** is true for **ledger** FIFO status, but trackers are schema **v29**. (3) Reminder **Who** says “Non-archived, complete cards” and Tap names `router.navigate` — live jobs also cover trackers; tap is `navigateToTab` (which calls `navigate`). | **What this means for you:** A later session might delete tracker routes “because they are not in the map,” or drop bill-tracker tables “to match No new DB tables,” or strip trackers from the daily bell. The running app is correct. | `docs/IMPLEMENTATION.md` §2 nav map; §5.3b2 purpose line; Daily payment reminder **Who** / **Tap**. Live: `_layout` tracker screens; `SCHEMA_VERSION = 29`; `CardPaymentReminderProvider` → `navigateToTab`. | Add tracker + Settings bill-tracker routes to §2. Scope “no new tables” to **ledger card status**. Who = complete ledger cards **and** bill trackers; Tap = `navigateToTab`. Leave `.scratch/` history alone. | **P3** |

IDs skip **C-03** on purpose: a first pass looked like “Add payment then failed reload leaves the sheet open so a second Save duplicates.” Live `load()` **swallows** errors (`setError` only), so the overlay still closes after a successful write. Not logged.

### Fix status (2026-08-29)

| ID | Pri | Status |
|----|-----|--------|
| **C-01** | P2 | **Fixed** — `showCardsError` only when no cards **and** no trackers; trackers stay + inline Try again. |
| **C-02** | P2 | **Fixed** — `cardStatementLandingPaint`; Card not found / Statement not found EmptyState; last-paint when ledger exists. |
| **C-04** | P2 | **Fixed** — Settings bill-trackers `listRefreshPaint` + `useSoftRefreshLoading`; no load-path popup. |
| **C-05** | P3 | **Fixed** — §2 nav tree (Budget tab, `/cards/trackers/**`, Settings `bill-trackers*`); ledger FIFO “no extra tables”; reminder Who + `navigateToTab`. |
| **B-01** | P3 | **Fixed** — parent add is ⋮ only; `buildDaySections` backtick; `budget` in §2 tree. |
| **B-02** | P3 | **Fixed** — `project.ts` comment: counted walk ≥ 0; Remaining may be negative. Not clamped. |
| **B-03** | P3 | **Fixed** — tripwire walks `ui/components` + `storage/local`. Helper still unwired. |
| **B-04** | P3 | **Fixed** — TalkBack: parent/leftover “breakup”; named sub “transactions”. |

---

## 4. Verified-good (what was actually checked)

### Budget — product walk (code, not a device)

- Time boxes **and** category boards: session toggle; default **category**; header calendar-outline ↔ grid-outline; shared `BudgetPeriodStepper`.
- Expense / Income / Investment `FilterChipStrip` (saved-row counts) + **Categories** chip → wrapping `FilterChip` sheet; empty = all; X clears; session-only; time view hides empty grain wells.
- Header **+** Add; parent **⋮** = Add sub / Linked only (no Edit on ⋮); **Edit budget** on stored cards from transaction-sheet / pace / breakup footers. Leftover has no Edit.
- Leftover **All other sub-categories (N)** is derived; parent fill stays the typed amount; leftover hidden when leftover fill is ₹0; parent Spent then follows named slices only.
- Pace **%** (including Day) → matrix, today included; breakup overlay then `AnalysisTransactionSheet` (`groupByDay`, compact header, leftover matching, Load next, All accounts).
- Period ‹ › hide when the neighbour box is empty; never steps into the future.
- Archived-pot spend **included**; **no** Hide-archived control (Analysis-only on purpose).
- Soft refresh + `listRefreshPaint`; first load / nothing to show = `LoadErrorState`.
- Double-tap Save: exclusive lock + assert inside the write queue.
- Add sub with no sub picked: **Pick a sub-category**.
- Host deletes (category / sub / master-scope) run **inside** the caller’s write — no second `runDbWrite` wrap.
- Quarter / Half-year = `fyChunkRange`; test locks April Q2 = **2026-07-01 … 2026-09-30**.
- Transfers never fill (`lineMatchesKind`). Refunds reduce counted until ₹0; extra credit does not enlarge Remaining. Integer paise + Zod at write.
- Editor: `bodyStyle={selectSheetStyles.sheet}` + FormFooter `safeArea={false}`. Overlays are siblings of the page scroll, not `Modal` under keyboard-aware scroll. No Budget hex. No `LayoutAnimation`. No `Alert.alert`. No `router.push` to the Budget tab.
- `wouldExceedBudgets` exported but unwired (parked). No Budget paint cache (intentional). Feature stays under `features/budget/` with README host hooks.

### Cards — product walk (code, not a device)

- Hub mixes ledger cards + trackers; title-line **All / Accounts / Trackers** (`FilterChip`, Trackers purple); Paid / Due soon / Overdue stay below; sort Overdue → Due soon → Paid, then earliest due (`sortCardsHubItemsByPaymentUrgency`).
- Last statement box then current; tracker **BILL** fold; blank last statement hides Due · Paid · Pending; **Paid** is **—** with no payment rows.
- Orange due-soon is **only** `showHubDueSoonWarning` (last `due_in`, pending ≥ ₹1). Blank tracker statement coerces pending to 0 → warning **off** (product correct; the blank-statement unit test uses an **overdue** due date, so it does not lock the still-due + blank path).
- Ledger FIFO only in `buildCreditCardStatus`. Trackers never call it (`trackerCyclePaidFacts` / tick).
- Open a card: cycles; statement = category spend → Paid tile → dashed Show all; drills = `AnalysisTransactionSheet` `groupByDay`; Show all `lineGroups` Paid then Cycle charges. Notes ring on detail.
- Reminder overlay: CenteredOverlay + `selectSheetStyles` + FormFooter consumer of the **existing** lock (`onSave={onSave}`, `safeArea={false}`). All hooks sit **above** the Android/`userId` early return.
- Archived / incomplete ledger cards skipped from reminder collect; trackers included; tray tap → `navigateToTab(router, '/(tabs)/cards')` (no second tabs shell). Hub `router.push` to `/cards/{id}` and `/cards/trackers/{id}` are **stack** drills.
- Refresh: hub inline when credit-card tiles exist; tracker-fail banner kept; detail + cycle log last-paint. Statement keeps last ledger (`error && !ledger`).
- Trackers are not in Add-transaction dropdowns / Home / Analysis (`listAccounts` is accounts table only). Names unique vs **all accounts + trackers**.
- Add payment / tracker form Save are FormFooter async handlers. Cycle log statement confirm / Fully paid tick use the existing cycle exclusive lock — do not invent another.
- Notes Delete leave-stack and delete-tracker file purge still hold. Tracker writes call `notifyBillTrackerBooksChanged` only — **no** `invalidatePaints*` under `features/billTracker`.
- Discardable `features/billTracker` with README host hooks. Excel Include masters uses the feature barrel. Empty Cards still has no Add (owner choice).

### Chrome (these two surfaces)

- No new hex in Budget / `ui/cards` / `features/billTracker` UI.
- Editor / reminder / Add payment sheets: `selectSheetStyles.sheet` + FormFooter `safeArea={false}`.
- Hub payment chips are `FilterChipStrip` (not copied chip CSS). Budget flow + category-board grains too.
- Motion: shared overlay mount; no `LayoutAnimation` on these surfaces.
- Due-soon warning icon uses literal `size={18}` (same number as `iconSize.chevron`) — not logged; parked restyle.

---

## 5. Tests — locked vs gaps

**Budget locked:** leftover parent vs slices; leftover hidden at ₹0; transfers ignored; refunds/counted walk; April Q2; stepper hide/future; `sub_blank` copy; Zod category message; flow chip counts; category filter; host hooks (category/sub/scope delete, no Analysis pill, Excel Budgets export, day-grouped sheet); `wouldExceed` unwired on save globs including `ui/components` + `storage/local`; pace today-included; TalkBack breakup vs transactions (`budgetCardPressAccessibilityLabel`).

**Budget untested dangerous paths:** Host-hook test does not grep wipe / schema ensure / Settings warning call sites (those hooks **are** present in code).

**Wrong-date/copy locks:** None found. `box.test.ts` April Q2 is Jul–Sep.

**Cards locked:** due-soon; hub BILL / blank last money; paint gate (cards-fail + trackers present stays inline); source chips; name clash; assertWrite; paid/tick maths; reminders (archived ledger); delete purge; Excel barrel; reminder FormFooter; notes parent href; `navigateToTab` helper; statement `notFound` / missing `closeIso` (`cardStatementLandingPaint`).

**Cards untested dangerous paths:** Settings bill-trackers last-paint is composed `listRefreshPaint` (shared tests); blank-statement due-soon while status is still `due_in` (code is correct).

---

## 6. Discardability

- Budget stays `features/budget/` with README host hooks. Do **not** move core ledger into `features/`.
- Bill trackers stay `features/billTracker/` with README host hooks. Do **not** invent a tracker paint cache. Do **not** call `invalidatePaints*` from tracker writes.

---

## 7. Parked (not findings — do not wire / do not start)

- `wouldExceedBudgets` (must stay unwired; tripwire test exists).
- Budget “Hide archived” toggle (Analysis-only on purpose; Budget unchanged).
- Cards hub T1/T2 in `docs/superpowers/specs/2026-08-26-cards-hub-maintainability.md`.
- Whole-app restyle / new design system.
- Do not invent a second Save lock, paint cache, FY-quarter helper, overlay shell, or FormFooter.

---

## 8. Owner questions

**None.** No new product fork to choose. The P2s have a clear gold sibling already on these pages (hub last-paint, cycle-log EmptyState, manage-list `listRefreshPaint`).

---

## 9. Stop

Fixes landed 2026-08-29. Parked items still unwired (`wouldExceedBudgets`, Budget Hide-archived, Cards T1/T2, restyle). Do **not** reopen the 12-module programme. Do not git commit unless the owner asks.
