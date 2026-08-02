# DeepSeek V4 Pro — prompt: build Analysis hub screens

Copy everything below the line into DeepSeek. **Attach screenshots** of the HTML prototype (`prototype/analysis/index.html` opened in a browser — Overview, Categories matrix, Cash-flow calendar, Compare, account → categories). Do **not** paste the HTML source as “code to port.”

---

## Prompt (copy from here)

You are implementing the **Analysis hub** for an Expo Router (React Native) expense app. Another engineer already wired the **Analysis** bottom tab and left a placeholder at `app/(tabs)/analysis.tsx`. Your job is to build the Analysis UI + domain logic in **new, separate files** so you do not rewrite or destabilize the rest of the app.

### Hard rules

1. **Do not break existing screens.** Touch only what Analysis needs. Prefer **new files** under clear Analysis folders. Allowed minimal edits: replace the placeholder body of `app/(tabs)/analysis.tsx`, register any new stack routes if required, export new modules from existing barrels if that is the project pattern. Do **not** drive-by refactor Home, Transactions, Settings, forms, or storage unrelated to Analysis.
2. **UI authority = shipped app + docs, not the prototype code.**
   - Follow `docs/UI.md` and `ui/theme/tokens.ts` (colors, fonts, space, radii, money polarity).
   - Reuse existing primitives: `Screen`, `AppHeader`, `AppPressable`, sheets/modals patterns, money formatting helpers, ledger-like transaction rows where they exist.
   - **Prototype screenshots** (attached) are the **layout / IA / interaction reference only**. The prototype is throwaway HTML in another language — **do not translate its CSS/JS structure into React Native**. Rebuild in RN using this app’s tokens and components so it looks like Home/Settings, not like a web page.
3. **Product authority = the spec.** Implement against:
   - `docs/superpowers/specs/2026-08-02-analysis-hub-design.md`
   - `.scratch/phase-a/issues/18-analysis-hub.md`
   Treat acceptance criteria in the issue as the checklist.
4. **Analysis is read-only visualization** of existing transactions. No new transaction types, no schema migration unless truly required (prefer none).
5. **Stack:** Expo SDK 57 / React Native / TypeScript / Expo Router. Read Expo v57 docs if unsure. Match existing import alias `@/…`.
6. **Keep code deep and small:** one clear Analysis domain seam for aggregation; UI stays presentational; storage is a thin read of transaction lines.

### What is already done (do not redo)

- Bottom tab **Analysis** between Transactions and Settings (`stats-chart` icon).
- Route `app/(tabs)/analysis.tsx` exists as a placeholder — **replace its contents** with the real Overview shell that composes your new modules.
- Floating tab bar allowlist already includes `analysis`.

### What to build (from the spec)

**IA:** Overview dashboard + report gallery → focused report screens (ship Variant A from the product discussion). No A/B/C prototype switcher in the app.

**Global chrome (Analysis shell):**
- Grain: Day | Week | Month | Quarter | Year
- Last **4** periods, columns **newest → oldest**, with human range labels (week = date span; quarter = month span)
- Account filter: All accounts | one account
- Year/Quarter follow profile `fy_start_month` (same idea as Home)
- Overview type chips once: I+E | Income | Expense | Transfer (do **not** duplicate on Trends)

**Overview:**
- Always three cards: Income, Expense, Transfer — each shows **amount (count)**
- Transfer card: **₹0 / (0)** when All accounts; real volume+count when one account selected
- Net = Income − Expense (transfers never mixed into I/E)
- Top 5 categories, Top 5 biggest changes vs prior period
- **All** account cards; tap → category matrix **scoped to that account**
- Reports gallery entries for: Categories, Trends, Accounts, Tags, Payees, Payment modes, Top spends, Cash-flow calendar, Transfers, Compare periods

**Categories matrix (hero):**
- Expense | Income toggle
- Category rows expand to subcategories; roomy tap targets
- Cell tap → bottom sheet of matching transactions → can open existing transaction detail
- Transfers never appear in category I/E matrices

**Trends:** always Income + Expense + Transfer series for the 4 periods (no second type-filter strip). Same All-accounts transfer = 0 rule.

**Cash-flow calendar:** monthly grid only (independent of grain); each day shows E / I / T amounts; month stepper; day tap → txn sheet.

**Top spends:** largest transactions in the newest period.

**Compare periods:** pick two periods from the current last-4 → side-by-side amounts + net (P1 − P2), including category rows.

### Suggested file layout (new files — adjust names to match repo conventions)

Create something like (names illustrative):

- `domain/analysis/` — pure aggregation: period buckets, matrix, rankings, calendar day cells, compare, transfer portfolio rule. Unit tests here.
- `storage/local/` — thin read helpers that return analysis lines for a date span (or extend existing transaction reads carefully without breaking callers).
- `ui/analysis/` — chrome, overview cards, gallery, matrix, calendar, compare, drill sheet, hooks.
- `app/analysis/` or stack routes under existing patterns — focused report screens if they should not all live inside the tab file.
- Keep `app/(tabs)/analysis.tsx` as the tab entry that mounts Overview + navigation into reports.

### Reuse (look up before inventing)

- `domain/dates` / home period + `fy_start_month` for windows
- `domain/money` formatters and period-stat ideas (do not mix transfers into I/E category totals)
- `useTabBarScrollPadding` for scroll bottom inset
- Existing transaction list row / detail navigation patterns
- Dark navy theme from tokens — no new purple/light themes

### Testing

- Unit-test the **domain analysis seam** (buckets, matrix, transfer exclusion, All-accounts transfer = 0, compare nets, FY quarters). Follow existing Jest domain test style.
- Do not add brittle UI snapshot tests for the first pass.

### Deliverables

1. Working Analysis tab: Overview + gallery + key reports (matrix, trends, accounts→scoped matrix, calendar, compare, top spends, transfers).
2. New files only where possible; minimal edits to shared allowlists/routes already prepared.
3. Short note of what you changed and how to manually verify.
4. If something in the screenshots conflicts with the spec, **prefer the spec**; if screenshots conflict with `docs/UI.md`, **prefer UI.md + tokens**.

### Explicitly out of scope

- Budgets, CC statement viz, Excel export of reports, prototype HTML port, editing the A/B/C HTML prototype, refactoring Home/Transactions/Settings, Online/sync.

### Visual reference reminder

Use the **attached prototype screenshots** for structure and density (filters, cards, matrix columns, calendar cells, compare table). Rebuild with this app’s React Native UI system. **Do not copy HTML/CSS/JS from `prototype/analysis/`.**

---

## How you (human) should use this

1. Open `prototype/analysis/index.html` in a browser.
2. Screenshot: Overview (with I/E/T cards), Categories matrix, account-scoped matrix, Cash-flow calendar, Compare periods, Trends.
3. Paste the prompt above into DeepSeek V4 Pro.
4. Attach those screenshots + optionally attach the two spec markdown files as context.
5. Point DeepSeek at the repo (or zip of relevant folders: `docs/UI.md`, tokens, `app/(tabs)/analysis.tsx`, Home for patterns, `domain/dates`, `domain/money`).
