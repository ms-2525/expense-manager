# Expense Manager — As-Built Implementation Inventory

**Purpose:** Describe what the app **actually does today** — screens, controls, options, edge cases, architecture seams, and gaps.  
**Not this file:** Product intent and future rules live in `PRD/PRD.md`. When they disagree, **code wins for “what ships now”**; **PRD wins for “what we still need to build.”**

| Meta | Value |
|------|--------|
| **Document type** | Implementation inventory (as-built) |
| **App name (UI)** | `Where'd my money go (WM$G)` (`APP_NAME`). Short mark **WM$G** (`APP_SHORT_NAME`) on SMS permission copy + Excel creator / template title + full-backup file prefix. Source: `domain/branding` (re-exported `ui/branding.ts`). |
| **Stack** | Expo ~57 (RN) · TypeScript · Expo Router · NativeWind · expo-sqlite · Manrope · Zod · date-fns |
| **Data path today** | **Offline SQLite only** (Offline/Online picker **hidden**; first launch auto-selects Offline; onboarding code retained for later Online) |
| **Schema** | `SCHEMA_VERSION = 38` (`storage/local/schema.ts`) — through v27: … v25 `categories.is_investment`; **v26** `user_profile.card_payment_reminder_*` (Android daily tray); **v27** `recurring_template_tags`; **v28** `budgets` (discardable `features/budget`); **v29** `bill_trackers*` (discardable `features/billTracker`, CREATE IF NOT EXISTS, no wipe); **v30** `cashback_rate_set` on transactions + recurring_templates (blank ≠ 0%; ALTER + mark existing `% > 0` as set); **v31** partial unique index `idx_transactions_recurring_occurrence` (one recurring post per template + date); **v32** `cashback_cap*` (discardable `features/cashbackCap`, CREATE IF NOT EXISTS, no wipe); **v33** `sms_mappings` (discardable `features/smsMappings`, CREATE IF NOT EXISTS, no wipe); **v34** drops the retired SMS autofill tables; **v35** `payee_aliases` (discardable `features/smsPayeeAliases`, CREATE IF NOT EXISTS, no wipe); **v36** `reward_point_value_paise` on accounts + transactions (discardable `features/rewardConversion`; ALTER NOT NULL DEFAULT 100 if missing — additive, no backfill; existing rows read neutral ₹1.00). **v37** `bank_check_days` (one bank amount per account per day; CREATE IF NOT EXISTS, no wipe, transactions unchanged). **v38** `minimum_balance_minor` on accounts (non-card floor for the header Remaining line; nullable ALTER, blank = no floor, no backfill). New installs: CREATE is the full current schema. Existing device DBs: `runMigrations` upgrades in place and stamps `schema_migrations` after **each** step (so a later throw cannot re-run v19 card-opening sign flip) — do not squash data-rewriting versions even though the app is not in a store. Dev: wipe local DB for hard CHECK/DDL changes when CREATE is source of truth (see schema comments for which versions ALTER). |
| **Last inventory** | 2026-12-26 (schema **36**; motion gap audit — shared in-place/Modal fade + disclosures; reward point conversion shipped) |
| **Related** | Requirements: `PRD/PRD.md` · **UI/UX theme:** [`docs/UI.md`](UI.md) · tokens: `ui/theme/tokens.ts` · Agent rules: [`AGENTS.md`](../AGENTS.md) · Owner-facing tour: [`docs/Expense-Manager-User-Feature-Guide.docx`](Expense-Manager-User-Feature-Guide.docx) (plain extract [`_guide_extract.txt`](_guide_extract.txt); rebuild `python scripts/build-user-guide.py`) · Depth: §6.4 · Legacy pointer: `prototype/ui-screens/UI_DECISIONS.md` |
| **PRD policy** | **`PRD/PRD.md` §0.1** — this file is the **only** as-built inventory; **must be updated** whenever user-visible behaviour ships. Feature is not done without that update. |

---

## 0. One file policy (locked)

**Keep a single `docs/IMPLEMENTATION.md`.** Do not split into multiple implementation docs without explicit owner approval (`PRD` §0 / §19.3).

Do **not** duplicate PRD product rules here. Link to PRD section numbers for “why / target.”

---

## 1. Status matrix (PRD area → as-built)

Legend: **Shipped** = usable in app · **Partial** = UI or domain only · **Stub** = placeholder / alert · **Not built**

| PRD area | Status | Notes |
|----------|--------|--------|
| App shell, dark theme, Manrope | **Shipped** | Tokens in `ui/theme/tokens.ts` (`moneyFlow`, section accents); `Screen` subtle vertical canvas gradient |
| Card gradient chrome | **Shipped** | `expo-linear-gradient` + `GradientSurface` / `cardGradients` — user navy diagonal; system slate; Settings groups + manage rows + AccountCard |
| Offline / Online **choice** | **Hidden** | First launch auto-saves Offline (`SHOW_DATA_MODE_ONBOARDING=false`). `/onboarding` UI kept for later; deep link redirects to tabs. Online not cloud-wired. |
| Accounts CRUD + opening + as-of | **Shipped** | Delete = two-step WarningDialog |
| Bank check | **Shipped** | Dashed **Bank check** after the month list on every account (bank, cash, wallet, credit card). One saved bank amount per account per day. The app figure is that account’s balance through the day (same signed balance the account already shows, including a credit card). Match: green card, centered **Reconciled**. Under the bank date, a **Same date** mark shows when the app balance is from that day. When it is from an earlier last transaction, a gold line says “App balance is from {date}, the last transaction.” When nothing is posted on or before the bank date, that line names the opening-balance date. Mismatch: red card, centered “App is {amount} more/less”, app figure in red. Popup: date, bank amount, and a read-only **App** figure for that date (same signed balance; positive green, negative red). Changing the date updates the App figure, and the first open shows that date’s figure. Changing the date leaves the bank amount as typed and only the App figure becomes that day’s balance. The bank amount shows the same +/− as the App figure, and is green or red by sign. Two centered lines say “This day already has a figure of {amount}.” and “Save updates it.”, with that amount green or red. Cancel / Save / Delete. A date before the account’s opening date cannot be saved. **The tick:** when a saved day matches, one transaction shows the existing green tick, on that account only. If that day has a transaction, it is the **top row of that day** (later time above earlier time; a row with no time sits at the bottom). If that day has none, it is the top row of the latest earlier day that has a transaction. A transaction after the bank day does not take that tick. A bank day with no earlier transaction ticks nothing. Two transactions on the chosen day: only the top one. A transfer shows it only on the account whose day matched; the other account’s lists do not gain it. **Two reasons, one tick:** the row shows the tick when the owner ticked it by hand **or** this account’s bank day points at it. Editing the amount so the day stops matching, or deleting the day, removes only the bank reason — a hand tick stays, and un-ticking by hand does not hide a matching day. The same visible rule drives the account header / Recent last-txn tick and Home’s account-card last-txn tick. Global lists (Transactions tab, Search, Analysis) keep the hand tick only, and Search’s Reconciled filter is unchanged. Nothing is stored on the transaction; the flag stays the owner’s own. Full backup restores the days. Excel unchanged (no new column). A failed reload keeps the last list. |
| Account types CRUD + card flag | **Shipped** | System types cannot delete |
| List order A→Z / Z→A / drag | **Shipped** | Accounts, types, all master lists (subs within parent). **A→Z = same path as drag:** domain plan → paint immediately → dense `reorder` (not a separate “wait on DB then re-list” path) |
| Display date / amount formats | **Shipped** | Detail screens; auto-save on tap; load failure + Retry; save rolls back |
| Settings IA (groups → tiles) | **Shipped** | Data (blue) / Display (orange) / Masters (green) / **Intelligence** (purple) / **Security** (pink). Intelligence: **Recurring** + **SMS Helper** (Android). **SMS mappings** code is in place but **off** (`SMS_MAPPINGS_ENABLED = false`) — no tile until the owner asks. Security: **App PIN**. Backup & Restore under Data. |
| Masters: categories + subs | **Shipped** | Global **or Account-wise** (scope switch); Others protected; **emoji** icons; subs **grouped by parent**; expense categories can mark **Investment** (`is_investment`, reporting only) |
| Masters: modes / tags / payees | **Shipped** | Global **or Account-wise**; modes/payees emoji; tags name-only (**UI `#` prefix**, DB bare name); empty tags/payees until user adds — empty list is shared `EmptyState` + **Add …** |
| Masters: cashback rates | **Shipped** | Global **or Account-wise**; `percent_bp` identity; starters 1–5%; txs store number not FK; chips + free type on form; live cashback ₹; empty list = `EmptyState` + **Add cashback rate**. Header **shield** (top right) → **Cashback cap rules** (`/settings/cashback-cap-rules`); **swap-horizontal Reward conversion** ring **left of** the shield → `/settings/reward-conversion` (ring omitted when `REWARD_CONVERSION_ENABLED` is false). |
| Unified emoji icons | **Shipped** | Pure normalize in `domain/masters` (`normalizeMasterEmoji`); picker presets in `ui/emoji/masterEmoji`; **storage write** via `normalizeMasterIcon` → domain |
| Shared manage-list chrome | **Shipped** | `ManageListToolbar`, `ManageSortableList` (gradient rows: custom vs system), `useManageSortableList` (inject `getSortKey` / optional partition + `reorder`), `useReorderWriteChain`, `MasterEditorModal` (name box = form `TextField` 16px / `fieldBorder`; emoji in the value row), `SimpleMasterManageScreen` (tags/payees/modes/cashback rates), `ManageListEmpty` (true empty = `EmptyState` + **Add …**; search miss = **No matches**). First-load fail → `LoadErrorState` (never **Add tag** on a failed load). Refresh fail with rows keeps the list + inline error (`listRefreshPaint`). The account-wise doorway (`MasterAccountPicker`) does the same: spinner only on the first visit, and a failed return keeps the accounts with the error in red. `MasterScopeGateShell` full-screen error only before the first successful scope read. |
| Starter seeds | **Shipped** | Categories + payment modes (emoji) + cashback rates 1–5% + system Others/types |
| Home overview + account cards | **Shipped** | Period dropdown + `<>` steppers; period-flow **2×2** single-line EXP · INV / INC · TRF (shared reporting SSOT); period remembered on profile |
| Transaction list kind tag | **Shipped** | Shared ledger card kind line shows **Investment** (orange) for expense + investment-category flag; stored type remains expense; Global / account ledger / search / analysis drill use the same card. Signed cashback ₹ sits under the txn amount on that same card when a % is set (including **0%**); amber pill too — `5%*0.25 CB` when the stored point value is not ₹1.00, plain **N% CB** at ₹1.00, bare **0% CB**; blank / no rate omits both — never **No CB**. View-only detail, txn form, and Recurring form live ₹ use the same helpers (`formSignedCashbackMinor` / `liveCashbackDisplay`) with the stored or live point value. |
| Transactions tab (global recent) | **Shipped** | Tab **Home · Transactions · Budget · Analysis · Cards · Settings**; ledger-style rows with account context. First visit / nothing to show uses `LoadErrorState` + Try again. Refresh fail with rows already painted keeps the list + inline error (`listRefreshPaint`; same gate as Settings → Accounts). |
| Analysis tab (reports hub) | **Shipped** | Hub overview + report gallery; stack routes `/analysis/report/[reportId]`, `/analysis/all-categories`, `/analysis/account/[accountId]`; pure aggregation in `domain/analysis` + `ui/analysis/*`; flow chip **All · Expense · Investment · Income · Transfer** on hub + flow reports (All = no type filter; Categories still omits transfers); dedicated **Investments** gallery tile — category matrix (investment-flagged cats only) + **Inflow / Outflow** KPI + view pills (outflows · inflows · net). **Cash-flow calendar:** default **Type** view (Income / Expense / Investment, up to 3 lines + 3 dots); toggle to **Cash flow** (Inflow / Outflow / Net). The shared Analysis period bar is **hidden** here — month arrows (and swipe) change the month; Account + Category chips stay. Type view KPI fold is a **locked** matrix (Inflow / Outflow / Net × Income / Expense / Investment, amount + `(count)` at regular type). Do not revert to three cards. Cash flow view chips stay one amount. Tap a type column or a cash-flow chip to open the same **full-page** transaction list (`/analysis/transactions`) as a day cell, filtered to that kind for the visible month. Tapping a row opens the view-only transaction; **Back returns to the same list at the same scroll place** and **rebuilds the list from the latest saved records** for that tap — a changed amount updates; a date/category that no longer matches, or a delete, **drops the row** (empty page if none left). **Load next** rows already shown stay on that Back. Same full-page list on hub Top categories, All categories, matrix cells, calendar day/chips, and **Payees · modes · tags** ranked rows (Payees | Modes | Tags chips; No payee / No payment mode / No tags buckets included) (one `useAnalysisTransactionSheet`, pushing `/analysis/transactions` with the tap query; the route rebuilds from live lines). **All categories** also paints a **Category share** donut above the list — top 8 categories + **Others** (`react-native-svg`; token colours in `ui/analysis/categoryDonut.ts`); slices at 5%+ show an outside **%** in that slice’s colour with a leader/arrow; drag around the ring to rotate; slices are **not** tappable (open a category from the list). List rows carry the matching legend colour dot (grouped rows slate). The **Categories** report adds a **Category trend** line chart below the matrix — it plots the rows on screen, period by period: the Category chip selects one category, **All categories** is the total line, and a one-period window shows a single dot (`react-native-svg`, current type's token colour); the chart uses the matrix's per-period width and **scrolls horizontally** when the window is longer than the card. The plot shows a **pinned Y-axis** (amounts) and a **bottom X-axis** (periods); Y labels round to thousands as **2k** / **100k** (not L/Cr, no rupee sign). Drill list chrome matches the Transactions tab: Screen `background` canvas + `LedgerTxnDivider` between cards and standard screen-width card inset (`TransactionDrillPage`; no overlay card). Category / calendar / matrix drill pages page **40** at a time (`ANALYSIS_SHEET_PAGE_SIZE`) with **Showing N of M** + dashed **Load next 40** (`LedgerLoadNextButton`) — do not silently `.slice(0, 40)` when opening. Portrait day cells: exact digits, **no grouping commas**; landscape (phone-rotate button, 25% chrome / 75% grid) uses Settings amount format and **locks the phone to landscape** (`app.json` orientation `default` + runtime lock; other screens stay portrait). Tapping a day or Type/Cash-flow chip **keeps landscape** and hosts the same list (`AnalysisTransactionPane`) in the 75% pane (not a second Modal). Rail / Android Back closes that list first, then the wide view. Opening a transaction still goes to the portrait view-only page; **Back restores landscape and that list**. Landscape day cells keep a min height so three Type lines stay in the cell; a 6-week month scrolls instead of crushing rows (do not set landscape `minHeight: 0`). Calendar grid uses the same 12px screen inset as the rest of the page (edge bleed clipped Monday/Sunday). Rotation needs a **native rebuild + reinstall** (`expo-screen-orientation`); Metro reload is not enough. Without that binary the wide overlay still opens and the phone stays portrait. Trends / Transfers / trend-chart “portfolio zero” copy uses the profile currency symbol (`analysisZeroAmountCopy`), not a hardcoded ₹. Trends **Period totals** use exact `MoneyText` (Settings grouping) for Income / Expense / Investment / Transfer — compact k/L/Cr is chart-bar only. Chrome: All-accounts / All-type chips use official action blue; period field uses Home icon sizes; picking a **credit card** (billing day set) on the account chip sets the period field to that card’s **statement cycle** as custom (cycle containing the period-field **start** — August + cycle day 15 → 16 Jul–15 Aug) so cashback totals and the transaction list use that cycle; ‹ › then step previous / next statement cycle (newer hidden on the open cycle); **All accounts** / a non-card / a card with no billing day returns to **month** grain (restores the month ‹ › offset if we had one before the card); custom-range Cancel · Apply sit in the overlay footer; period ranges and the window navigator say **to**; Transfers subtitle is the human window (not raw ISO); Accounts mini-bars **Inc / Exp / Inv / Trf**; cash-flow gallery tile says Type vs Cash flow. Transfers stay **off** the hub gallery tiles; keep `/analysis/report/transfers` (deep-link only). Do not add a Transfers tile unless a later session asks. Do not merge Home vs Analysis period engines. **Quarter** (and Budget Quarter / Half-year) use Settings FY via `domain/dates` `fyChunkRange` — April Q2 is 1 Jul–30 Sep; do not add a second quarter calculator. Refresh fail with accounts already painted keeps last numbers + inline error (`listRefreshPaint`). First visit / no accounts uses `LoadErrorState` + Try again. Spinner only before the first successful paint. **Hide archived accounts** (default off = include) is a round header-right button on every Analysis screen (same ring as Home **+**; one tap on/off, no popup). Search still uses the labeled switch in Filters. Off: archived history and grey-pill pots are in All-accounts, the chip, and the Accounts report so the cards add up. On: those lines and pots drop together. Session-only — not a Settings/SQLite pref. Budget always includes archived and has no such switch. Custom / 1-period Top categories hides “vs prior”. **Cashback** (earn): when cap rules apply, **Cap buckets** section first (a failed reload keeps buckets already shown and puts the error above them; the full error card shows only when no buckets have loaded) (grouped % + one RAW / REV / NET **matrix**: Total row plus slices that have days vs the Analysis window — previous dates, **Current Period** (with its date range), later dates; skip empty and skip Current Period when it is the whole cycle; ₹0 when the slice has days but no cashback; FIFO same as the green total; tap to edit reversal override). Then % summary on top (count + ₹ on one line, including **0%** and **No cashback** as different rows) + date-wise Global list below (signed cashback ₹ under the amount when a % is set — same as every ledger card; omit when blank, no **No CB**; day header Net + that day’s CB). Report total uses **net** after caps for this Analysis window (FIFO: earlier dates in the cap period keep the cap first; unlisted % stay uncapped). Tap a % row filters the list to that rate (tap again clears). With reward conversion, the By-rate panel splits per stored `{ %, point value }` pair (`5%` stacked with `1 pt = ₹0.25 · effective 1.25%`); tapping a pair filters exactly that pair; the **Cashback %** filter sheet stays nominal (one `5%` chip) and the flag-on By-rate sort is nominal % → effective → count. Type chip **All · Expense · Investment · Income** (no Transfer). Purple **All cashback** chip next to Account — multi-select % / No cashback; empty = all; filters summary + list. Same price-tag ring as Cashback rates (Apply cashback %). List shows every matching txn (no Load next; totals stay the full set). **Back from a tapped row stays at that scroll place** (Cashback amount, Top spends, Transfers — same `useRestoreTxnListScroll` as Search / Global Transactions / account ledger). Full-page drill lists stay mounted on Back (scroll + Load next kept); the landscape calendar pane restores its scroll + Load next snapshot from `useAnalysisTransactionSheet` and rebuilds rows from live lines. Cap buckets keep last paint on Edit/Back (`useSoftRefreshLoading`) — do not swap the list for a spinner. Opening Cashback amount / Cashback rates waits for the stack push (`useEnterTransitionReady` + `SheetEnterShell`) before SQLite. Changing period, account, type, All cashback, or Hide archived **keeps the period field and chips** and shows a spinner in the list until the window matches, then fades the body in (`MotionView`) so overlay ‹exit› is not eaten by hundreds of cards. Apply cashback % (price-tag) uses the same enter shell, then a spinner, then the tick list. Blank on the form = no rate; typing **0** = 0% applied. Old saved 0s are no rate. Matrix title row (Categories / Investments / Cashback rates) is centered. Period/account columns stretch to fill leftover width (min 104px; still scroll when they overflow). Each matrix row keeps the name cell and the amount cells the same height — do not stack label vs data columns independently (`analysisMatrixChrome` / `cashbackRatesRowHeight`; calendar Type KPI, Budget pace, and Cap buckets are one flex row per logical row). **Cashback rates** gallery tile sits **after Cashback**: Categories | Payees chips (both action blue) on the same row as All accounts; rows = cat → expand sub (incl. No subcategory) or payee → expand payment mode (incl. No payment mode); columns = accounts that used a cashback % in the window; first column shows **N of M** (cashback txns of all spends on those columns in the window — follows the account chip); cell = large **%** per `{ %, point value }` pair + small **×count**, with the conversion sublabel `₹0.25 → 1.25%` under a non-neutral pair (another pair is the next line); at ₹1.00 pairs merge so the matrix still matches the pre-feature `%` desc / count order. Global masters = one matrix; Account-wise (that tab’s own scope) = stacked single-account blocks. Same Analysis period field (grain + ‹ ›) is the window on hub and reports that do not show the N-periods chip. Categories / Investments / Trends / Compare / account matrix show **N periods** and use last-N ending at that period. Same account chip. Tap a % → the full-page `/analysis/transactions` list (that account + % + cat/sub or payee/mode). Tap a subcategory, payment mode, or parent name → the same full-page list for all column accounts, including 0% spends (not blank %). No ₹ here — earn stays on Cashback. No type / period-count chips. Cash-flow calendar month follows the profile FY after load (not stuck on the April-FY seed). No PDF / print. **Apply cashback %:** price-tag ring left of Hide archived on Cashback **and** Cashback rates opens Search chrome (`/analysis/cashback-rates-apply`) -- tick matching spends, that account's % chips (Account-wise = pick one card), Apply + confirm. Pre-seeds Expense, the period on the period field (Month = that month — not last-N), and No cashback %. Count row + Apply show how many spends are ticked. Funnel Cashback can switch to Has a % or a specific rate to overwrite. Transfers never get a rate. Write is the same Cashback % field as Edit. A failed reload keeps that tick list and shows the error inline; full-screen Try again only when nothing is loaded yet. |
| Cards tab (credit-card status) | **Shipped** | Viz-only hub + statement detail; pure domain `buildCreditCardStatus`; open + 12 closed; FIFO/CF; incomplete badge; archive collapsed. Cycle **cashback** box shows **net** after cap rules when configured (per-txn ledger captions stay raw). Source cycle **All / Accounts / Trackers** on the Cards title line (`FilterChip`, default chip type, smaller than the title; **Trackers** Intelligence purple; totals, not payment-filtered). All-cards picker + Paid/Due soon/Overdue stay. Cached credit-card tiles paint while bill trackers still load; a tracker load failure keeps those tiles and shows **Try again** (`cardsHubPaintGate`). A later credit-card refresh fail keeps last tiles + the same inline **Try again**. A credit-card load fail with **no** ledger tiles still keeps **tracker** tiles + inline Try again. Trackers-only keeps last tracker tiles if a later tracker load fails. Card/tracker detail and the cycle log keep last cycles on refresh fail + inline error; full-screen `LoadErrorState` only when there is nothing to show (no cards **and** no trackers). Orange due-soon warning (last statement still due, pending ≥ ₹1) and red overdue warning (last statement overdue, pending ≥ ₹1) share the same rule for accounts and trackers (`showHubDueSoonWarning` / `showHubOverdueWarning`). |
| Bill trackers | **Shipped** | Discardable `features/billTracker`. Not an account — never in transaction dropdowns / Home / Analysis / Excel accounts. Settings → Accounts **Bill trackers** doorway → master list (name, emoji, billing day, grace). First-load fail → `LoadErrorState`. Refresh fail with rows keeps the list + inline Try again (`listRefreshPaint`; same gate as Settings → Recurring / Cards hub). Add/Edit live helpers match the account card form (`Statement period: …` and due-date example). Name field uses the same list-row emoji preview as `AccountForm` (`resolveAccountNamePreviewEmoji` — stored icon only). Form inset matches `AccountForm` (Screen 12px only — do not add a second `paddingHorizontal` on the scroll). Cards tiles: last + current like ledger cards (no outstanding). Tracker last box omits Due · Paid · Pending when the statement amount is blank. Tracker tiles only: purple **BILL** corner fold (`cornerRibbon`; ledger cards stay unmarked). All-cards picker: tracker rows are a purple well (`SelectField` `rowAccent` Intelligence) plus trailing **Bill** chip. Ledger rows keep the card icon. Tracker **detail** reuses `CardsCycleCard` (open blue, unpaid red, paid green / late): Due · Paid · Pending + Statement date · Due date · **Fully paid on** (no CF / charges / cashback). Fully-paid date = first payment day that covers the statement, else the tick day. Maths still win if the tick is off. Cycle log: three group cards — statement amount (auto-save; X clears), payment subcards, Fully paid toggle last (date on / clear off; **Toggle** / **Payments** pills for how it is paid). Auto-paid only when statement **and** payments exist and payments ≥ statement; otherwise tick only. Tick is sticky (maths never un-pays). One notes pad (text + files), read via the same `AccountNotesReadScreen` as account notes (notepad, hint strip, header Edit); **Delete notes** leaves the pad (`router.replace` to the tracker — not notes index/read). Names unique vs **all accounts** + trackers. Same Android bell (statement generated + daily until Paid). Full backup includes tracker tables. README lists host hooks. |
| Currency + FY settings | **Shipped** | Editable currency symbol/code; FY start month (drives Current financial year) |
| Home / global search entry | **Shipped** | Full-screen `/transactions/search` — fuzzy notes+T-id + full filter sheet |
| Amount calculator screen | **Shipped** | Tap any `AmountField` → full-screen calc (+ − × ÷, ±, tick/cross); domain-safe eval |
| Transactions / transfers / ledger | **Shipped** | Offline CRUD; T-ids; per-account ledger (By month + Recent); dual-account transfers; `status=sms` + `sms_body` on SMS save |
| SMS Helper (Android) | **Shipped** | `PRD/PRD.md` §29 — §5.20; three sync paths; live `expo-notifications`; inbox ↻ dialog; Settings header **OS permissions** popup (SMS read · Notifications · Battery unrestricted) |
| SMS payee aliases | **Shipped** | Discardable `features/smsPayeeAliases`. `SMS_PAYEE_ALIASES_ENABLED` default **true**. Settings → Payees Add/Edit aliases (SMS Helper chips). SMS Add fills Payee from exact whole-phrase name/alias. Off switch in `config.ts`. |
| SMS mappings (Android) | **Off (code kept)** | Discardable `features/smsMappings`. `SMS_MAPPINGS_ENABLED = false` — no Intelligence tile, SMS Add does not fill from mappings. Code, tests, `sms_mappings` table, wipe, and full backup stay. |
| Budget / Wayfinder | **Shipped** | Discardable `features/budget`. Tab **Budget** (calculator icon; after Transactions) (`app/(tabs)/budget.tsx`). Analysis has no Budget header pill — open Budget from the tab bar. Expense / Income / Investment `FilterChipStrip` with saved-row counts (parent + leftover slice; Recurring-style badge), then one **Categories** chip on the same sideways-scroll row (opens `BudgetCategoryFilterSheet`: wrapping `FilterChip` boxes with category emoji, multi-select, green/amber/red from the worst time-bucket; empty = all; one pick shows that emoji + name; several keep the Categories label and one count badge; trailing X clears; session-only; both views; time view hides grain wells that have none of the picked categories); header **grid-outline** (left of outline **+**) flips to category view (`BudgetCategorySection` — prototype C: one well per category, `FilterChipStrip` grain chips (Year → Day, Cards fill/outline, green/amber/red from that bucket’s parent bar, sideways scroll), one selected grain card titled with `formatBudgetGrainLabel`; category-header ⋮ acts on that parent). **calendar-outline** switches to time boxes. Session-only; default category. Period ‹ › is shared `BudgetPeriodStepper` (same grain offsets as time view). Linked scroll also selects that category’s grain chip (and the category filter chip when the target would be hidden). Each time box is a Home type-group panel (`AccountTypeGroupSection` stroke + radii — feature-local, not Home/calendar month nav): `surfaceAlt` header band for the grain title + Home period field; open body is a recessed `backgroundElevated` well (`budgetGrainPaint`) with inset `groupCardBoxStyles` cards (active parents take the `custom` blue rim so they do not melt into the bucket). Do not fill the well with `surfaceAlt`. Collapsed grain is **the header band only** (muted period label on the right; the whole band is the expand hit); the period stepper shows only when that section is open (Home field chrome: `space[52]`, `fieldBorder`; date line is Settings format via `budgetPeriodRangeCopy` — **Day** includes weekday ` · Wed` like Settings / Home Day; other grains are `formatIsoRangeForDisplay` with no weekday). Canvas gap between shells (`space[12]`) separates Day / Week / Month. ‹ › **hide** (equal-width spacer, same as Home — not greyed) when the neighboring box is outside that grain’s saved-card dates on the current tab (`budgetStepperBounds` / `budgetGrainCanStep`); never steps into the future. A span that already ended snaps the open header onto the last overlapping box. Empty grains start **collapsed**; lived-in grains start open. Parent cards use the same darker `groupCardBoxStyles` shell as Settings → Subcategories (`colors.surface`) plus the same header hairline; title row is emoji + name + optional display-only orange **`link-outline`** when 2+ parent budgets share the category (`BudgetLinkedMark`; open **Linked (N)** from ⋮) + % with a top-right vertical ⋮ (`ellipsis-vertical`) that opens `BudgetParentMenuSheet` (Attach chrome: **Add sub-category**; **Linked (N)** when 2+ parents share a category). Start and end sit as Subtext under the parent name (`Start: 20 Aug 2026    |    End: No end`; Settings date format; `accentPurple` like last-txn / **Bal on** dates). Spent / of limit (`fontSize.lg`, inner slices `base`) / remaining / 8px bar sit on the parent shell. Bar / % / Remaining / grain count pills are **green / amber / red** (`barColor` / `budgetCountPaint` — on-track is `moneyPositive`, not `primary` blue). Expense/investment: integer % **&lt;75** green, **75–90** amber, **after 90** red (`moneyNegative`), **over the amount** darker red (`accentRed`). Income still 90% close / cleared. (no nested metric well; not squeezed beside +). Inner slices (named subs + leftover) use denser lighter `GradientSurface` `custom` and repeat dates **only when they differ** from the parent (`budgetFillShowsDates`). Sub Add/Edit dates are editable and bounded by the parent card (`DateField` min/max + `assertWrite` `sub_dates_outside_parent`): start cannot be before the category start; if the category has an end, the slice must end on or before it (blank slice end inherits that end); if the category has **no** end, the slice may pick any later end or stay blank. Time box still copies the parent. Leftover matching uses the slice window — Fruit spend after a shorter Fruit slice fills leftover again. Parent date edits: slices that still match the old parent **follow**; tighter slices stay, clipped if the parent shrinks over them. Dashed not-active, no bar, **—** for %. No empty-sub paragraph — Add sub-category is **only** the parent ⋮ (BudgetParentMenuSheet). TalkBack: parent and leftover announce breakup; named subs announce transactions. The parent ⋮ opens **Linked (N)** in `BudgetParentMenuSheet`; that row then opens this Linked sheet. The Linked sheet lists each parent in a `groupCardBoxStyles` card with a centered `BudgetPill` (`label` only — `Day` / `Week` / `Month` / …) above the fill. Tap a Linked row closes the sheet, opens that time box if it was collapsed, and scrolls to that card (same measure + `space[8]` inset + 2200ms `groupCardBoxStyles.highlighted` flash as Settings → Subcategories). It does not open the transaction list. Tap a **budgeted sub card** opens the **full-page** `/budget/transactions` list. Replacing one Budget overlay with another waits `useOverlayHandoff` / `afterOverlayReplace` (same clock as category → subcategory on Add transaction). Nested date/category pickers on Add/Edit stay stacked. Cards category lists use the same `/budget/transactions` route (no second popup). Tap a **parent** or **All other sub-categories** opens a breakup overlay first (`CenteredOverlay` + `selectSheetStyles` pad; shared `BudgetSheetHead`: category emoji + `BudgetPill` grain in fill-bar tone + left-aligned fill / Spent / Remaining or Over by; each sub’s **plain signed net** in the clip; leftover breakup = unbudgeted subs only; dashed **Show all transactions** via `DashedFieldButton`; tap a sub row or **Show all** pushes `/budget/transactions`) with the title emoji and compact header (period and count on one line). Sticky **Edit budget** also on the breakup overlay footer for stored cards. Lists use leftover matching (refunds included, not counted-only), newest date first. Day groups reuse uildDaySections + `LedgerDaySectionHeader` (Transactions-tab pills; day net from this list’s cash-flow signed amounts; no date on cards under a header; Load next). Cards sit in the page scroll (no nested `SectionList`). List chrome matches the Transactions tab (`LedgerTxnRows` on `colors.background` + `LedgerTxnDivider` between cards and standard screen-width inset — not overlay `surface` with a gap). Analysis drill lists stay flat amount-desc. Sticky **Edit budget** on stored parent/sub cards only (`/budget/transactions` footer and **%** overlay footer). Leftover has no Edit. Tap **%** (including Day) opens `BudgetPaceSheet`: Analysis-style matrix of this grain plus strictly smaller boxes with **Budget** (allowed average; this-grain row = typed fill), **Spent** (counted shared over elapsed, today included), and **Safe** (remaining shared over remaining, today included). Overlay title is shared `BudgetSheetHead` with breakup (emoji + `BudgetPill` grain in fill-bar tone + left fill / Spent / Remaining). Matrix amounts sit above muted divisor captions (`(31 days)` / `(4 weeks)` / `(3 months)`) and scroll sideways if they will not fit. Integer paise (`budgetPaceRows`). Parent **⋮** stays Add sub-category / Linked — no Edit there. Does not prorate stored fill. One Add/Edit overlay (`CenteredOverlay` sheet pad + `FormFooter` `safeArea={false}`). Footer Cancel / backdrop use the same `useUnsavedLeaveGuard` + `UnsavedChangesDialog` as other editors — **only when dirty** (`isBudgetEditorDirty` + `snapshotsEqual`; empty subcategory/`end` are `''`, not `null`). Pristine Add or untouched Edit Cancel closes immediately. Amount uses `parseAmountToMinor` so calculator grouping (`5,000.00`) saves. Empty amount says **Enter an amount greater than zero.** Add sub-category with a parent but no sub says **Pick a sub-category** (not “need a category budget first”). A blank category says **Pick a category.** Picker labels use `masterOptionLabel`. Residual leftover: parent fill is the **typed** amount (all category postings). Remaining = fill minus counted spend (walk never below 0; extra credits do not enlarge Remaining). When the signed month net differs from counted Spent (any sign — e.g. an opening inflow that counted skipped), that net shows in muted brackets under Spent; when they match, no brackets. Pace overlay footer always explains counted Spent (Edit budget above that note on stored cards). Tappable % uses the fill-bar tone, not primary blue. When that parent has one or more sub slices, a last inner card **All other sub-categories (N)** uses leftover (typed minus those slices) for unbudgeted subs + no-sub; N is how many of that category’s sub-categories have no slice. No leftover card when there are no sub budgets, or when leftover fill is ₹0 (named slices use the whole parent amount — parent Spent then follows those slices only; other postings stay off the parent envelope). Leftover fill subtracts slices that overlap the open time box; when the parent is not in force (before start / after end) it still subtracts every slice so a fully assigned card does not grow **All other sub-categories**. Leftover is derived (not a stored row; tappable for leftover postings, no Edit). Active leftover inner cards use `GradientSurface` `system` (same slate as Settings → Categories **Others**), not the custom navy of named subs. Integer paise. Settings Investment flip warns then moves tab; master-scope switch warns then **deletes all** budget rows. Full backup includes `budgets`. Save paths do **not** warn (parked `wouldExceedBudgets` unwired). Refresh fail with saved cards already painted keeps last bars + inline error (`listRefreshPaint`). First visit / nothing to show uses `LoadErrorState` + Try again. Spec: `.scratch/budget-wayfinder/spec.md`. Prototype: `prototype/budget-wayfinder/` (flow lock — chrome is tokens + shipped components). |
| Recurring | **Shipped** | `domain/recurring` schedule + candidates; Settings → Intelligence → Recurring CRUD/pause/stop; catch-up full-screen **`/recurring-catch-up`** (Accept/Edit/Cancel, Accept all/Cancel all, Close=defer); posts `status=recurring` + template id; cursor never re-offers a posted/skipped date after Accept/Cancel in either order; freemium stub (ticket 12). No “from existing tx” in Phase A. |
| Excel import/export | **Shipped** | Hub: Import transactions · **Import masters** · Export; import-only template (no Accounts / no export-only cols; optional Payees `Aliases`); Transactions import; masters create-missing; export §14.4.1 + Include masters (**Accounts** + **Account Types** + **Bill Trackers** + **Recurring** + **Budgets** + six masters, Sort Order/Color included). Categories masters include **Investment** Yes/No (income + Yes fails validation). **PRD:** §14. Name: **Expense Manager** only. |
| Master Global/Account-wise scope | **Shipped** | Settings → **Master scope** (**five** toggles: categories & subcategories share one). Conversions clone/merge + re-point FKs (cashback no tx rewrite). **Option A:** Account-wise manage = tile → choose account → list; form resolves by §12.8 owner account; gears deep-link with `accountId` when known. First-load fail → `LoadErrorState`. After success, a failed refresh keeps the last toggles + inline error. Do not spin forever because the scopes record is empty. |
| Full app backup / restore | **Shipped** | `.embackup` create/share + restore replace; metadata only for attachment files (bytes via Attachments zip) |
| Transaction file attachments | **Shipped** | Form strip + fullscreen + detail + missing state; zip backup/restore; All attachments index (`showError` + `LoadErrorState` Try again when there are **no** rows; refresh fail with rows keeps the list + inline error; EmptyState when none; tap **T-12** / **Account notes · …** opens that transaction or note; filename still opens fullscreen; **Rename file** is `create-outline` on fullscreen only (form, view-only transaction detail, All-attachments preview — not the All attachments list rows) — label only, extension locked, disk stays `attachments/{uuid}`; Share / Open copy to cache as `original_filename` (with extension) so the system sheet is not the UUID bin; photo fullscreen also has top-bar **Open in system app** (same VIEW handoff as PDF) and floating **− 100% +** (tap % to reset; pinch/double-tap still work; same zoom library); form Edit applies on Save, detail / All-attachments preview save immediately; list reloads when you come back) — `PRD/PRD.md` §30 |
| Account notes pad | **Shipped** | One pad/account; Settings + months-hub + **Cards card-detail header** entry (`AccountNotesIconButton` + `useAccountNotesEntry`); read→edit (`ViewOnlyHintStrip` on read); doorway **and read/edit** load failure show `LoadErrorState` + Try again (`notesReadPaint` — never an empty pad); **Delete notes** leaves the pad (`router.replace` to the account — not notes index/read, which bounce empty → Edit); Save still `back()`; attachments DRY with txn caps; ticket **19** |
| Online auth + sync | **Not built** | Mode flag only |
| Freemium / PIN | **Partial** | **App PIN shipped (12A)**. Freemium create limits = stubs; real paywall in ticket **12** |
| Transaction search + filters | **Shipped** | Shared host: Home, Transactions tab, account ledger (account pre-selected), form link picker |
| Unsaved leave guard | **Shipped** | Dirty forms prompt stay / discard on Back **and** footer Cancel (`UnsavedChangesDialog`: Keep editing blue, Discard red — same `dialogActionPaint` as every popup) |

### 1.1 Reward point conversion (discardable `features/rewardConversion`)

**Shipped.** One point value per account (`1 pt = ₹X`, default ₹1.00) for cards that earn points, not rupees. Cashback ₹ = amount × cashback % × point value everywhere (ledger captions, cashback-report day totals, card cycle box, caps, Excel calculated amount). **No points wallet** and **no per-transaction override**.

- **Formula:** `convertedCashbackAmountMinor = roundHalfAwayFromZero(amountMinor × percentBp × paise / 1_000_000)` — one round, **same half-away-from-zero as the amount calculator** (a ₹0.50 refund at 1% is −1 paise, not IEEE −0). The 2-arg `cashbackAmountMinor` (amount × %) is the identity at ₹1.00 and stays the flag-off / discard path. Effective rate is display-only (`roundHalfAwayFromZero(percentBp × paise / 100)`). Cap rules still match **card + nominal %**; the cap ₹ is the converted amount.
- **Screen:** Settings → Cashback rates header **swap-horizontal** ring → `/settings/reward-conversion`. Live accounts; Global cashback master = all, Account-wise = accounts with ≥1 scoped rate; archived hidden; optional group-by-type headers/filter. Rows read `1 pt = ₹0.25` (`₹1.00` muted). Tap → editor sheet (`1 point = ₹` decimal field; blank = ₹1.00; Zod 1–100,000 paise): **Save** writes the value only; **Apply to existing cashback (N)** (hidden at 0) opens a WarningDialog (`N transactions on {account} will be updated to 1 pt = ₹… Cashback amounts will change.`), then one write saves the value and restamps every `cashback_rate_set = 1` transaction on that primary account (expense → outflow / income → inflow; **0% included**; transfers skipped; no `transactions.account_id`; templates untouched).
- **Snapshot:** new manual / SMS Add / copy / recurring-post / Excel-import / **bulk Apply cashback %** transactions stamp the account's **current** value; recurring templates store no value (posts read live); editing keeps the stored snapshot unless the cashback % or primary account changes in that session. Writes keep stamping while the flag is off (display ignores stored paise until it is on).
- **Display:** ledger pill `5%*0.25 CB` (plain `5% CB` at ₹1.00, bare `0% CB`); form / detail Cashback % well `5%*0.25` with the signed ₹ as the field `valueAccent` and no caption; picker sheet rows stay plain `5%`. By-rate / matrix entries key by `{ % , point value }` (`1 pt = ₹0.25 · effective 1.25%` / `₹0.25 → 1.25%`) with pair tap-through; the **Cashback %** filter sheet stays nominal. Flag-on sort (even when every value is ₹1.00) is nominal % → effective → count — the only neutral UI change; at ₹1.00 the matrix pairs merge, so the matrix still matches the pre-feature `%` desc / count order. Flag off restores By-rate `|₹|`-first and the matrix `%` desc → count order.
- **Data / backup / Excel:** v36 additive column `reward_point_value_paise` on accounts + transactions (`ALTER … DEFAULT 100` if missing; no backfill); full backup carries both columns and restores old files as 100; Excel **Accounts** (export-only) column **Reward Point Value** and **Transactions** export column **Reward Point Value** (snapshot); transaction import headers stay unchanged (import stamps the card's current value).
- **Kill switch / discard:** `REWARD_CONVERSION_ENABLED = false` hides the ring, redirects the route, and restores pre-feature math / strings / By-rate `|₹|`-first sort; **writes still stamp** the live account value; stored paise stay. Deleting `features/rewardConversion/` + reverting the README host hooks leaves the app compiling (2-arg helpers stay). No down migration; do not delete `runMigrations` history.

---

## 2. Navigation map

```
/  (index)
├── mode == null  → /onboarding
└── mode set      → /(tabs)

/(tabs)
├── index          Home (Overview)
├── transactions   Global recent transactions
├── budget         Budget (Wayfinder)
├── analysis       Analysis hub (overview + report gallery)
├── cards          Credit-card status hub (viz-only; mixes bill trackers)
├── settings       Settings root
└── accounts       (legacy redirect) → /settings/accounts

/analysis
├── report/[reportId]     Named analysis report body
├── all-categories        Full category list
└── account/[accountId]   Per-account analysis drill-down

/cards
├── [accountId]    Statement cycles for one credit card (stack detail)
│   └── statement/[closeIso]   One closed (or open) cycle detail
└── trackers/[trackerId]
    ├── (index)            Tracker cycle list
    ├── cycle/[closeIso]   Tracker cycle log
    └── notes              Tracker notes pad (index / read / edit)

/accounts
├── new            New account
├── [id]/edit      Edit account
├── [id]/ledger    Account ledger (By month list / month detail / Recent 50+Load next)
└── [id]/bank-check  Bank check list for that account (button after the month list)

/transactions
├── new            New transaction (?accountId= / ?smsFingerprint= / ?copyFrom=)
├── search         Full-screen search + filter sheet (?accountId= / mode=link)
├── [id]/index     Transaction detail (read)
└── [id]/edit      Edit / delete transaction

/settings/*
├── currency · date-format · amount-format · financial-year
├── backup-restore              Excel + Full backup + Attachments hubs
├── excel                       Template · Import tx · Import masters · Export
├── excel-import                Transactions import wizard
├── excel-import-masters        Masters import wizard
├── excel-export                Export summary → share
├── full-backup · full-backup-create · full-backup-restore
├── attachments · attachments-backup · attachments-restore · attachments-all
├── accounts · account-types · categories · subcategories
├── payment-modes · tags · payees · cashback-rates · cashback-cap-rules · reward-conversion
├── master-scope                (five Global/Account-wise switches; cat+sub paired)
├── recurring · recurring-detail · recurring-new · recurring-edit
├── bill-trackers · bill-trackers-new · bill-trackers-edit
├── sms-helper                  (Android) SMS Helper + OS permissions header
├── sms-mappings                SMS mappings live list (Android; **off** until `SMS_MAPPINGS_ENABLED`)
├── sms-mappings-suggestions    SMS suggestions (sparkle on the live list → Analyse)
└── app-pin                     App PIN (set / change / turn off)

/recurring-catch-up        Full-screen modal — catch-up review (app open)

/sms-inbox                 SMS candidate inbox (?accountId= for account scope)
```

**App PIN:** `PinLockProvider` wraps the app (root layout). Native splash stays until PIN on/off is known. Full-screen lock Modal when `pin_hash` is set and the session is locked, or when the PIN read throws (fail closed — Home must not flash). PIN Modal has its own `GestureHandlerRootView`.  
**SMS entry points:** Home header `SmsHeaderIconButton` (`HeaderIconButton` + badge) → `/sms-inbox`; account ledger header → `/sms-inbox?accountId=`; Settings → Intelligence → SMS Helper (`/settings/sms-helper`). `SmsProvider` wraps root layout (`app/_layout.tsx`).  
**SMS mappings:** **Off.** `SMS_MAPPINGS_ENABLED = false` — no Settings tile, no SMS Add fill. Code stays under `features/smsMappings/` (routes `/settings/sms-mappings` + suggestions). Turn on only when the owner explicitly asks. Silent Autofill is retired.

**Tab bar (visible):** **Home · Transactions · Budget · Analysis · Cards · Settings**.  
**Deep link legacy:** Tab `accounts` redirects to Settings → Accounts.

### 2.1 Recurring (ticket 10) — as-built

| Surface | Behavior |
|---------|----------|
| **Settings → Intelligence → Recurring** | Only Phase A path to create/edit/pause/stop templates. List amount uses the same signed polarity + colour as catch-up / global ledger cards (`recurringListAmountDisplay`). List chips **All / Active / Ended / Paused** (`FilterChipStrip` + `recurringListFilter.ts`). **Ended** is not the calendar end date alone: last scheduled occurrence on or before end (`lastScheduledOccurrence` / `recurringScheduleHasEnded`) has been crossed (`today >` that date). Monthly 22 ending the 25th → ended after the 22nd; monthly 22 ending the 20th → last due is the previous 22nd. Paused (Active off) wins over Ended. Icon well is green / amber / red for Active / Ended / Paused; Ended and Paused show a matching pill. Empty filter uses `EmptyState` (not “No recurring templates”). First-load fail → `LoadErrorState`. Refresh fail with templates keeps the list + inline error (`listRefreshPaint`). Header catch-up opens unless a **successful** count load said 0 (`settingsCatchUpDoorOpens`). |
| **Template detail** | Read-only `RecurringTemplateForm`; same `ViewOnlyHintStrip` as transaction detail and account notes read (“View only page · Tap Edit…”). Detail/Edit load archived pots so a paused rule still shows the account name + grey pill (`includeArchivedAccounts`). New template stays live-only. Catch-up does not post to archived (already paused). |
| **Template form** | Income / expense / transfer; patterns daily, weekly once/multi, monthly once (day 31 → last day), annually; start required; end optional; Active toggle (pause); amount calculator + category-scoped subs; **tags** (`MultiSelectPillRow`, same as Add transaction) so every future catch-up post inherits them. When End date is on, a read-only **Last transaction** date sits under Ends on (last scheduled occurrence on or before the end — same helper as the list Ended rule; live as pattern / start / end change). Link / files / SMS / reconciled stay off the rule. **Weekly (multiple days)** weekday pills stay on one row (Mon–Sun) via `WeekdayMaskPills`. Create/edit uses the same `useUnsavedLeaveGuard` + `UnsavedChangesDialog` as other full-screen editors (header / Android back **and footer Cancel** when dirty). New/Edit wait for the sheet enter (`useEnterTransitionReady`) before loading masters — same as Add transaction. Read-only detail has no guard and does not wait (Settings fade). `useRecurringTemplate` catch must not `setTemplate(null)` — Edit keeps the last template (and unsaved fields) on a failed refresh. Spinner only while there is no template. |
| **Posted occurrences** | Normal ledger rows: `status=recurring`, `recurring_template_id`, T-ids, balances |
| **Catch-up** | Full-screen route **`/recurring-catch-up`** (also linked from Home / Recurring list). Waits for the sheet enter before loading candidates (`useEnterTransitionReady` + `SheetEnterShell`). Cap **24 per template**. Scheduled dates. Never silent post. Pointer (`next_due`) is the next date that still needs a tap; **latest posted** is the latest Accept / Edit→Save date. When no open rows remain, the pointer steps to the next scheduled day after the latest posted or skipped date — it does not land on a date already saved. Already-posted occurrence dates are not listed. Day headers use the shared type-count pill (`Exp` / `Inv` / `Inc` / `Trf` — only types that have items that day; same chrome as Excel import preview). Investment-category expense candidates paint **Inv** before Accept (`categoryIsInvestment` on catch-up lines). Cleared list → shared **`EmptyState`** + Go back; after Accept cleared every row, the card shows the created count inline (`Created 1 recurring transaction` / `Created N recurring transactions`) instead of a blocking OK popup. First-load failure → `LoadErrorState` + Try again (not “Nothing pending”). Refresh fail with rows keeps the list + inline error (`listRefreshPaint`). Home catch-up icon uses the last **good** count (hides at 0 only after a successful empty load). |
| **Modal actions** | Accept / Edit / Cancel per row; Accept all / Cancel all; Close = defer (no write). **Accept all** and **Cancel all** open `WarningDialog` first (Keep / Accept all, Keep / Cancel all) with pending count, template count, and impact — same confirm shape as SMS **Dismiss all**. **Row Cancel** also confirms first (“Skip this date — it will not return.” / Keep / Skip) because skip is permanent (SMS row **Dismiss** is reversible on Hard refresh). Cancel persists via `next_due` + `skip_dates`. Edit → transaction form prefill → Save creates (same cursor as Accept). Accept posts the occurrence and advances the cursor in **one** `withDbTransaction` (unqueued `createTransactionInWrite`). A unique index on template + date maps a second Accept to the already-posted row — it cannot create a duplicate. One Accept/Cancel at a time (not only a dimmed button). Either order (later date first, or mix Save/Cancel) must not resurrect a finished date. |
| **Instance vs template** | Ledger edit = instance only. Template edit = future only (does not rewrite past posts). After template Save, catch-up follows the **new calendar** (`nextDueAfterTemplateSave`): unpaid dates that are still valid stay (amount / name / tags); dates that are no longer occurrences drop (day / weekday / start / end). Pointer walks from current `next_due`, not from `start_date` (pruned skips stay dead). Do not jump from last-posted alone. |
| **Freemium** | `getTransactionCreateAllowance` stub (`remaining: null`); Accept/Save path ready for ticket 12 |

---

## 3. Architecture as-built (deep modules)

Vocabulary matches **PRD §6.4** (module / interface / seam / depth).

### 3.1 Layer diagram

```
┌─────────────────────────────────────────────────────────┐
│  app/**  (thin screens — composition only)              │
├─────────────────────────────────────────────────────────┤
│  ui/**  (chrome, forms, hooks; feature UI folders)      │
│  features/*  (optional discardable; smsPayeeAliases, smsMappings, budget, cashbackCap, rewardConversion)│
├─────────────────────────────────────────────────────────┤
│  application/*  (SMS pipeline orchestration)            │
│  importExport/*  (excel, full backup, attachments zip)  │
│  domain/*  (pure: money, dates, SMS, analysis, …)       │
├─────────────────────────────────────────────────────────┤
│  storage/local  (SQLite CRUD, seeds, cascades, reorder) │
│  storage/mode   (AsyncStorage onboarding gate + context)│
│  capture/*      (Android SMS OS I/O only)               │
└─────────────────────────────────────────────────────────┘
```

### 3.2 Deep modules (test at the interface)

| Module | Public interface (callers learn) | Implementation depth |
|--------|----------------------------------|----------------------|
| `domain/money` | minor units, amount formats, **running balance**, **calculator eval**, `currentBalanceMinor`, `accountBalanceDisplayMinor`, `formatMoneyMinor` | Signed deltas §9.3; card display flip for Home/list; left-to-right calc; grouping |
| `domain/dates` | ISO ↔ display, statement period, payment grace, **statement windows** (`buildStatementWindows`), **FY chunks** (`fyChunkRange` — Analysis Quarter + Budget Quarter / Half-year) | Civil calendar, clamp, open-through-close-day |
| `domain/creditCardStatus` | `buildCreditCardStatus(account, txs, today)` → hub + cycles | FIFO/CF/open-no-pay; no SQLite/React |
| `domain/analysis` | Period windows + aggregation for Analysis hub/reports. Quarter = `fyChunkRange`. | Pure; no SQLite/React |
| `ui/analysis/*` + `useAnalysis` | Hub chrome, report gallery, report bodies | Thin UI over domain aggregation |
| `features/smsMappings` | One pure engine: parse match text / overlap / Analyse partition / winning fill; store + live list; SMS Add seed | Discardable; README lists host hooks. Domain is pure (no SQLite / React). |
| `features/budget` | Category/sub leftover envelopes; tab **Budget** (no Analysis header pill); `project` + `assertWrite`. Add-sub with parent but blank sub → **Pick a sub-category**; true missing parent keeps “Need a category budget first”. Zod `categoryId` required = **Pick a category.** | Discardable; README lists host hooks. Parked `wouldExceedBudgets` unwired. |
| `features/cashbackCap` | Credit-card cashback cap rules; combined % buckets; auto reversal + optional override; net in Cards/Analysis aggregates | Discardable; README lists host hooks. UI screens import `features/cashbackCap/ui/*` (not barrel). |
| `features/rewardConversion` | One `1 pt = ₹X` per account + snapshot on each transaction; converted cashback ₹; pair-keyed By-rate / matrix reports; Apply-to-existing restamp | Discardable; README lists host hooks. UI screens import `features/rewardConversion/ui/*` (not barrel). `domain/**` stays feature-import-free (numbers default 100). |
| `domain/listOrder` | dense assign, `planAlphabeticalListOrder` (flat + partitioned), next order | Pure list math — single A→Z plan for UI + storage |
| `domain/masters` | Others guards, subcategory↔category match, **scope** (owner account, filter, merge identity, warnings) | Invariants only — no SQL |
| `storage/local/*` entities | `list/create/update/delete/reorder` + impact counts; optional `accountId` / `allAccounts`; thin `sort*Alphabetically` = plan + reorder (tests / API) | Zod at write, uniques, cascades, dense sort SQL |
| `storage/local/masterScope` + `masterScopeConversion` | six scope rows in DB; **five** product switches (category+subcategory always convert together); Global↔Account-wise clone/merge + FK re-point (cashback rows only); scope value `account_wise` | Transactional convert; no silent partial |
| `storage/local/simpleMasters` | shared list/get/create/update/reorder (+ thin A→Z via domain plan) for tags · payees · payment modes | Entity modules keep delete cascades + messages |
| `storage/local/normalizeMasterIcon` | one grapheme or null at write | Calls `domain/masters.normalizeMasterEmoji` (no UI import) |
| `storage/local/dbWrite` | `runDbWrite`, `withDbTransaction` | Serial write queue; safe txn rollback |
| `storage/local/denseSortUpdate` | `buildDenseSortOrderUpdate` | Whitelisted tables |
| `storage/local/sqliteErrors` | `isUniqueConstraintError` (tight UNIQUE/PK only) | FK/CHECK/bare “constraint” are not “name exists” |
| `ui/hooks/useManageSortableList` | inject `fetchRows` + `reorder` + `getSortKey` (+ optional `getSortPartition`) | Focus load; A→Z = plan → paint → dense `reorder` (same writes as drag); `useReorderWriteChain` for drag |
| `ui/hooks/useReorderWriteChain` | serial reorder writes ± latest-wins coalesce | Flat lists coalesce; multi-group lists do not |
| `domain/masters` emoji | `normalizeMasterEmoji` / `resolveMasterEmoji` / legacy map | Pure; grapheme via `domain/text/firstGrapheme` |
| `ui/emoji/masterEmoji` | `MASTER_EMOJI_PICKER` + re-exports domain normalize | UI picker only; no storage→UI edge |
| `ui/masters/SimpleMasterManageScreen` | config-driven tags/payees/modes manage | List + toolbar + editor + delete WarningDialog |
| `ui/components/MasterEditorModal` | name + optional emoji + footer + children | CenteredOverlay shell |
| `ui/components/ManageSortableList` | body render + drag | sortables grid; embedded mode for subs |
| `ui/components/AccountForm` + `buildAccountInput` | form values → validated `AccountInput` | Card field visibility, Zod-ready payload |
| `storage/local/transactions` | create/update/delete, T-id seq, tags join, `getAccountLedger`, `listAllTransactions`, `listAccountCurrentBalances`, `listHomeAccountMoneyData`; status includes `excel_import` | Type matrix Zod; domain balances on read; Home one-pass money load |
| `importExport/excel` | `validateImport` (no writes), `commitImport` (txn + `excel_import` status), `buildExportWorkbook` / `buildExportFileName`, template | ExcelJS + Zod; masters by name; freemium stub |
| `domain/recurring` | Pattern next-due (date-fns), catch-up candidate list (cap 24), template validation, `nextDueAfterTemplateSave` (Save pointer under the new calendar), `lastScheduledOccurrence` / `recurringScheduleHasEnded` (list Ended) | Pure; fixed “today” in tests |
| `storage/local/recurringTemplates` | Template CRUD, pause/stop, `skip_dates` | Catch-up writes live in `recurringCatchUp` |
| `storage/local/recurringCatchUp` | Catch-up list, Accept, Cancel; posted-date join; idempotent Accept | One `runDbWrite` + `withDbTransaction`; unqueued `createTransactionInWrite` (`status=recurring`); unique index belt |
| `domain/sms` | Keyword gate, parse, fingerprint, duplicate flag, full-rescan window selection | Pure; no I/O |
| `domain/pin` | 4-digit PIN format check | Pure |
| `storage/local/pin` + `wipeLocalData` | Hash/verify PIN (`expo-crypto`); forgot wipe + reseed | UI |
| `ui/pin` | `PinKeypad`, `PinLockProvider` (AppState lock Modal) | Rules |
| `domain/attachments` | Caps, preview kind, freemium mutate, missing, sort/aggregates, zip plan, draft helpers, fullscreen chrome, photo zoom steps | Pure |
| `storage/local/attachments` + `attachmentFiles` + `commitAttachmentDraft` | CRUD, temp/permanent files, idempotent commit, cascade purge | Local-only |
| `importExport/attachments` | Zip export/import (JSZip + Zod); calls `planZipRestore` | Thin I/O |
| `ui/attachments/*` | Form section, strip, fullscreen (`@likashefqet/react-native-image-zoom` pinch + photo top-bar Open icon + floating − 100% +), pick/compress, share/open. Viewer Open/Share and the Attach chooser unmount that popup (`useHideOverlayForSystemScreen`) before the system screen and show it again only when that screen closes | Thin UI |
| `application/sms` | `rebuildPendingInbox`, catch-up, full rescan, live `processLiveSms` | Orchestrates capture + storage + domain |
| `storage/local/smsHelper.ts` | SMS settings, fingerprints, `sms_sync_state` | SQLite |
| `capture/android/*` | Inbox read, live listener, enrich, permissions | No business rules |
| `ui/sms/SmsProvider` | Candidates state, foreground catch-up, live listener, permission ask | Wraps app in `_layout` |
| `ui/sms/notifications.ts` | System tray posts + tap → Add form | `expo-notifications` |
| `ui/components/TransactionForm` + `buildTransactionInput` | form draft → `TransactionInput` | Type tint, sub filter, dynamic payee label |
| `ui/components/AmountCalculator` | keypad shell only | Calls domain reducers; tick commits / cross discards |
| `ui/components/MultiSelectPillRow` | tags multi-select | Compact +Choose pill on pill strip + chips (no typing); sort_order; sheet. **Transaction + Recurring** (do not fork a second tag picker) |

### 3.3 Thin modules (keep thin)

| Module | Role |
|--------|------|
| `app/**` routes | Load data, wire storage, render shared components |
| `storage/mode` | Mode flag + `userId` context until Online adapter exists |

### 3.4 Internal seams (do not import from screens)

- `dbWrite.ts`, `denseSortUpdate.ts`, `sqliteErrors.ts`, raw `schema.ts` DDL  
- Prefer `storage/local` barrel (`index.ts`) from UI

### 3.5 Design debts (as-built)

| Debt | What you see |
|------|----------------|
| Dual mode storage | AsyncStorage `em:data_mode` + profile `data_mode`; restore now syncs the gate (forces Offline while picker hidden) |
| Online mode label | Picker **hidden**; onboarding code retained. Online still not cloud-wired |
| Period stats | **Done (08)** — real I/E/T per account for selected window |
| Link to another transaction / reconcile | **Done (07 + 08a)** — form uses full-screen search; reconcile toggle; detail reverse list |
| Home period | **Done (08)** — persisted `home_period_*` + anchor; all modes incl. all time |
| Search filters (08a) | **Done** — fuzzy notes+T-id; filter sheet; link both sides; reco chips; ledger pre-select |

### 3.6 Next deepenings (ticket-aligned)

| Ticket | Deepen |
|--------|--------|
| 04a–04d | **Done** — icon write boundary, simple-master storage DRY, shared manage UI, subs reorder chain, unique-error honesty, format load/save |
| 05 | **Done** — running balance, calculator, transactions CRUD, ledger UI |
| 06 | Scope conversion in domain + storage (not screens) |
| 08 | **Done** — period memory, real I/E/T, Transactions tab, currency/FY |
| 08a | Full search filter sheet + shared host polish |
| 09 | **Done** — `importExport/excel` validate / commit / export seams |
| 10 | **Done** — `domain/recurring` + Settings Intelligence + catch-up modal |
| 11 | `storage/cloud` + real mode adapter (two adapters → real seam) |
| 12 | `domain/freemium` (Excel stub already calls `getImportCreateAllowance`) |

### 3.7 Android debug vs release (two icons)

Release APK stays **WM$G** / `com.wmsgmanager.app`. The Expo debug client is a **second app**: launcher **WM$G - Dev** / `com.wmsgmanager.app.dev`. Config plugin `plugins/withAndroidDevVariant.js` (listed in `app.json`) edits gitignored `android/app/build.gradle` on prebuild: `defaultConfig.applicationId` stays the release id; debug uses `applicationIdSuffix ".dev"`. Do **not** set `applicationId` inside `buildTypes.release` (AGP 8 has no such method — `assembleRelease` fails). Keep `app.json` `android.package` equal to `RELEASE_APPLICATION_ID` — that string is also the Kotlin namespace (`com.wmsgmanager.app.sms`). Do **not** set it to `.dev`. SMS live sources, tray icons, READ/RECEIVE SMS, POST_NOTIFICATIONS, battery unrestricted, and `WAKE_LOCK` live in `android/app/src/main/` (both variants). The two installs do **not** share SQLite; Metro reload does not change the icon or ID (rebuild + reinstall). Daily: `npm run android` (passes `--app-id` for `.dev` via `scripts/run-android-dev.js`) then Metro. A bare `npx expo run:android` installs Dev then looks for the release id (`No development build (com.wmsgmanager.app)`). Release: `gradlew.bat assembleRelease` as in `COMMANDS.md`. Release signing uses a unique keystore (`credentials/wmsg-release.keystore` + `credentials.json`, both gitignored) via `plugins/withAndroidReleaseSigning.js` — not the RN debug cert. Debug / **WM$G - Dev** still uses `debug.keystore`. `npm run android:release-sha256` prints the SHA-256 for Android Developer Console. `npm run verify:android-sms` checks the native files plus the release id. Changing this id is a **new app** on the phone (empty books). Restore via Excel / full backup if moving off an older `com.expensemanager.app` install.

---

## 4. Shared chrome (every surface)

**Full color / type / component style guide (synced from shipped code):** [`docs/UI.md`](UI.md).  
Section 4 below is the short inventory of shared primitives; prefer `docs/UI.md` when implementing new screens.

### 4.0 Subtext + title above it (app-wide)

| Role | Token | Spec |
|------|--------|------|
| **Subtext** (secondary line) | `textStyles.subtext` | regular · **12** (`sm`) · `textSoft` |
| **Title above subtext** | `textStyles.titleAboveSubtext` | semibold · **15** (`body` = subtext **+ 3**) · `textPrimary` |

Examples: category name + “3 subcategories”; date format option **DD-MM-YYYY** + **Example: …**.  
**Shipped on:** manage lists (`ManageRowTitle`), Settings rows, Display format picker, account list titles, account-type rows, ledger cards, Home period sheet rows. Prefer tokens or `<TitleAboveSubtext>` / `<Subtext>` — do not invent a third pair.

### 4.1 App chrome

| Element | Implementation |
|---------|----------------|
| Font | Manrope 400–800 |
| Canvas | `#000814` base + subtle vertical gradient (`screenCanvasGradient` on `Screen`) |
| Action blue | **Fill** `#1d4ed8` (`primary`) for solid account pills, selected FilterChip, focused Home tab. **Ink** `#6bb6ff` (`primaryInk`) for labels, outline chips, Button / dashed-button text on navy (Analysis All accounts, months-hub Recent Transactions). `primaryGlow` / `primarySoft` / `btnPrimaryBorder` derive from ink. Android tray `#00B4FF` is OS tint, not in-app chrome. |
| Warning / danger / money hues | Everyday chrome uses `btnWarning*` (SMS date-far caution, card partial-pay date), `btnDanger*` (restore “replace all data” banner, destructive confirmations), and `moneyFlow` / `moneyPositive`/`moneyNegative` (SMS expense/income keyword chips). Do not invent gold, Material yellow, pastel chip text, or a second red. |
| List / account cards | `GradientSurface` — `custom` (navy diagonal + blue edge) vs `system` (slate); tokens `cardGradients` |
| Header on tabs | `AppHeader`: eyebrow `APP_NAME` + screen title in that tab’s pill colour (`titleColor={tabBarAccent(...)}`). Trailing actions are `HeaderIconButton` rings (optional badge). Ring glyph is `iconSize.header` (22). › is `iconSize.chevron` (18). Empty / Excel wells are `iconSize.empty` (28). Close X is `iconSize.close` (18). Excel **Download template** is the only labeled header chip. |
| Stack screens | Native stack header; title = screen name; back |
| Bottom tabs | Floating pill `FloatingTabBar`; **Home · Transactions · Budget · Analysis · Cards · Settings**; Copilot section colours per tab (`tabBarItemPaint`: blue / deep purple / green / pink / orange / metal Settings). Scroll content pads via `useTabBarScrollPadding` |
| Screen bottom pad | `layout.screenBottomPadding` (**20**) for every screen scroll / list content; tab roots add it as the air above the floating tab bar. No per-screen bottom pad values. Ledger months / month / recent lists show shared `ScrollToTopButton` inside the padded content after 120 px scroll (right edge aligned to content, `screenBottomPadding` above the safe area). While visible, list bottom padding expands to `SCROLL_TO_TOP_CLEARANCE` so the last row/button clears it. |
| Extra bottom pad | `layout.extraBottomPadding` + safe-area math in tab bar / `FormFooter` |
| Form CRUD footer | `FormFooter` three `Button` chips (Cancel `secondary` · Delete `danger` · Save `success`); equal width on View slots; see `formFooterStyles` |
| First-load spinner | Shared `LoadingSpinner` (large, `colors.primaryInk`). Tabs, txn/account/recurring, SMS Helper, ledger, Settings lists. Button / footer / photo / load-more stay small. |
| Style guide | **`docs/UI.md`** — colors, type scale, Settings accents, field chrome, do/don’t |

### 4.2 Buttons (`Button`)

Every `Button` is the Create-backup **Cancel** chip: navy surface + hue border + hue label. **No solid fill.** Colour = action (`confirmPaint`). Form footer Cancel / Save / Delete are the same chips (`FormFooter`).

| Variant | Meaning | Visual |
|---------|---------|--------|
| `secondary` | Page Cancel / Back | Navy chip, muted label |
| `primary` | Main CTA + popup stay | Same navy chip, brighter blue label |
| `success` | Go (Create & share, Export, Save, Accept, Confirm import) | Navy chip, green ring + label |
| `warning` | SMS Dismiss / sheet Cancel | Navy chip, amber ring + label |
| `danger` | Destroy (Replace all data, Turn off PIN, Clear, Discard) | Navy chip, rose ring + label |
| `ghost` / `light` | Lower / Today | Transparent / white |

Height locked to **48** (`BUTTON_HEIGHT`). Form fields remain **52** (`space[52]`). Labels stay on one line and shrink (`adjustsFontSizeToFit`) instead of clipping. Soft/Hard refresh on SMS Helper is `SmsHelperAction` (2-line tile, same chip). Attachments backup/restore use this `Button` — do not fork another AppPressable CTA.

### 4.3 WarningDialog + notices

One dialog system for confirms and notices (same card chrome / tone bar) on **`CenteredOverlay`**:

| Mode | Use | Actions |
|------|-----|---------|
| **confirm** (default) | Quantified deletes (account, type, category, mode, tag, payee, subcategory); backup zip offer | Stay (primary chip) + Confirm (success chip, or danger chip if destructive), **stacked full-width** |
| **notice** | Friendly / validation (“Name required”, “Nothing to catch up”, “backup ready”) **or** save / load failures | Single OK (blue dismiss) |

Hook: `useNoticeDialog` — `showNotice` (amber) / `showError` (red) + ready-to-render `noticeDialog`. Tone via `noticeDialogTone`. Transaction / account / recurring forms: “Check your details” = amber, “Could not complete” = red. Prefer this over system `Alert.alert` for in-app chrome.

### 4.4 Manage-list pattern (shared)

Used by: Accounts (settings), Account types, Categories, Payment modes, Tags, Payees, Cashback rates.  
**Tags / payees / payment modes / cashback rates** use one config-driven screen (`SimpleMasterManageScreen` + per-entity config).  
Subcategories reuse the **same row chrome + reorder write chain** inside **category group boxes** (`ManageSortableList` `embedded` + `compact` + `useReorderWriteChain`).

| Control | Behavior |
|---------|----------|
| **Sort: A→Z** | **One-shot** dense rewrite (not a sticky alphabet mode). **App-wide path:** `planAlphabeticalListOrder` (pure) → **paint list immediately** → persist via same dense `reorder` UPDATE as drag. UI does **not** wait on cold SQLite to show the new order. Fail → error + reload storage truth. |
| **Sort: Z→A** | Same, reverse |
| **+ Add** | Outline plus (`add-outline`) — same glyph as Home / Transactions / ledger / Recurring. Opens create modal / navigates to new form |
| **Drag ☰** | `react-native-sortables`; on drop → optimistic paint → `useReorderWriteChain` → dense `sort_order` UPDATE only |
| **Search icon** | Same type-to-find as Add-transaction pickers (`matchesSearchQuery` + `SearchQueryField`). Box has a **close X** (same as transaction search). Drag lists unmount when the search box **opens** (not on the first letter). Subcategories search is one flat list. **No matches** when nothing hits. Query is not stored in the URL. |
| **Empty list** | Shared `EmptyState` + **Add tag / payee / …** (`ManageListEmpty`). Same card as Home / Recurring / Settings → Accounts. Search miss stays the quiet **No matches** line — no Add on a miss. |
| **Tap row body** | Edit (modal or stack form) |
| **›** | Visual “open” affordance (with drag handle top-right) |

#### A→Z path (canonical — all manage lists)

| Step | Owner | Notes |
|------|--------|--------|
| 1. Plan | `domain/listOrder.planAlphabeticalListOrder` | Sort key + optional **partition** (category kind, subcategory parent). Returns display rows + `orderedIdGroups`. |
| 2. Paint | UI state | Instant; never blocked on disk |
| 3. Persist | `reorder*` / `buildDenseSortOrderUpdate` | One dense UPDATE per id group (same SQL as drag) |

| List | Sort key | Partition (when) |
|------|----------|------------------|
| Accounts, account types, tags, payees, modes | Name | None (flat) |
| Cashback rates | Zero-padded `percent_bp` (numeric low→high) | None |
| Categories | Name | **`kind`** when filter is **All** (expense/income keep independent `sort_order`); none when filtered to one kind |
| Subcategories | Name | **`category_id`** (each parent box independently) |

Shared pieces: `ManageListToolbar`, `ManageSortableList`, `useManageSortableList`, `useReorderWriteChain`, `manageListStyles`, `SimpleMasterManageScreen`, `domain/listOrder`.

### 4.5 Master editor modal

`MasterEditorModal` on `CenteredOverlay`: name field + optional **`EmojiIconField`** + optional extra children. Chrome matches Budget Add/Edit: `selectSheetStyles.sheet` + `sheetTitle` + `FormFooter` `safeArea={false}` (Cancel `secondary` · Delete `danger` · Save `success`). Exclusive lock is FormFooter’s. **Static column** inside the card. Backdrop / Android back still uses `UnsavedChangesDialog`; footer Cancel and Save close without that dialog. Manage lists (`SimpleMasterManageScreen`, categories, account types) keep row/empty callbacks stable and echo raw editor text while typing (normalize tags on open/save), so typing does not re-render the list behind the modal.

### 4.5a Soft keyboard + clamped popups

| Surface | Mechanism |
|---------|-----------|
| **Centered popups** | `CenteredOverlay` → `OverlayPortal` → app-root host; card **centered** in free space; Android keyboard → bottom inset so card re-centers **once** above keyboard. Card **maxHeight = free band**; **inner ScrollView** when content is taller. |
| **Full-screen calculator** | `AmountCalculator` → same `OverlayPortal` (never under KASV fiber) |
| Account create/edit | `AccountForm` → `KeyboardAwareScroll` (library; sticky footer outside); amounts open calculator |
| Transaction create/edit | `TransactionForm` → same keyboard-aware + calculator path |
| `Screen` with `scroll` | `KeyboardAwareScroll` |
| Custom field-lift hooks | **None** |
| **Single-field popup autofocus** | Master Name, Rename file, Add alias, Reversal amount, Reward conversion, SMS keyword use shared `OverlayAutofocusField` inside `CenteredOverlay`'s `OverlayContentReadyProvider`: the real field stays mounted from the first frame (tappable immediately, visible through exit) and focuses via `focusHostTextInput` only after the native window + enter rise (`onShow` + first card layout + enter duration). Hosts pass `keepKeyboardOnOpen`, so an already-open keyboard is kept and a mid-enter IME height is applied after the enter lock. Search sheets, multi-field forms, wheel pickers stay unfocused on purpose. |
| **In-place motion feedback** | `SwapFadeView` replays a 140ms opacity fade on scope/filter/period/content swaps (Analysis reports + hub + all categories, Home summary/type filter, Cards hub, Budget view/flow/grain, Excel wizard steps, WarningDialog copy, Screen wash) without remounting stateful bodies. Expand/collapse bodies fade in via `MotionView` and headers use `DisclosureChevron` rotation (no height animation / `LayoutAnimation`). PIN lock + attachment viewer use `useModalShowFade` on native `onShow`; PIN dots and inline errors/banners fade; Home/Analysis custom-range pick replaces the grain sheet through `useOverlayHandoff`. Do not add per-row list fades or animate money digits. |

#### Fabric Android invariant (do not regress)

`addViewAt` / “child already has a parent” happens when Fabric reparents under clipping scroll or during stack detach.

| Rule | Implementation |
|------|----------------|
| **All `Modal`s portal to app root** | `OverlayHostProvider` in `app/_layout.tsx`; `OverlayPortal` in `CenteredOverlay` + `AmountCalculator` |
| **Never nest Modal under KASV/list scroll** | Enforced by portal; call-site nesting is a no-op for native parent |
| **No setState on a leaving screen after write** | `leaveAfterMutation(() => router.back())` — success path only |
| **Close overlay before navigate/list rewrite races** | Masters: `await load()` then `setEditor(null)`; `afterOverlayClosed` for modal→push |
| **No `removeClippedSubviews` on app scroll** | Forced `false` on `KeyboardAwareScroll`, manage lists, sheets |

- Do **not** wrap the centered card in library auto-scroll on the overlay — that scrolls **per field** and fights centering.
- Android: `softwareKeyboardLayoutMode: "resize"` in `app.json`.

### 4.6 Form fields (shared)

| Component | Behavior |
|-----------|----------|
| `TextField` | Dark inset, label + optional helper |
| `OverlayAutofocusField` | Same `TextField` props; always mounted and focused after `useOverlayContentReady` (§4.5a row above) via `focusHostTextInput`; skips focus when read-only or already focused |
| `AmountField` | Tap opens **`AmountCalculator`** (not system keyboard); shows currency + value; profile format on commit |
| `AmountCalculator` | Full-screen keypad: digits, `.`, + − × ÷, ±, C, ⌫, =; **green ✓** commits; **red ✕** discards; ÷0 blocks confirm |
| `MultiSelectPillRow` | Tags: compact +Choose pill + chips on strip + sheet (order = `sort_order`; no typing). Sheet **Search…** is `SearchQueryField` (× clears the query, not ticks). Sheet max height comes from the unfiltered option count so typing does not resize the card. **Done** sits in the overlay `footer` (Button, same family as Search Filters Cancel/Apply) |
| `DateField` | Type date in display format **or** open calendar sheet; storage always ISO; optional weekday in display. Calendar callbacks/styles stay stable across parent re-renders |
| `TimeField` | Type time in display format **or** open wheel sheet; wheels fling/loop (AM/PM snaps). Sheet type box owns its text so typing does not re-render the wheels; wheel changes sync the box through a version bump |
| `SelectField` | Bottom sheet single-select; optional **None**; search when many (`SearchQueryField` — typed × clears the query only, not the pick, and dismisses the keyboard); badges (e.g. CC ✓); optional **section headers** (`sectionHeader` on options — e.g. account type). Headers hidden while searching (flat matches). Sheet max height uses the unfiltered option count so searching does not resize the card; filter-sheet option search clears on next open, not during exit |
| `Toggle` | Animated on/off (soft blue track when on) |
| `EmojiIconField` | One grapheme; well preview; red ×; 28 quick picks (memoized grid; `justifyContent: 'center'` so leftover last-row cells sit in the middle — accounts, masters, bill tracker share this); buffered input normalizes pasted multi-glyph text to one emoji via `normalizeMasterEmoji`; quick picks apply through `applyExternalText` |

### 4.7 DateField calendar sheet (detail)

| Action | Result |
|--------|--------|
| Cancel | Close; field unchanged |
| Today | Jump grid to current month only (does **not** commit) |
| Tap a day | Commit ISO to field + close |
| Type + blur/parse | Validates against profile date format |

Library: `react-native-ui-datepicker`.

### 4.8 Emoji icons (unified)

| Surface | Storage | Empty display |
|---------|---------|---------------|
| Account | `accounts.icon` | Type default via `resolveAccountEmoji` |
| Category / subcategory / payment mode / payee | `*.icon` | No glyph / empty well |
| Tag | — | Name only (no icon column) |

**Write boundary:** create/update paths call `normalizeMasterIcon` (→ `normalizeMasterEmoji`) so SQLite stores at most **one grapheme** or null. Multi-emoji paste and legacy Ionicons keys (e.g. `card-outline`) are reduced before insert/update — not only in Settings UI. New seeds use emoji only.

---

## 5. Screen inventory

### 5.1 Boot / Index — `/`

| Case | Behavior |
|------|----------|
| Loading mode | Spinner |
| No mode chosen + picker **enabled** | Redirect → `/onboarding` |
| No mode chosen + picker **hidden** | Bootstrap auto-saves Offline (spinner until mode set) → `/(tabs)` |
| Mode set | Redirect → `/(tabs)` |

---

### 5.2 Onboarding — `/onboarding`

**Current product:** `SHOW_DATA_MODE_ONBOARDING = false` in `storage/mode/dataModeFlags.ts`. First launch auto-persists Offline in `DataModeProvider`; `/onboarding` redirects to tabs (UI code kept for later Online).  
**When shown (flag true):** First launch only (`data_mode` null in AsyncStorage key `em:data_mode`).  
**If mode already set:** Redirect to tabs (no re-onboarding).

#### Options

| Option | Title | What user is told | What actually happens |
|--------|-------|-------------------|------------------------|
| `offline` | Offline | Data on phone; full features without account | Mode saved; app continues offline SQLite path |
| `online` | Online | Cloud + sign-in; view-only offline after sync | Mode saved as `online`; **no auth, no cloud, no view-only banner yet** — behaves like local SQLite for now. Note on card: account setup later |

#### Controls

| Control | Rules |
|---------|--------|
| Mode cards | Radio-style; one selection required |
| **Continue** | Disabled until selection; loading while save; on success → `/(tabs)` |
| Save failure | Notice dialog with error |

#### Edge cases

- Invalid stored mode value is cleared → treated as not onboarded (or auto-Offline when picker hidden).
- Save verifies write (read-back) or throws.
- Full backup restore syncs AsyncStorage `em:data_mode` to Offline while picker is hidden (and coerces profile `data_mode`).

---

### 5.3 Home (Overview) — `/(tabs)/index`

**Header:** Overview + search icon.

#### Search icon

| Case | Behavior |
|------|----------|
| Tap | → `/transactions/search` full-screen host (notes + T-id; filter sheet → **08a**) |

#### Period control (`HomePeriodControl`)

Mode **dropdown** (SelectField-style sheet) + **`<` · window label · `>`** steppers. Closed control is one **full-width** field band (`fieldStyles.shell`) with plain calendar icon + active window label + chevron on a **single row**; centre band (icon→chevron) is one press target that opens the mode list; steppers sit at the ends and only step. Steppers **hidden** on All time (not empty spacers). Persisted on `user_profile` (`home_period_type`, custom bounds, `home_period_anchor`).

| Mode key | Sheet title | Window | Step |
|----------|-------------|--------|------|
| `day` | Day | Single calendar day (default **today**) | ±1 day |
| `week` | Week | Mon–Sun | ±1 week |
| `month` | Month (first-launch default) | Calendar month | ±1 month |
| `year` | Current financial year | FY from Settings start month (default April) | ±1 FY |
| `custom` | Custom range | Inclusive start–end, **≤360 days** | Shift by span length |
| `all_time` | All time | No date filter | Steppers **hidden** |

Centre label uses profile date display format for concrete dates (e.g. day `01-08-2026`); month = `August 2026`; FY = `Apr 2026 to Mar 2027`.

**Account balances (domain)** = **current** running balance (not period-end). Credit-card domain sign = **positive outstanding** (§9.3).  
**Account balances (Home/list display)** = `accountBalanceDisplayMinor(balance, isCreditCard)` — **flips card outstanding** so debt shows as **− amount / red**, not green wealth. Painted with an explicit `+/−` (`stockBalanceAmountDisplay` / `MoneyText` `signed`) on Home cards, the Home Balance·Outstanding·Net widget, month-list closing, Settings Opening/Current, and type-group sums.  
**Period Expense · Investment · Income · Transfer** on each account card = **signed cash-flow** totals for the selected window (Rule B — same math as that account’s ledger period stats via `cashflowPeriodTotalsFromHomeLines` / `aggregateAccountPeriodStats`; investment split via `classifyReportingFlow`). Account-card **Trf** volume is **abs(net)** of that account’s transfer legs (₹20 out + ₹5 in → ₹15; equal in+out → ₹0) — not outbound-leg sum. Portfolio period-flow page (swipe page 2) uses Rule A: signed I/E/Inv; **TRF** shows one-way volume (`transferVolumeMinor` = outbound legs + unmatched inbound, unique transfer txns — not sum of abs of both live legs). Display: **+ green inflow / − red outflow** (`formatSignedMoneyMinor`). Home money load = one SQLite pass via `listHomeAccountMoneyData` (joins category investment flags).

#### Summary widgets (only if ≥1 **live** account)

Horizontal pages, swipe + dots.

One **full-width card per swipe page** (balances: 3 stats in a row; period flow: compact **2×2**):

| Page | Stats | Notes |
|------|--------|--------|
| 1 · Balances | **Balance** · **Outstanding** · **Net** | **As of selected period end** (opening + all signed deltas with date ≤ window end; all_time = full history). Display-signed (`accountBalanceDisplayMinor`). Amounts use `stockBalanceAmountDisplay` (`+₹` / `-₹`, same as ledger header). **Balance** = accounts with display > 0 + account count. **Outstanding** = display < 0 + account count. **Net** = all accounts + **total account count** (incl. zeros). Zero balance → neither Balance nor Outstanding count. |
| 2 · Period flow | **EXP** · **INV** / **INC** · **TRF** (fixed-height 2×2 `EXP: amt (n)`) | Same fixed shell as page 1 (`HOME_WIDGET_CARD_HEIGHT`); **signed** I/E/Inv; **TRF** = one-way volume. UI: `HomePeriodFlowWidget` |

Both pages recompute from pure helpers (`summarizeBalancePolarityAsOfPeriodEnd`, `summarizePeriodFlowInWindow`) whenever `periodKey` / `periodWindow` changes. **Period control picks are never overwritten** by a slow first load or focus refresh (`periodTouchedRef`). **Cold start snaps dated modes (day/week/month/year) forward to the latest books day** (`snapHomePeriodToLatestData` — saved September jumps to October once October has data; stays on September when nothing newer exists; custom/all_time untouched). Page 2 Income/Expense/Transfer uses the **full window** (start + end). Page 1 Balance/Outstanding/Net is **as of period end** (step to a past day/month to see stock change; Day vs All time can match if all txs are on/before today). Books whose **opening as-of** is after that window end are skipped (opening + deltas do not contribute). Live current **Bal** is unchanged (opening + all touching txs). All-time includes every live book. Pages use **measured ScrollView width**.

#### Accounts section

| Case | Behavior |
|------|----------|
| No accounts at all | `EmptyState` → **Add account** → `/accounts/new` |
| Live accounts | List of `AccountCard` (variant `home`) in `accounts.sort_order`. When **Group accounts by type** is on: **Accounts:** and the type chips share one row; chips scroll horizontally (`FilterChipStrip` `fill`). Settings → Accounts chips stay full-width under the toolbar. |
| Archived accounts | Dashed **Show archive · N** field at the bottom (same chrome as Analysis **View all categories**). Expands to the same cards; tap → months hub (browse). Live widgets / polarity **exclude** archived money. |
| Tap card | → `/accounts/{id}/ledger` |
| Credit-card badge | Top-right `CreditCardBadge` on Home CC rows opens `/cards/{accountId}`. Blue `card-outline` normally; **orange** warning triangle when the last statement is still due with ≥ ₹1 pending, **red** warning triangle when overdue with ≥ ₹1 pending (`hubWarningKind` = `showHubDueSoonWarning` / `showHubOverdueWarning`). Warning map is loaded with Home (`loadCreditCardStatusList`, failure ignored) and cached in Home paint (`cardWarningByAccountId`, invalidated by shared money writes). |

Card shows: type, name, emoji icon (or type default), **display-signed** balance (Outstanding vs Balance label), last txn date (or none), period **Expense · Investment · Income · Transfer** as one line **`amt (count)`** (`ledgerPeriodFlowLineDisplay`, signed +/−) at the **same type size as Last txn date** (`fontSize.base`); the line **shrinks** if the amount + count cannot fit. **Last txn title** = `Last txn (today` / `N days ago` / `in N days)` in purple via `LastTxnMetricTitle` + `RelativeDayHint` (same copy as New Transaction date; unit always lowercase). Reconciled tick stays full size; the purple hint shrinks if tight. When the last transaction is reconciled, the whole Home card also uses the green-tinted `cardGradients.reconciled` fill/border (tick stays). No date → title stays **Last txn** (no brackets). **Last txn date** (Home, ledger header, Settings accounts, Cards statement) uses `formatLastTxnIsoForDisplay` — profile date **with weekday** (e.g. `05-01-2026 · Mon`). Date **ranges** (search chips, ledger Recent) use `formatIsoRangeForDisplay` — **no weekday**, glue **`to`** (same as Home / Cards). Analysis period `range` + window navigator also say **to**. Last txn date is smaller than Balance (`fontSize.base` vs amount `md`). Both wells **horizontally centered**.

#### Load errors

Shared `LoadErrorState` card + **Try again**. A thrown render uses the same Try again on the root `ErrorBoundary` (`RootErrorBoundary` — navy tokens, not Expo’s default card). That crash UI wraps `GestureHandlerRootView` because Expo Router replaces RootLayout (the app-root GH wrap is gone). Do not export a second crash shell from `(tabs)` or Settings.

---

### 5.3b Transactions tab — `/(tabs)/transactions`

Global **recent** list across all accounts (not a second Home).

| Case | Behavior |
|------|----------|
| Rows | Ledger-style `TransactionLedgerCard` + **account pill** (or `From → To` for transfers); no running balance. Account-name type on the pill matches SMS inbox (`fontSize.md` / 13). Archived accounts use a **grey** pill on every posted transaction list (Transactions tab, search, Analysis lists/sheets, linked partners, catch-up). Flags come from `globalListAccountPresentation`. Account-ledger transfers mute the other account’s name when that pot is archived. SMS inbox stays a live-account chip (not posted txns). |
| Tap row | → `/transactions/{id}` detail |
| Search header | → `/transactions/search` |
| Empty | EmptyState → Home |
| Load failure | `LoadErrorState` + Try again when there are no rows (`listRefreshPaint` — never paint a failed load as “No transactions yet”). Refresh fail with rows keeps the list + inline error (same chrome as Settings → Accounts). Spinner only before the first successful paint (`useSoftRefreshLoading`; cached rows stay visible). |
| Load more | Dashed **Load next 100** field (same chrome as Archive / Analysis **View all categories**); appends the next `RECENT_TXN_PAGE_SIZE` by offset until the full history is loaded (no 200-row cap). Each tap fetches only the new page. |
| Day-header Net | Full calendar day for dates on the current page (`listGlobalDayTotalsForIsoDates`), same idea as account Recent D3 — not only the loaded slice. Remount seeds from cached `dayTotals` on `GlobalRecentPaintCache`. |

Ordering: reverse of ledger §10.6 (`transaction_date` / time with date-only last / `sort_key` / `created_at` DESC). Same-day evening rows sit above morning rows.

---

### 5.3b2 Cards tab — `/(tabs)/cards` + `/cards/[accountId]`

**Purpose:** Visualization-only credit-card **statement status** (hub + cycle detail).  
**Spec:** `docs/superpowers/specs/2026-08-03-credit-card-status-design.md`. Throwaway HTML mockups were in `prototype/` (removed 2026-08-28; not visual source).  
**Ledger FIFO status uses no extra tables** — derived from account settings + ledger + calendar. **Bill trackers** are schema **v29** (`bill_trackers*`) and mix on this hub; they are not ledger FIFO.

#### Scope

| In | Out |
|----|-----|
| Accounts with `is_credit_card` behaviour | Bank/cash/wallet |
| Hub compact card list + optional limit strip | Add / edit / pay from Cards |
| Detail: open + **all** closed cycles from opening/first txn (no 12-cap) | Minimum due, statement overrides, PDF/bank sync |
| Incomplete badge when cycle day **or** grace missing | Settings-history (v1 re-lenses on current cycle/grace) |

#### Hub (`/(tabs)/cards`)

| Element | Behavior |
|---------|----------|
| Name \| outstanding | One row; display-signed debt (red −); **no** “Outstanding” label. Tracker tiles: purple **BILL** corner fold; no outstanding. Last due date chip when paid: **Toggle** / **Payment** / **Tog+Pay** (not **Paid**). Tracker **Paid** is **—** when there are no payment rows. Blank tracker statement: last box keeps dates + status, **no** Due · Paid · Pending row. Ledger cards stay unmarked. |
| Last statement | First of the two statement boxes. Title is **centered in the leftover space** between the box left edge and the top-right status pill (`Due in N` / `Overdue N` **red**, `Paid` **green**). 3-col like current: Period (2 lines) · Statement date + past pill (**yesterday / N days ago**) · Due date + grey countdown (**today / tomorrow / in next N days**) / **Overdue N** red or **Paid** once settled (tracker tiles: **Toggle** / **Payment** / **Tog+Pay** instead of **Paid**). Then Due · Paid · Pending (ledger cards always; tracker tiles omit this money row when the statement amount is not entered). |
| Current statement | After last. Period (2 lines, same weight) · Statement date + grey **today / tomorrow / in next N days** · Due date + same pills |
| Limit strip | Limit · Used · Avail when `credit_limit` set |
| Incomplete | **Set billing details** badge; not tappable |
| Statement warning | Warning triangle next to the name when the last statement still owes at least ₹1: **orange** while due (`due_in`, `showHubDueSoonWarning`), **red** while overdue (`showHubOverdueWarning`). Paid / settled, blank / missing last statement, or incomplete billing: no warning. Same rule for ledger cards and tracker tiles. |
| Tab count | Cards button on every tab shows a red circle with a white number. The number is last-statement **Due soon + Overdue** for live credit cards and bill trackers (archived cards excluded — same pool as the hub chips on All / All cards). Hidden when that count is 0. Above 99 the circle shows **99+**. It reloads when you return to the tabs. |
| Hub load | Ledger tiles paint from the cards cache even if bill trackers are still loading. Tracker load failure does **not** blank cards — **Try again** reloads trackers (`LoadErrorState`). A later credit-card refresh fail keeps last tiles + the same inline **Try again**. A credit-card load fail with **no** ledger tiles still keeps **tracker** tiles + inline Try again. Trackers-only keeps last tracker tiles on tracker fail. Full-page spinner / full-screen `LoadErrorState` only when there is nothing to paint yet (no cards **and** no trackers). |
| Source | On the **Cards** title line (`AppHeader` `titleRight`): one cycling selected `FilterChip` (**All** / **Accounts** / **Trackers** + count badge), default chip type (smaller than the **Cards** title). **Trackers** is Intelligence purple (`FilterChip` `tone`); **All** / **Accounts** stay blue. Tap advances. Counts are hub totals (credit-card accounts + trackers, including archived cards), not the Paid slice. Paid / Due soon / Overdue stay below the All-cards picker. |
| List order | Last closed statement: **Overdue → Due soon → Paid**, then **earliest due date** first (then name). Accounts and trackers **mix** in that order (an overdue tracker sits above a paid account). Incomplete / no last statement after Paid. Archive uses the same order. The All-cards picker is unchanged. |
| Archive | Collapsed control at end; expand shows archived cards |
| Empty | No Add button — point user to Settings. Title-line **All / Accounts / Trackers** cycle still shows. Trackers-only empty points at Settings → Accounts → Bill trackers. |
| Tap complete card | → `/cards/{accountId}` |
| Tap tracker tile | → `/cards/trackers/{trackerId}` — same `CardsCycleCard` list as a ledger card (open first). Closed box: Statement date · Due date · Fully paid on (maths covering date, else tick date). Green **Toggle** / **Payment** / **Tog+Pay** under the period when paid. Tracker **Paid** is **—** when there are no payment rows (not ₹0). Blank statement still dashes Due / Pending. No CF / charges / cashback. Open cycle is not tappable (no log row yet). Closed tap → cycle log titled with the period range (`formatPeriodRangeLabel`, same as a ledger statement). **Statement amount** (auto-save on calculator confirm; X clears) · **Payments** (inner `GradientSurface` rows, date + amount one line, same `fontSize.body`; tap opens Add/Edit overlay with footer Delete) · **Fully paid** toggle last — heading is **Fully paid** plus a purple ** - {tick date}** only while the toggle is on (`paid_ticked_on_iso` on today / cleared off). Green `DaysPill`s show how it is paid: **Toggle**, **Payment**, or both (`billTrackerPaidVia`). Paid by maths **or** toggle washes the page with `moneyFlow.income.screenTint`. Blank statement + payments stays unpaid until the toggle. |
| Card detail header | Same sticky-note ring as the account ledger / Settings → Accounts (`AccountNotesIconButton`). Opens that card’s notes pad. No + / SMS / Open ledger on this header (hub stays a picture). |
| Tap statement cycle | → `/cards/{accountId}/statement/{closeIso}` — **category spend first** (`CardStatementCategoryScreen`): Analysis hub category panel (`nameAlwaysExpands`: name/chevron expands; empty expand shows **No subcategories**; amount opens that category’s cycle charges). **Paid** tile under the list (polarity pill; tap → payment rows only). Dashed **Show all transactions** (same control as Budget breakup) opens the **full-page** `/cards/statement-transactions` list with **Paid** then **Cycle charges** (`lineGroups` + `groupByDay`). Category / sub / Paid drills use the same page (`compactHeader` + day groups). Back from a tapped row returns to that page at the same scroll (Show all / Paid / category — same `TransactionDrillPage` as Analysis / Budget). Charge totals are statement `deltaMinor` (`buildStatementChargeCategoryRows`). **%** ring opens **Cashback report** picker (**Cashback amount** or **Cashback rates**); either opens the matching Analysis report with this card + statement cycle locked (`cardStatementCashbackReportHref`, `lockScope`). **Cashback rates** from here also shows **No Cashback Rate × n** on each category/sub row for blank-% spends (hidden when 0; not on Payees view; Analysis hub unchanged). Viz-only (no Add). Missing card → EmptyState **Card not found** (same copy as card detail). Unknown cycle id → **Statement not found** (same copy as tracker cycle log). Refresh fail **with** a cached ledger keeps the last statement and shows the error inline. Full-screen error only when there is no ledger. Bill-tracker cycle logs are unchanged. |
| Daily payment reminder (Android) | Optional tray alert when last closed statement unsettled — see §5.10 header bell + `application/cards/syncCardPaymentReminderSchedule` |

#### Daily payment reminder (Android tray)

| Rule | Behavior |
|------|----------|
| Platform | **Android only** (`expo-notifications`); iOS hidden |
| Settings | Account types → header **bell** → overlay: on/off + local time (default **off**, **09:00**) |
| Who | Non-archived complete ledger cards **and** bill trackers. Two independent tray jobs (same bell + clock). |
| Payment pending | Daily at the saved time if **any closed** cycle is still unpaid (red). Amount = Cards last unpaid bill (no CF double count). Open cycle ignored. Resync on open/leave and after every transaction add/edit/delete (debounced ~400ms). |
| Statement generated | One ping **per card**, morning **after** close (cycle 13 → 14th), even if ₹0. Fires **5 seconds after** the saved time. Next **6 months** booked. Resync on first open of a new civil day and on account add/edit/delete — not on every transaction. |
| Silent | Pending omitted when no closed statement owes. Statement pings still fire on those mornings. |
| Copy | Pending: count title + bullets (`name — amount pending · due date · Due in N / Overdue N`). Statement: `Statement generated` / `{name} — new statement ready · closed {date}`. |
| Tap | Either tray item → Cards tab `/(tabs)/cards` (`navigateToTab` — do not `push`) |
| Permission | On without grant → save blocked; bell **!** when on but permission missing. Save with the bell On also asks Android 12+ **exact alarms** (`SCHEDULE_EXACT_ALARM`) so the daily/oneshot clock can fire while the app is closed: always on Off→On, and once per install (`storage/prefs/cardExactAlarmAsk` + `shouldAskCardExactAlarm`) when it was already On. A later grant becomes exact on the next foreground reschedule; denial still leaves inexact alarms. Grant, and any Save that will open the notification sheet or Alarms & reminders, takes the overlay off screen first (`useHideOverlayForSystemScreen`) and shows it again only when that screen closes — except a successful Save, which stays closed. The bell brings the overlay back if that screen is still open. |
| Icon / accent | Same small + large tray icons + `#00B4FF` as SMS live (`ui/notifications/androidTray.ts` + `expo-notifications` / SMS plugin meta-data). Native rebuild + reinstall required for icon changes. |

#### Detail (`/cards/[accountId]`)

| Element | Behavior |
|---------|----------|
| Title | Card emoji + name; back to hub |
| Cycles | Newest first: open (blue) then closed red/green. Refresh fail keeps last cycles + inline error; full-screen `LoadErrorState` only when there is nothing to show. |
| Open | CF · Current cycle · Due · Balance position; no payment pot; statement/due + **today / tomorrow / in next N days** |
| Pending (red) | Title period is **one line** (`numberOfLines={1}` + fit) next to **Pymt pending** (not Payment pending). CF · charges · Due · Paid · Pending; a short rule sits above the **Due amount** and **Paid** rupees only (`amountRule`). Last payment date **yellow**; under Due: Due in N / Overdue N |
| Paid (green) | Fully paid on green (on time) or red + **Late by N days** under Fully paid on when late; Late chip when late |
| Cashback | Net signed cashback per cycle after cap rules when configured (open capped ≤ today). Yearly/quarterly caps use the **full cap period** then a **FIFO slice** for that cycle (earlier cycles keep the cap first). Per-txn ledger captions stay raw |

#### Domain seam

| Piece | Location |
|-------|----------|
| Statement windows | `domain/dates/statementWindows.ts` — open + N closed, close inclusive, open through close civil day, due = close + grace |
| Status engine | `domain/creditCardStatus/buildCreditCardStatus.ts` — FIFO closed pots only, CF, opening pot, hub + cycles |
| Cap rules (host) | `features/cashbackCap` — `loadAndApplyCashbackCapsToCreditCardStatus` after domain build in `storage/local/creditCardStatus.ts` |
| Storage load | `storage/local/creditCardStatus.ts` — list CC accounts (incl. archived), map txs, call domain |
| Hooks | `ui/cards/useCreditCardStatus.ts` — `useCardsHub` / `useCardsDetail` |

**Money rules (simple signed balance — `domain/creditCardStatus/engineLogic.md`):**

```
CF (opening) + cycle charges = Due
Due − payments = Pending   ← closing, SIGNED (may be negative if overpaid)
Pending → next cycle CF
```

1. **History** = open + all closed cycles from opening as-of / earliest txn (no 12-cap).
2. **Opening outstanding** = first CF.
3. **Paid** = actual payment total in window (not capped at Due).
4. **Pending** can be any amount: **&gt;0** owed, **0** exact, **&lt;0** excess credit.
5. Open cycle: CF + charges so far; no Paid/Pending pot.
6. Cards hub tiles show no ledger outstanding beside the card name (removed — the old header figure was the full ledger balance, same as Home, and was confused with statement Due / Pending). The engine still returns `outstandingDisplayMinor`; Limit → Used uses the same debt.

#### Load errors

Shared `LoadErrorState` card + **Try again** (hub and detail). Refresh fail with last paint keeps the tiles/cycles + inline error (`listRefreshPaint` / `cardsHubPaintGate`).

---

### 5.3c Transaction search host — `/transactions/search` (ticket **08a**)

Shared full-screen search for **Home**, **Transactions tab**, **account ledger**, and form **Link to another transaction**.

| Control | Behavior |
|---------|----------|
| Search field | **All row fields by default** — Account · Category · Subcategory · Remarks · Payment mode · Payee · Tags · Cashback · Amount · Transaction ID (`matchesTransactionSearchQuery`). Case-insensitive continuous-token match, tokens may hit different fields. **Amount** matches both plain and grouped (`1000` and `1,000`; Indian + Western). Filter sheet **Search fields** section multi-selects which fields are searched (default all; deselect/select toggles; custom selection shows an active chip and counts as one filter group; per-section ✕ / Clear all restore all). Focuses **after** the stack sheet enter (`useEnterTransitionReady`) so the IME does not open mid-slide. Header well is `TransactionSearchQueryField`. Typed × uses `SearchQueryClearButton` (blur first so a closed keyboard does not reopen). The native field is **not** a controlled `value` while typing (`useBufferedTextInput`) so a slow result re-render cannot repeat keys or double a space; × width is reserved empty so the first character does not shrink the box |
| Filter button | Blurs the search field + dismisses the keyboard, then opens the sheet; badge = count of active filter **groups**. Overlay does **not** wait on IME. It waits for RN Modal `onShow`, then starts the `sheet` rise on the card's first layout (backdrop + card together). Do not attach enter on the first Modal frame or in the same commit as a heavy list — Android would finish the rise off-screen or during Yoga, then snap. |
| Active chips | Under search bar after Apply; ✕ removes one constraint immediately. Date-range chips use `formatIsoRangeForDisplay` (no weekday): both ends **`date to date`**, start only **`From date`**, end only **`Until date`**. Full label, one line — chip grows, the row scrolls (`horizontalChipNoTruncate`). Do not restore a per-chip `maxWidth` or `…` for an open date |
| Filter sheet | Header: tappable **Filters ▾** (jump list → scroll + flash, same inset as Subcategories / Linked budgets; jump to a hidden long list **clears Search… first**) then one row **Search…** (`SearchQueryField`, no `onClose`) + **Clear all** chip (`FilterChip`). Typed Search… shows the same `close-circle`; tap clears the query only (ticks stay — do not wire that X to **Clear all**) and blurs + dismisses the keyboard (same as opening Filters from Search — a closed keyboard must not reopen). Search narrows **Account · Category · Subcategory · Payee · Payment mode · Tags** (`matchesSearchQuery`); already-ticked chips stay visible; empty long lists hide while searching. **Search fields** is the first section: multi-select chips for the fields the main search box matches (default all selected; tap to deselect / select; custom selection counts as an active group). Type chips use the same wrapping `Chip` well as Account / Payee (**↓ Exp · ◈ Inv · ↑ Inc · ⇄ Trf** — glyphs + `ledgerPeriodFlowLabel`). Jump flash and section dividers are full-bleed (`selectSheetStyles.sheetListBleed` + `sheetListContent` re-pad for chips; `colors.primarySoft` / `colors.dividerSoft`). Time frame · Account · **Hide archived accounts** (default off — history includes them) · Category · Subcategory · Payee · Payment mode · Amount min~max · Link (Has/No) · Reconciled Marked (Reco Tag ✓/✕) · Attachment · Source. Per-section ✕ · Clear all. **Cancel · Apply stay pinned** under the scroll (`CenteredOverlay` `footer` — same as MasterEditorModal). Account chips are **live accounts only**. **Investment** chip = expense + live category `is_investment` (same split as Home/Analysis); Expense chip excludes investment. **Category** and **Subcategory** chips sit in **Expense · Investment · Income** subsections (`groupFilterChipsByFlow`); other filter groups stay flat. Subcategory still needs a category first. A subcategory pick **narrows only its parent**: A + B then B.1 → all of A (every subcategory) **and** only B.1 (`categoryIdsNarrowedBySubcategories`). Do not AND subcategory across every selected category |
| Account filter | **Always shown**. Ledger opens with that account **pre-selected** (changeable). Home/Transactions: none pre-selected |
| Time frame | Account **month** ledger search also pre-selects that civil month (start/end of month). Months hub / recent: account only. Changeable like account. |
| Link filter | **Has link** matches **either end** of a link (A→B shows both A and B) |
| Results | Ledger-style rows. Caption **centered under the search field, above filter chips**: **N transactions** when the query and filters are idle (`searchResultCountLabel`); **N matches** when a query or filter is on (includes ledger account / month pre-select), including **0 matches**. Type is `fontSize.sm`. When **at least one** row is listed (idle full list or matches), a sideways-scroll **Exp · Inv · Inc · NET (Exp+Inv+Inc) · Trf** strip sits under the count (`LedgerPeriodTotalsRow` `density="scroll"`). Amounts use Settings grouping (`formatSignedMoneyMinor` / transfer volume) and do not shrink — the row scrolls. Hide the strip on **0 matches** / empty list. Math is `summarizeGlobalListTotals` when 0 or 2+ accounts (same I/E/Inv split as Home; **NET** title is **NET (Exp+Inv+Inc)** with Exp/Inv/Inc in flow colours; transfers in Trf + `netCount`, **not** in Net). **Exactly one** account filter uses ledger-signed amounts (`signedDeltaForAccount`) so a transfer A→B is − on A / + on B and **day Net includes it**. Same chrome on browse and **Link transaction**. Search waits for the sheet enter, then loads **full history** (all accounts, or one account when that filter is on). First visit shows the spinner; coming back keeps the list (`useSoftRefreshLoading`). No newest-400 window, no “Showing newest N” banner, no **Load next**. First-load failure → `LoadErrorState` + Try again. A later reload failure keeps the last results and shows the error in red above the list (`listRefreshPaint`). |
| Tap (browse) | → transaction detail |
| Tap (`mode=link`) | Sets link on form via pick bridge + back (form draft preserved) |
| Params | `accountId` (one account) · `accountIds` (comma-separated, multi) · `yearMonth` (`YYYY-MM` → Time frame) · `mode=link` · `excludeId` (hide self when editing). Link picker pre-selects the draft transaction's account(s) — both legs for transfers — using the same active filter chips as browse search |
| Close | Back |

---

### 5.4 Settings root — `/(tabs)/settings`

Groups with Copilot accents (blue Data / orange Display / green Masters / purple Intelligence / pink Security). Backup & Restore hub reuses the Data (blue) SettingsList chrome. Tile hops use `pushSettingsScreen` (same shape as `navigateToTab` — do not `router.push` a Settings href from this hub).

First-load fail (no warm cache and the snapshot fetch throws) → `LoadErrorState` + Try again. After a successful paint, a failed refresh keeps the last snapshot + inline error (`listRefreshPaint` class — do not blank the hub).

#### Group: Data (blue)

| Tile | Value | Navigable? | Detail |
|------|-------|------------|--------|
| Storage mode | Offline / Online | **No** | Explains mode; Online says cloud later; Offline copy mentions Excel backup |
| Backup & Restore | — | **Yes** | → `/settings/backup-restore` — Excel + Full backup |

#### Group: Display (orange)

| Tile | Value | Navigable? |
|------|-------|------------|
| Currency | e.g. `₹ · INR` | → `/settings/currency` (symbol + code; display only) |
| Date & time format | e.g. `DD-MM-YYYY` + sample | → `/settings/date-format` |
| Amount format | Indian / Western / No decimals title | → `/settings/amount-format` |
| Financial year | e.g. `April start` | → `/settings/financial-year` |

#### Group: Masters (green)

| Tile | Summary | Route |
|------|---------|-------|
| Master scope | Global / Account-wise summary | `/settings/master-scope` |
| Accounts | `N account(s)` | `/settings/accounts` |
| Account types | `N type(s)` | `/settings/account-types` |
| Categories | `N categor(y/ies)` | `/settings/categories` |
| Payment modes | `N mode(s)` | `/settings/payment-modes` |
| Tags | `N tag(s)` | `/settings/tags` |
| Payees | `N payee(s)` | `/settings/payees` |
| Cashback rates | `N rate(s)` | `/settings/cashback-rates` |

**Not a root tile:** Subcategories (open from Categories → `/settings/subcategories?categoryId=` or bare `/settings/subcategories`).

#### Group: Intelligence (purple)

| Tile | Platforms | Route |
|------|-----------|-------|
| Recurring | All | `/settings/recurring` |
| SMS Helper | Android only | `/settings/sms-helper` |
| SMS mappings | Android only, **off** (`SMS_MAPPINGS_ENABLED`) | `/settings/sms-mappings` (no tile until enabled) |

#### Group: Security (pink)

| Tile | Shown value | Route |
|------|-------------|-------|
| App PIN | Off / On | `/settings/app-pin` |

**App PIN (ticket 12A):** Optional 4-digit PIN hashed in `user_profile.pin_hash` (`expo-crypto` salted SHA-256, wire `v1$salt$digest`). Lock screen on every cold start and every return to foreground (`PinLockProvider` in root layout). Native splash does **not** hide on fonts alone — `PinLockProvider` hides it after `isAppPinEnabled` settles. A thrown hash read stays locked (`pinLockCoversApp`; keypad “Could not load App PIN”). Do not use `ready && pinEnabled` (that flashes Home). Set (enter twice) / change / turn off require confirm or current PIN. **Forgot PIN** → two WarningDialogs → `wipeAllLocalUserData` (delete product tables including **account notes**, clear attachment files, reseed starters, `pin_hash` null, reset **group accounts by type** and card-reminder on/off + time). No biometrics. Full backup **omits `pin_hash` from the `.embackup` file** and also clears it on restore so a restored device does not inherit the old PIN.

#### App PIN detail — `/settings/app-pin`

| Mode | Behavior |
|------|----------|
| **Home (Off)** | Turn on → Create PIN → Confirm PIN → On + session unlocked. Do not paint Off / Turn on until `isAppPinEnabled` succeeds. First-load fail → `LoadErrorState` + Try again (not Off). Refresh fail keeps the last known On/Off + inline error. `setAppPin` without the current PIN stays the confirmed-off **create** path only. |
| **Home (On)** | Change PIN (current → new → confirm) · Turn off (verify current) |
| **Lock (app-wide)** | Splash until PIN status is known. Full-screen Modal (own `GestureHandlerRootView`): 4 dots + keypad; wrong PIN clears + “Wrong PIN”; thrown PIN read stays locked; Forgot → wipe flow |
| **Back during setup** | Returns to App PIN home (does not leave Settings mid-flow) |

---

### 5.4 Backup & Restore hub — `/settings/backup-restore`

Android **Auto Backup is off** (`android.allowBackup: false` in `app.json` + `plugins/withAndroidDevicePrivacy.js` extraction rules). Google Drive / device-to-device copy is not a second export. The only backups are the in-app Full backup, Excel, and Attachments zip. Unused **microphone** is blocked (`expo-image-picker` `microphonePermission: false`). **Draw over other apps** is stripped from release; Dev keeps it for the Expo developer menu.

| Card | Behavior |
|------|----------|
| **Excel Export and Import** | → `/settings/excel` |
| **Full Backup and Restore** | → `/settings/full-backup` — Create / Restore `.embackup` (ticket **15**) |
| **Full Export** (own card) | **Full ZIP Export** — one tap builds `WM$G-full-export-YYYY-MM-DD_HH-MM.zip` in cache + opens system share (no screen): root holds `all_transactions_export_YYYY-MM-DD_HH-MM.xlsx` (**Include masters ON**), `WM$G-backup-YYYY-MM-DD_HH-MM.embackup`, and `attachments_backup_YYYY-MM-DD_HH-MM.zip` when present attachment bytes exist (skipped when none). Same wall-clock stamp for all four names. When sharing is unavailable the zip stays in cache + notice shows the filename; failed build/share shows an error dialog and deletes temp files + any partial outer zip; reused `exportAttachmentsZip`, `buildExportWorkbook`, `serializeBackup`, `shareCacheFileThenDelete` (`importExport/fullZipExport.ts`). Row shows `Building…` while running and double-tap is locked. |
| **Attachments** | → `/settings/attachments` — Backup / Restore zip + All attachments (epic **16** / A06). Zip includes transaction, account-note, and **bill-tracker-note** files. New zips store `files/{original name.ext}` (Share/Open sanitizing; duplicate names become `stem (2).ext`). Older zips used `files/{uuid}` with no extension — restore still finds those. Restore: pick zip → confirm “N file(s) will rematch to transactions and notes” → optional overwrite → import. Rematch is by attachment id (last path segment so `files/{id}` still hits `{id}`); wrapping-folder zips (`folder/manifest.json`) still work; **files sitting in `files/` but missing from `manifest.json` still rematch** (legacy exact `files/{id}` only — never strip a filename extension to guess an id — then simulated exported filename, then unique original filename with size; a short manifest must not leave those photos grey); after UUID hits, unique original filename + byte size rematch the **unmatched remainder** (not only when zero UUIDs hit). Manifest validates blank/whitespace fields, duplicate ids/paths, path escapes, 2 MB cap; restore preflights matched members and syncs DB `byte_size` (decoded bytes) + manifest `original_filename` / `content_type` in one transaction (failure rolls back files + DB). Zero matches reject the whole zip (copy says whether the books have 0 records vs ids that do not overlap). Android picker accepts zip / x-zip-compressed / octet-stream. All attachments: **Full file names** toggle, compact summary wells, and Sort all scroll with the list (not pinned). Three full-width split cards (stacked, compact): **Transactions \| Files** (all); **Found \| Transactions \| Total size** (Found number green; Transactions = txns with a file on this phone; size = found bytes only); **Not found \| Transactions** (Not found number amber; Transactions = txns with a missing file). Counts use grouping commas. Tap a card to filter; tap Found / Not found again = all. No chip strip. One row was tried and clipped large counts. Filename stem + extension **pill** at the end (e.g. `receipt` + `JPG`); filename → fullscreen; fullscreen **Rename file** (`create-outline`, same glyph as txn/note Edit — not on the list rows); blue **T-12** / **Account notes · …** → that transaction or notes doorway. Coming back from that transaction or note **reloads** the list (no spinner flash) so a re-attached file is no longer File not found. Refresh fail with rows already painted keeps the list + inline error (`attachmentsAllPaint`); full-screen `LoadErrorState` only when there is nothing to show. After a books-only full restore, records stay linked but bytes are gone — All list + txn/note strips **grey the chip/row + warning mark** and say **File not on this phone** (tap still opens File not found). |

### 5.4c Attachments hub — `/settings/attachments`

Path: Settings → Data → Backup & Restore → Attachments. Same `HubActionCard` chrome as Excel and Full backup (green Backup, blue Restore, amber All).

| Control | Behavior |
|---------|----------|
| **Backup attachments** | → `/settings/attachments-backup` — count load fail is `LoadErrorState` + Try again (never wells at 0). After a successful count, a later fail keeps the last numbers + inline error. **Backup & share** holds `createExclusiveActionLock` until share settles. After a successful share the cache zip is deleted (kept only when share is unavailable). |
| **Restore attachments** | → `/settings/attachments-restore` — **Choose .zip** holds `createExclusiveActionLock` until plan/import settles. |
| **All attachments** | → `/settings/attachments-all` — first-load fail → `LoadErrorState`. Refresh fail with rows keeps the list + inline error (`attachmentsAllPaint` / `listRefreshPaint`). |

Leaf screens and zip rematch are unchanged — see the Attachments row in §5.4.

### 5.4b Full backup — `/settings/full-backup` (ticket **15**)

| Flow | Behavior |
|------|----------|
| **Create backup** | Summary (masters + I/E/T/Total + **budgets / bill trackers / cashback cap rules / bank check days / notes / SMS memory / SMS mappings / payee aliases** wells + attachments count/size) → Create & share → `.embackup`. Failed summary load with nothing painted → `LoadErrorState` + Try again (never a leftover spinner). Spinner only before the first successful summary (`useSoftRefreshLoading`). Refresh fail keeps last counts + inline error (never clears the summary, never silent). After a successful share the cache `.embackup` is deleted (kept only when share is unavailable). If any receipt **files** are on disk, WarningDialog asks to also share the attachments zip. That question leaves the screen before the zip share sheet opens (`useHideOverlayForSystemScreen`) and stays off after the share finishes. Confirm = one tap of the shared zip runner (same as Attachments → Backup). Not now keeps the books file. Zip failure does not undo the `.embackup`. No offer when zero files are present. Exclusive lock on Create & share (not React `sharing` alone). |
| **Restore** | Pick file → validate (forward-only schema + required profile + no broken links) → preview (same extra wells as Create) → confirm full replace (details list transactions, accounts, **budgets, bill trackers, cashback cap rules, bank check days, notes, SMS memory, SMS mappings, payee aliases**, attachments). If the file has **0** budgets/trackers/cap rules/bank check days/notes/SMS fingerprints/SMS mappings/aliases/attachments and this phone has some, preview + confirm say those live rows will be deleted. Write with FKs off (pragma in autocommit) then `PRAGMA foreign_key_check` before commit; orphans / missing profile / **a crashed FK check** **ROLLBACK** (ledger unchanged). Then clear permanent files under `attachments/` **and** abandoned `temp/` drafts (temp cleanup failure counts as cleanup failed); leftover extras are swept. If that wipe fails, success copy says **old photos may still be on this phone** (not “may look missing”). Refresh live chrome (PIN status, SMS Helper toggles/inbox, Android card-reminder jobs including statement-generated; same-day statement-horizon memory is reset so restore is not skipped; a chrome throw cannot flip a restored ledger to failed) → **green success screen** (same copy + summary using the freshly reloaded restored profile display format; income wash + green title). Commit failure → **red fail screen** (“Restore failed” / ledger unchanged / Try again back to preview) — no `Alert.alert`. Post-commit `PRAGMA foreign_keys = ON` failure no longer rejects: success shows a restart note (`foreignKeysRestored: false`). If the backup has attachment **records**, WarningDialog asks to restore the zip now. That question leaves the screen before the file picker opens and comes back if the picker is cancelled (`useHideOverlayForSystemScreen`); a zip failure hides the offer before showing its notice so two Modals never stack. Then picker → **confirm N files will rematch** → optional overwrite → rematch by id, wrapping-folder zip, omitted `files/` members (exact legacy id only — no extension-stem guessing — then simulated export name, then unique filename), then unique filename+size on the **unmatched remainder**). Zip inflate is size-checked vs the manifest and capped; writes go to `{id}.part` then the final file; a failure deletes `.part` and dests this run already replaced (0 files left). The zip is loaded once for plan + import; restored DB metadata (`byte_size` from decoded bytes; manifest filename/content type) syncs in one transaction and a sync failure rolls back files + DB. Exclusive lock on Restore / zip offer. Skip / wrong zip / cancel / zip failure does **not** undo the ledger. If the zip finds no records, the notice says whether the books have 0 attachment rows (restore the `.embackup` first) or the ids do not match this backup. Done still goes Home. Restore still clears `pin_hash` and does not copy a PIN; the lock re-reads status so the keypad / Forgot PIN cannot appear after restore. If App PIN was on just before the restore, the green success screen adds a one-line note to turn it back on in Settings → App PIN. Replace-or-nothing: a damaged file never installs a broken ledger. Pick/validate errors before confirm stay as notices. Pre-parse/parse caps: 64 MB file, 200k total rows, 1M-char cells; schema below v16 rejected; shape/format/schema/integrity re-checked inside `commitRestore`. Integrity refuses missing account types, foreign/missing `user_id` rows, duplicate/untrimmed attachment ids across the three attachment tables, and broken links before DELETE. Success summary reloads the restored profile so `amountDisplayFormat` is current; Edit/profile errors fall back when Error message is blank. |
| Scope | Transactions (incl. `reward_point_value_paise` snapshot), accounts (incl. `reward_point_value_paise`), masters, prefs, recurring, SMS keywords + **fingerprints/sync**, **SMS mappings** (live rules), **budgets** (parent cards + leftover slices, integer paise), **bill trackers** (master + cycles + payments + notes + note-file **metadata**), **cashback cap rules** (rules + % links + period overrides), **bank check days**, attachment **metadata** (txn + account notes + tracker notes); excludes PIN (**omitted from the file** + cleared on restore), freemium used (recalc), file **bytes**, device_session. Attachment `storage_key` is rewritten to `attachments/{id}` on restore (ids must be path-safe; duplicate/trimmed ids refused). A fingerprint that points at a missing transaction refuses the file before DELETE. Account `type` must resolve to a backed-up `account_types.name`; every table with `user_id` must match the backup profile owner. Profile update checks affected row count inside the transaction. Restore inserts linked-transaction parents before children (cycle fallback keeps original order). Wipe warnings/counts now cover SMS sync/keywords, transaction/recurring tags, master-scope settings, tracker cycles/payments/notes, cap rule rates/overrides and per-attachment-table misses (new counts optional/default 0 for old files). Excel may export tracker **masters** (and budget parent/leftover lists) when Include masters is ON; it does **not** carry tracker cycles/payments or cap rules. Phone migrate is full backup. Do not delete the Bill Trackers sheet to “match” an older sentence. |
| Older backups | Schema versions below **v16** are refused (earliest format-v1 `.embackup`). Missing columns filled from `RESTORE_COLUMN_DEFAULTS` (e.g. SMS `parsing_enabled` / `live_notifications_enabled` → Off; `group_accounts_by_type` → 0; `accounts.is_archived` → 0; `categories.is_investment` → 0; `reward_point_value_paise` → 100) so pre-archive / pre-v21 `.embackup` restores without NOT NULL errors. Pre-v28 files omit `budgets`; pre-v29 files omit bill trackers; pre-v32 files omit cashback cap rules; pre-v37 files omit bank check days; pre-v38 files leave `minimum_balance_minor` blank; restore still **deletes live budget / tracker / cap / bank-day rows** (full replace). Broken leftover links (`parent_budget_id` / category / sub), tracker child links, bank check account refs, or cap rule/rate/override refs refuse the file before DELETE. Restore inserts parent cards before leftover slices; tracker parents before cycles / payments / notes; cap rules before rule rates and period overrides. |
| Format | JSON `.embackup`, `WM$G-backup-YYYY-MM-DD_HH-MM.embackup` (prefix = `APP_SHORT_NAME`). Older `ExpenseManager-backup-…` files still restore — restore keys off contents, not the file name. |

### 5.4a Excel hub — `/settings/excel` (ticket **09** + **17** / PRD §14)

Path: Settings → Data → Backup & Restore → Excel.

| Control | Behavior |
|---------|----------|
| Header **Download template** | Import-only workbook: Instructions + six master sheets (Icon where schema allows; optional **Aliases** on Payees; no **Sort Order**) + **Transactions** (§14.8 headers including optional **Time**); **no** Accounts / Account Types / Bill Trackers / Recurring / Budgets; **no** export-only columns; creator **WM$G**; file `ExpenseManager_import_template.xlsx` |
| **Import transactions** | → `/settings/excel-import` — sheet **Transactions** only; ignore masters/unknown sheets. **Add-only** (new T-ids); same file again **duplicates**. Not a phone migrate — use full backup to replace. |
| **Import masters** | → `/settings/excel-import-masters` — six master sheets; create-missing; Icon on create; optional Payees **Aliases** (comma-separated, validated and stored on the new payee); Tag names reject comma/semicolon; Account-wise data rows fail whole import; ≤150/sheet (hub meta uses the same `MAX_MASTER_SHEET_ROWS` constant); preview = create counts. **Accounts / Account Types / Bill Trackers / Recurring / Budgets ignored.** |
| **Export** | → `/settings/excel-export` — all txs; summary counts **Exp / Inv / Inc / Trf / Total** (`classifyReportingFlow`; Type column on the sheet stays stored Expense). **Include masters** default **OFF**; when ON: **Accounts** (export-only; Color + Sort Order + Reward Point Value) + **Account Types** + **Bill Trackers** + six master sheets (Sort Order; Payees Aliases) + **Recurring** + **Budgets** + Transactions |
| Intro copy | Transactions + global masters (not “transactions only”). Import-masters hub meta uses `MAX_MASTER_SHEET_ROWS` (**150**) |

**Prototype (flow only):** `prototype/excel-masters/`. **Samples:** `docs/samples/README-excel-masters-sample.md` — the v4.21 `.xlsx` files there are **legacy/out-of-date** (marked in the README); in-app Download template / export are current authority.

#### Import transactions — `/settings/excel-import`

**Chrome:** shared `ui/excel/excelImportWizardShared.tsx` (pick / errors / step dots); this screen owns validate/commit/preview/success. Corners use official `radii` only (`card` heroes, `sm` interiors, `pill` success circle). Type uses `fontSize` keys only (no 9 / 32 / 36 / 40). Drop / file glyphs are `fontSize.emoji`. Action-well icons are `iconSize.empty`; file X is `iconSize.close`; card › is `iconSize.chevron`.

| Step | Behavior |
|------|----------|
| Pick | System document picker (official xlsx MIME **and** `application/octet-stream`); rules list; **Validate file** (no DB write); 0-byte file meta shows `0 KB`; corrupt workbook shows the friendly open-failure message. Amount text may include a currency symbol / spaces; commas are stripped; numeric cells with more than 2 decimals fail (not silently rounded). Date cells: ISO `YYYY-MM-DD`, Excel serial, or Date cells read by their UTC civil day (a date+time cell never shifts in IST). A file with no Transactions sheet says so (not a missing-column list). Only **Date** + **Type** headers are required to exist; optional and unused type-specific columns may be blank or omitted (rows still require their Type cells). Duplicate tag names on one row are collapsed. Remarks longer than 2000 characters fail the file. Self-links and duplicate non-empty valid `Transaction Id` values fail. Error **excelRow** is the spreadsheet row (blank rows in between do not shift it). Archived-account lines refuse the whole file (unarchive first or use Full backup). **Cashback Percent:** blank = no rate; `0` = 0%; numeric `0.05` (Excel percent cell) = 5%; text `"5"` = 5%; a transfer row with any cashback percent fails. |
| Validating | Spinner; ExcelJS load + `validateImport` |
| Errors | All-or-nothing; count + up to 5 examples (Excel row + **column name** + message; `1 row` singular); re-pick. **Red** expense wash so the blocked file reads at a glance |
| Preview | Grand I/E/T; metadata; full virtualized list (Global Transactions chrome); day Exp/Inv/Inc/Trf counts (zeros omitted; mixed days add `·` total) |
| Confirm | `commitImport` in one SQLite transaction; new `T-######`; status `excel_import`; optional **Time** → `transaction_time` (`HH:mm` or null); **Cashback Percent** blank = no rate, `0` / `0%` = explicit 0%; **Linked Transaction Id** — export writes parent on child rows and children on parent rows; **Linked Parent Id** (export-only) is authoritative for parent direction on export-shaped re-import; without it a single `T-######` that matches a **Transaction Id** on another row links to that newly imported row, otherwise to an existing device T-id; file T-id is never stored as the new display id; comma/semicolon lists with **multiple** ids (parent export rows) import with no link; self-links fail |
| Success / fail | **Green** success screen (same copy + check + stats). Commit throw → **red** “Import failed” / nothing saved / Try again back to preview. Pick/open errors stay notices |
| Cap | ≤1000 data rows; freemium stub unlimited until ticket 12 |

#### Import masters — `/settings/excel-import-masters`

**Chrome:** same shared wizard module; this screen owns masters validate/commit/preview/success.

| Step | Behavior |
|------|----------|
| Pick | Same picker; master-sheet rules; Transactions ignored |
| Validate | `rawMasterSheetsFromWorkbook` + `validateMastersImport` (no writes) |
| Errors | Block entire masters import; examples with row + column. **Red** expense wash |
| Preview | Create counts per type + skipped / collapsed metadata |
| Confirm | `commitMastersImport` create-missing only in **one `runDbWrite` + SQLite transaction** (unqueued creates — nested `runDbWrite` deadlocks); mid-fail rolls back all creates from that import; Icon on create; freemium does not count master creates |
| Success / fail | **Green** “Masters imported” screen (same copy). Commit throw → **red** “Import failed” / nothing saved / Try again |

#### Export summary — `/settings/excel-export`

| Control | Behavior |
|---------|----------|
| Display only | Grand I/E/T/Total on one card row + per-account I/E/T. Counts reuse shared `CountCell` (grouped per Settings amount format, single line, auto-shrinks so 5+ digits never wrap); per-account cells shrink the same way. |
| File name | `all_transactions_export_YYYY-MM-DD_HH-MM.xlsx` — 24h stamp |
| Export & share | ExcelJS → system share; cache xlsx deleted after share (kept when share is unavailable). If row count > 1000, amber note: this file cannot be imported back - use Full backup. Any master sheet > 150 rows gets the same amber note (master import cap). Archived-account warning shows only when exported transactions actually reference an archived account (independent of Include masters); unarchive those pots or use Full backup. Master export column widths size to header text (`Icon` compact); empty-state copy includes Account Types; budget rows keep deterministic category order. |
| Data columns | PRD §14.4.1 (Transaction Id, Time, running balances, Tags `a, b`, Linked Transaction Id child→parent + parent→children `a, b`, Linked Parent Id export-only on child rows, Cashback Amount, Reward Point Value, Recurring Template, SMS Text, Attachments, Attachment Size MB 2dp incl. `0.00`, Created/Updated, …) |
| Include masters | Default **off**; when on: **Accounts** (name, type, icon, opening/current positive outstanding for cards, as-of, card fields, minimum balance, archived, reward point value, color, sort order, **notes**, **attachment names**) + **Account Types** (name, credit card, system, sort order) + **Bill Trackers** (name, icon, billing day, grace, notes, attachment names, sort order) + six global master sheets (Sort Order; Payees Aliases) + Icon + **Recurring** (rules: amounts, accounts, pattern/schedule, skip dates) + **Budgets** (parent + sub-category cards: category, role, kind, grain, amount, dates). Account-wise empty + tip; template unchanged (no export-only sheets; no Sort Order). **0 transactions + Include masters ON** still shares (lists only). **0 + OFF** stays empty state. Cycles/payments/photos are **not** in Excel — Full backup + attachments zip. |
| Load failure | `LoadErrorState` + Try again (`excelExportPaint` — never paint a failed load as “No transactions yet”). Refresh fail with already-loaded rows (or a masters-only summary) keeps the summary + inline error. Spinner only before the first successful paint (`useSoftRefreshLoading`). |

**Module:** `importExport/excel` — `validateImport` / `commitImport` · `validateMastersImport` / `commitMastersImport` · `buildExportWorkbook` · template. Stack: ExcelJS + Zod + expo-document-picker / sharing.

### 5.4b Currency — `/settings/currency`

| Field | Behavior |
|-------|----------|
| Symbol | Required; max 8 chars; applied to money labels app-wide |
| Code | Optional ISO-style (default INR); Settings tile summary |
| Save | Success only after SQLite write; does **not** rewrite stored minor units |
| Load | Same `useProfileSettingScreen` shell as date/amount/FY: first fail → `LoadErrorState`; refresh fail keeps last fields + inline error |

### 5.4c Financial year — `/settings/financial-year`

| Control | Behavior |
|---------|----------|
| Start month | January–December picker (default **April**) |
| Effect | Home **Current financial year** windows + period math only |
| Storage | `user_profile.fy_start_month` (1–12); never rewrites ISO ledger dates |
| Load | Same profile-pref shell: spinner only before the first successful paint; refresh fail keeps the picker |

---

### 5.5 Date format — `/settings/date-format`

**UI:** `DisplayFormatPicker` — **live preview** + original grouped radio list; Display-section **orange** accent on preview / selected row / radio.  
**Shell:** `useProfileSettingScreen` + `ProfileSettingLoadGate` (shared with amount / FY / currency).

**Options (single select, auto-save on tap):**

| Value | Sample (for 2026-01-05) |
|-------|-------------------------|
| `DD-MM-YYYY` | 05-01-2026 |
| `DD-MMM-YYYY` | 05-Jan-2026 |
| `YYYY-MM-DD` | 2026-01-05 |
| `MM-DD-YYYY` | 01-05-2026 |

**Default:** `DD-MM-YYYY`.  
**Storage:** profile only; **never** rewrites ledger ISO dates.  
**Load failure:** `LoadErrorState` + **Try again** on the first failed profile read. After a successful paint, a failed refresh keeps the picker + inline error (`useProfileSettingScreen` + `useSoftRefreshLoading`). **Save failure:** reverts selection + error text.

---

### 5.6 Amount format — `/settings/amount-format`

**UI:** same picker (live ₹ preview + radio list; orange accent).

| Value (stored) | Title in UI | Sample |
|----------------|-------------|--------|
| `indian` | Indian (lakhs) | 12,34,567.89 |
| `western` | USA / International | 1,234,567.89 |
| `integer` | **No comma separator** | **1234567.89** (2 decimals, no grouping) |

**Default:** `indian`.  
**Effect:** AmountField, MoneyText, calculator commit, account forms, Home, **and integer counts** (backup wells, All attachments, search “N matches”, SMS inbox match count) via `formatGroupedCount` — same grouping, **no decimals** on counts.  
**Storage:** still integer **paise** minor units. Profile key remains `integer` for schema compatibility.  
**Load failure:** `LoadErrorState` + **Try again** on the first failed profile read. After a successful paint, a failed refresh keeps the picker + inline error. **Save failure:** roll back selection + error text.

---

### 5.7 Settings → Accounts — `/settings/accounts`

Manage list (flat, global order = Home order).

| Action | Behavior |
|--------|----------|
| A→Z / Z→A | Live accounts only — by account **name** — same plan → paint → dense `reorderAccounts` path as other manage lists |
| Drag | Live accounts only. Optimistic paint + persist `accounts.sort_order` |
| + | → `/accounts/new` |
| Empty | EmptyState → Add account (only after a **successful** load with no live **or** archived accounts) |
| Load failure | `LoadErrorState` + Try again when there are no rows (`accountsSettingsPaint` — never paint a failed load as empty). Refresh fail with rows keeps the list + inline error. |
| Tap name/type | → `/accounts/{id}/edit` |
| Tap metrics (Start / Opening / Last / Current) | → `/accounts/{id}/ledger` (archived rows: whole card → Edit) |
| Archive | Dashed **Show archive · N** field at the end (same chrome as Analysis **View all categories**). Tap a card → Edit account (unarchive / delete). |

**Row content:** Type (uppercase) · Name · Start date + Opening · Last txn / Current balance. Last txn **title** uses the same purple relative-day hint as Home (`LastTxnMetricTitle` — `Last txn (3 days ago)`). Last txn **date** uses the Home weekday policy (`05-Aug-2026 · Tue`); Start date stays compact (no weekday).  
Opening and Current use signed `+/−` (`stockBalanceAmountDisplay`). Current = domain running balance via `listAccountCurrentBalances`.  
Emoji: account icon or type default via `EmojiIcon` / `resolveAccountEmoji`.

---

### 5.8 New account — `/accounts/new`

Stack title: **New account**.  
Form: `AccountForm` (see §6). Footer: Cancel · Save (no Delete).

| Case | Behavior |
|------|----------|
| Sheet enter | Solid `SheetEnterShell` until `useEnterTransitionReady` — then spinner / form (same as Add transaction) |
| Types / profile fail | Spinner, then `LoadErrorState` + Try again (never an empty type list) |
| Save OK | Create in SQLite; navigate back |
| Validation fail | Inline error (Zod / domain messages) |
| Duplicate name | Error (unique per user, case-insensitive) |
| Cancel | Same as Back: dirty → **Discard changes?** (Keep editing / Discard) |

Default type: first type in list order (usually Bank after seed).

---

### 5.9 Edit account — `/accounts/{id}/edit`

Stack title: **Edit account**.  
Waits for the sheet enter before SQLite / spinner (same as New account).  
Footer: Cancel · **Delete** · Save.  
**Archived** switch (edit only). Save after flipping it confirms both ways: archive keeps history, hides pickers / Home live stack, and **pauses** recurring templates on that account; unarchive restores the pot and **leaves templates paused**. New account cannot start archived. `listAccounts` stays live-only; `listAccountsIncludingArchived` feeds Home / Settings Archive / search hide-filter. Create/update/reconcile transaction and Excel import refuse archived accounts (`ARCHIVED_ACCOUNT_CLOSED_MESSAGE`). Cashback-rates **Apply** drops archived pots from a mixed batch (writes live only). Ledger `+` / SMS / transaction Edit+Copy hide when the pot (or either transfer leg) is archived; detail also omits the reconcile toggle.

#### Delete (PRD §9.4 two warnings)

| Step | Dialog |
|------|--------|
| 1 `impact` | Account name, total transactions to delete, transfers count, non-transfer count; urge Excel backup (Excel not built yet — copy still shown) |
| 2 `final` | Final confirm destructive |
| Confirm final | `deleteAccount` cascade; back on success |

Impact uses `getAccountDeleteImpact` (txn + transfer counts). Counts become non-zero once transactions exist.

#### Other cases

| Case | Behavior |
|------|----------|
| Account missing | Load error message |
| Save OK | Update; back |

---

### 5.10 Account types — `/settings/account-types`

| Action | Behavior |
|--------|----------|
| List | System + custom; meta System/Custom · Card |
| A→Z / Z→A | By type **name** — via `useManageSortableList` (plan → paint → `reorderAccountTypes`) |
| Drag | Optimistic paint + background write chain |
| + | Create modal |
| Tap | Edit modal |
| Header (Android) | **Bell** → card payment reminder overlay (on/off, time, notification permission) |

#### Card payment reminder (Android)

| Control | Behavior |
|---------|----------|
| Entry | Top-right header bell (`CardPaymentReminderHeaderButton`) |
| Overlay | `CenteredOverlay` in screen body (Fabric-safe): toggle, `TimeField`, **FormFooter** Save/Cancel (`safeArea={false}`, `onSave={onSave}` — not homemade Buttons). System permission screens use the same hide-and-restore trip as SMS Helper permissions. |
| Default | Off; time **09:00** local |
| Permission | Enable requires notification grant; **!** badge when on but missing |
| Storage | `user_profile.card_payment_reminder_enabled` · `card_payment_reminder_time` (HH:mm) |


| Field | Rules |
|-------|--------|
| Name | Required; unique case-insensitive; **system name locked** on edit |
| Credit card behaviour | `Toggle` → `is_credit_card` |

#### Delete

| Case | Behavior |
|------|----------|
| System type (Bank, Cash, Wallet, Credit card) | No delete control |
| Custom type | WarningDialog: N accounts using type → type cleared to blank on those accounts; card fields cleared if no longer card-kind |

#### Seeded system types

| Name | is_credit_card | Deletable |
|------|----------------|-----------|
| Bank | false | No |
| Cash | false | No |
| Wallet | false | No |
| Credit card | true | No |

User may add custom types (optionally card-flagged).  
**Empty:** shared `EmptyState` + **Add account type** (system seeds mean this is rare). Search miss = **No matches**.

---

### 5.11 Categories — `/settings/categories`

#### Kind filter chips

Shared `FilterChipStrip` (`MASTER_KIND_FILTER_CHIPS`: All=`blue`, Expense=`red`, Income=`green`). Kind tap keeps the last list — it is **not** a first-load spinner (do not `setLoading(true)`).

| Filter | Effect |
|--------|--------|
| All | All kinds (default) |
| Expense | Expense only |
| Income | Income only |

A→Z / drag / create respect current filter for list + sort scope.  
**Empty:** shared `EmptyState` + **Add category** (system Others usually keep the list from being empty). Search miss = **No matches**.

| Filter | A→Z partition |
|--------|----------------|
| All | Per **kind** independently (expense dense 0…n−1, income dense 0…n−1), then list merges by `sort_order` + name |
| Expense / Income | Single flat name sort for that kind only |

#### Row

Emoji · Name · kind chip · **Investment** badge when flagged (orange) · system badge if Others · subcategory count · open subcategories affordance.

#### Create / edit (`MasterEditorModal`)

| Field | Rules |
|-------|--------|
| Name | Required; unique per kind (global) |
| Kind | SelectField Expense / Income (create defaults from filter) |
| Icon | **`EmojiIconField`** (single emoji), optional |
| Investment | Toggle on **expense** only (hidden for income). Marks category for Home/Analysis **reporting** split; transactions stay **expense** type. System **Others** cannot be investment. Turn off before changing kind to Income (K2). |

#### System Others

| Action | Allowed? |
|--------|----------|
| Reorder | Yes |
| Edit | No — notice explaining catch-all |
| Delete | No |
| Add subcategories | No (blocked on sub screen too) |
| Mark Investment | No |

Two system rows: **Others** expense + **Others** income.

#### Delete user category

WarningDialog shows:

- Category name, kind  
- Transactions → reassigned to Others (count or None)  
- Subcategories count → deleted with category  

#### Navigate to subs

Opens `/settings/subcategories?categoryId={id}` (scrolls/highlights that parent box).

---

### 5.12 Subcategories — `/settings/subcategories`

**Layout:** **Grouped by parent category** — each category is a surface box; subs are compact drag tiles inside that box. Category order follows Categories list. Reorder is **within parent only**.

**Shared primitives:** `ManageListToolbar`, `ManageSortableList`, `MasterEditorModal`, `WarningDialog`, `useReorderWriteChain` (non-coalescing multi-group), `planAlphabeticalListOrder` (partition = parent). Grouping + `categoryId` scroll/highlight are the only local special cases (screen cannot use flat `useManageSortableList` shell, but A→Z still uses the **same domain plan + dense reorder**).

| Case | Behavior |
|------|----------|
| Open with `?categoryId=` | Loads all groups; scrolls/highlights that parent |
| Open without param | Shows all non-blocked parents (kind filter applies) |
| Parent is system Others | Cannot add subs under Others |
| Kind filter | All / Expense / Income `FilterChipStrip` (same `MASTER_KIND_FILTER_CHIPS` as Categories) |
| Toolbar A→Z / Z→A | Plans visible groups only (`getPartitionKey` = `categoryId`); paints via `subs` state; persists one dense reorder per parent |

CRUD: name + optional emoji (icon normalize at storage write). Parent can be changed in edit modal (SelectField of valid parents; same-kind only on edit).  
Delete → nulls `transactions.subcategory_id` when txs exist (count shown).  
Add: **+** on each category box header (toolbar Add hidden).  
**No custom categories:** shared `EmptyState` + **Add category** (opens Categories). Search miss = **No matches**. A category box with no subs still uses the quiet in-box line (that box already has +).

---

### 5.13 Payment modes — `/settings/payment-modes`

**Implementation:** thin route → `SimpleMasterManageScreen` + `createPaymentModesManageConfig` (shared with tags/payees). Storage via `simpleMasters` path.  
**Empty:** shared `EmptyState` + **Add payment mode** (seeded modes mean this is rare).

| Field | Rules |
|-------|--------|
| Name | Required; unique (global) |
| Icon | Optional emoji (`EmojiIconField`) |

**Delete:** WarningDialog with txn count → clears `payment_mode_id` on those txs (when txs exist).  
**Unique clash:** product “already exists” only on real UNIQUE failures (`isUniqueConstraintError`).

#### Seeded modes

UPI 📱 · Card 💳 · Net banking 🏦 · Cash 💵 · Wallet 👛.

---

### 5.14 Tags — `/settings/tags`

**Implementation:** `SimpleMasterManageScreen` + `createTagsManageConfig` (name-only; no icon field).  
**Display:** list / editor / delete copy show `#Name`. **Storage:** `tags.name` is bare (`Personal`, never `#Personal`) via `domain/tags` + `tagInputSchema` transform.

| Field | Rules |
|-------|--------|
| Name | Required; unique global |

**Delete:** clears `transaction_tags` and `recurring_template_tags` links (combined count shown).  
**Seed:** empty list (user creates). Empty screen = shared `EmptyState` + **Add tag**.  
**No icon.**

---

### 5.15 Payees — `/settings/payees`

**Implementation:** `SimpleMasterManageScreen` + `createPayeesManageConfig`. Name + optional emoji.  
**Aliases (discardable `features/smsPayeeAliases`, on via `SMS_PAYEE_ALIASES_ENABLED`):** Add/Edit shows SMS Helper–style chips plus an always-visible dashed **+ Add alias** row that opens an Add-alias popup (big field, live inline errors, Add disabled until valid; keyboard opens by itself via the shared §4.5a autofocus gate). The row is tinted neutral via `DashedFieldButton` `accent` + `smsKeywordAddAccent` to match the alias chips (same rule as the SMS Helper account keyword rows). Phrases allowed (`APL`, `AMAZON PAY`). List row shows aliases as read-only pills, dot-separated, wrapping. Search matches aliases. Unique pool with names (trim ends, ignore capitals, keep inner spaces; min 3 including inner spaces). SMS inbox/notification Add fills Payee from an exact whole-phrase hit (name or alias); 2+ hits → tappable names under Payee then hide after a pick; transfers fill too. Excel export Payees sheet adds `Aliases`; import reads Aliases for newly created payees (existing payees are skipped). Full backup round-trips `payee_aliases`. Scope conversion carries aliases (Global → Account-wise copies onto every clone; merge unions onto the survivor). The invalid-alias dialog title is the generic `extraInvalidTitle` config slot (default `'Could not add'`).  
**Delete:** clears `payee_id` on txs; the payee's own alias rows are deleted explicitly (account delete removes only that account's payees' aliases).  
**Seed:** empty. Empty screen = shared `EmptyState` + **Add payee**.

---

### 5.16 Account ledger — `/accounts/{id}/ledger`

Per-account transaction list with **domain-computed** running balance per line (B1: full-history balance after each line).  
**L/R padding:** `layout.screenHorizontalPadding` (**12**), same as transaction form.

#### Browse modes

| Mode | Entry | Load |
|------|--------|------|
| **By month** (default) | Month list first (not auto-open current month) | Full month when opened |
| **Recent** | Dashed **Recent Transactions** under the FY field on the months hub | First **100** newest; dashed **Load next 100** field adds +100; **no page numbers** |

Months hub: FY period field (full width) then **Recent Transactions**. Month and Recent are separate stack screens.

#### Headers

| Place | Content |
|-------|---------|
| Top | Account name + **Bal on {last txn date}** (`accentPurple`) + **signed** amount (`+/−`, `formatSignedMoneyMinor`) in a **polarity pill** (`MoneyPolarityPill`, same green/red wash as day-header Net). Credit card with a limit adds a second centered line **Remaining limit {unsigned money}** (`available = limit + Bal`; hub/Recent = live, month detail = that month's closing; green ≥ ₹0, red when over-limit; hidden for non-cards or no limit). Non-card account with a minimum balance adds the same line with floor math (`remaining = Bal − minimum`, floored at ₹0; below the floor appends muted `(₹X short)` in the same line; hidden when no floor). **Tap Remaining limit** opens a read-only popup (`AccountBalanceDetailOverlay`, same field titles as Add/Edit account). Card rows: Current balance (that header Bal), Remaining limit, Credit limit, Billing cycle day (statement-period sentence, or **Not set**), Payment grace period (due sentence, or **Not set**). Other accounts: Current balance, Remaining limit, and Minimum balance only. Close or tap outside dismisses. Shared `AccountBalanceStack` on the months hub, a month, and Recent. **+ Add** → new txn with `accountId` |
| Nav title | Account name (month list) · month label (`MMMM yyyy`) · “Recent” |
| Search | Header **search** icon → `/transactions/search?accountId=` (account pre-selected) |
| **Recent only** | **Date range** of all **currently loaded** rows (min–max `transaction_date`, profile date format). **No** period Exp/Inc/Trf/NET on Recent header |
| Month detail | Day headers show **signed** Net (`+` inflow / `−` outflow, same as month-hub Net); month hub stack is Exp / Inv / Inc / Trf / Net (+ counts) |
| Month list row | Month label + **signed closing balance** (`stockBalanceAmountDisplay`, same `+/−` as header Bal) + **Exp / Inv / Inc / Trf / Net** with **count next to each amount**; period amounts are **signed cash-flow** (`+` inflow / `−` outflow, same as Home / account cards); **NET count = all txs in month** |

#### Totals math (T1)

- Domain: `domain/money/ledgerPeriodStats.ts` — sums **signed account `deltaMinor`** by type; **Inv** = expense + live category `is_investment` (same `classifyReportingFlow` as Home/Analysis); lifestyle **Exp** excludes those.
- **Expense / Investment / Income / Transfer(net) / NET**; NET = sum of all deltas in the window; NET count = all txs.
- **Day headers** (month + Recent + Global Transactions): date **same row** as signed **Net** (`ledgerDayHeaderNetDisplay`) + count.
- **Recent day totals (D3):** always from **full calendar day** in account history (not only loaded rows). List may show a subset of that day until Load more. **Global Transactions** uses the same full-day Net for dates on the current page (`listGlobalDayTotalsForIsoDates`) — do not sum only the loaded slice. Last-good full-day totals live on the existing `GlobalRecentPaintCache` (`dayTotals`); remount seeds from that map, not from summing cached page rows. First visit with no cached `dayTotals` waits for SQLite (or a page-row seed until load).

#### Sort / display

- Engine order: date → time → sort_key → `created_at` (existing §10.6).
- **Display:** newest first (reverse of chrono, including clock time). Within day, later `transaction_time` first; date-only rows after timed rows.

#### Row card (`TransactionLedgerCard`)

| Field | Rule |
|-------|------|
| Leading emoji | Sub icon → category icon → ⇄ transfer; blank if none |
| Category / sub | Income/expense: names; blank if missing. **Transfer (X1):** “Transfer” + **counterparty account name**. Category colored with `moneyFlow.*.solid` |
| Amount | Signed delta (+ green / − soft red); right column |
| Running balance | After this line (true full history); **muted** (not polarity-colored) under amount |
| Notes | Remarks, **max 2 lines**; omit if empty; aligned under title (emoji column reserved) |
| Payment mode | Small pill chip; omit if empty |
| **Not on card** | Date (day group only), T-id, payee, tags |
| Card marks | Link (`link-outline`), attachment (`document-attach-outline`), and source (`chatbubble-outline` / `sync-outline` / `grid-outline` via `transactionSourceIcon`) — Ionicons `TRANSACTION_SOURCE_ICON_SIZE` 15px, one in-flow row side by side at bottom-right under the card row; never absolute, never over remarks |
| Surface | Type tint (`moneyFlow`); border on inner View; **no** left multi-color bar |
| Density | Tight padding (`space[6]`/`space[8]`); list aims for dense scan (≥10 rows) |

#### Chrome density

| Element | Pattern |
|---------|---------|
| L/R pad | `layout.screenHorizontalPadding` (12) |
| Mode switch | Full-width **segmented** control (By month / Recent) |
| Account name | Omitted in body when stack title already is the account (month list); shown when title is month/Recent |
| Day header | Date **pill** + **inline signed Net** (`Net +₹… (n)` / `Net -₹… (n)`, same row) |
| Month list | Compact surface cards; 4 equal-width Exp/Inc/Trf/NET cells; chevron |
| Totals component | `LedgerPeriodTotalsRow` — `default` / `compact` grid, `stack` month hub, `scroll` Search (Exp · Inv · Inc · NET (Exp+Inv+Inc) · Trf), or `inline` for days |
| Months-hub Recent | Full-width dashed **Recent Transactions** under the FY period field (`DashedFieldButton`). Period field stretches to Screen L/R pad. Not a header clock icon. |

Tap row → `/transactions/{id}` view-only **detail**; Edit is a second tap.  
Empty → EmptyState → Add transaction.  
Load failure (hub / month / Recent / statement) → `LoadErrorState` + Try again.  
Transfer rows appear on **both** account ledgers with opposite signed deltas + each side’s counterparty name.

---

### 5.17 New transaction — `/transactions/new`

Stack title: **New transaction**. Optional `?accountId=` preselects account. Copy from a detail page uses `?copyFrom={sourceId}` (seed only — Save creates a **new** row).

Form: `TransactionForm` — see §6a. Footer: Cancel · Save.

| Case | Behavior |
|------|----------|
| Sheet enter | `useEnterTransitionReady` + `SheetEnterShell` before SQLite / spinner / form. Same gate on Edit transaction, Search, New/Edit account, Edit notes, New/Edit recurring, catch-up, and transaction view |
| Guided popups (blank New) | Auto-open next field: type → account (skip if prefilled) → amount → **date → time** → category → subcategory when that parent has children. Date and time always open after amount even when the form already shows today / now. Cancel on a popup stops the chain. Copy / catch-up / refund-link stay manual |
| Guided popups (SMS Add) | Same chain; skip type, **date**, **time**, and any field the SMS already filled (amount/account). Inbox Add and notification tap use this path. User can still change date/time by tapping the field. |
| Save OK (blank / SMS / catch-up) | SQLite create + T-id allocate; navigate back |
| Save OK (copy) | Same create; **replace** New with `/transactions/{newId}` — do not pop back to the source detail |
| Cancel (copy) | Back to the source detail (nothing saved) |
| Validation fail | WarningDialog notice (matrix / amounts / accounts) |
| Save fail | Notice; stay on form |

---

### 5.18 Edit transaction — `/transactions/{id}/edit`

Stack title: **Edit transaction**. Footer: Cancel · **Delete** · Save.

| Case | Behavior |
|------|----------|
| Save OK | Update (display_id unchanged); back |
| Delete confirm | WarningDialog → hard delete; children `linked_transaction_id` cleared; T-id never reused |
| Missing id | Error state |

---

### 5.19 Hidden / utility routes

| Route | Behavior |
|-------|----------|
| `/(tabs)/accounts` | **Removed** — use `/settings/accounts` (Masters) |
| `+not-found` | Expo not-found screen |

---

### 5.20 SMS Helper (Android) — ticket **14**

**Canonical product:** `PRD/PRD.md` §29. **Hidden on iOS** (`isSmsFeatureAvailable`).

#### 5.20.1 Three paths (do not conflate)

| Path | Trigger | Code | Inbox list | Notifications |
|------|---------|------|------------|---------------|
| **Foreground catch-up** | App → `active`; SMS permission granted | `SmsProvider.refreshCatchUp` → `runCatchUpSync` | Full rebuild: 90 days ∩ 100 SMS | None |
| **Full Rescan** | Inbox ↻ (after dialog) or Settings **Full Rescan** | `runFullRescan` — clears `cancelled` fingerprints first, then same rebuild | Same window; cancelled return | None |
| **Live** | SMS arrives | `SmsLiveReceiver` is the **sole notification poster**, in foreground, background, and closed states. It posts NotificationCompat immediately from `sms_live_native.json` (toggles, keywords, payees, account keywords, profile date/time format). There is no JS heartbeat or foreground skip. JS `subscribeToIncomingSms` → `processLiveSms` only updates the inbox; delayed events never post a second notification. The native snapshot is refreshed on settings changes and app-state changes. No headless JS, no FGS. | Prepends **one** candidate when UI path runs; catch-up rebuilds list on return | System tray if amount + parsing/live toggles On. The same native Amount \| Payee \| Date \| Time content is used in every state. Repeat broadcasts replace the same body-hash tray item. |

**Shared rebuild** (`application/sms/sync.ts` → `rebuildPendingInbox`):

1. Native inbox read with **`maxCount: 100`** and **`minDateMs`** = now − 90 days (same window as domain select)
2. `parseCapturedMessages` with keywords + fingerprint states
3. `stampWatermark` — `last_sms_sync_at = max(current, newest receivedAt in scan)`

`last_sms_sync_at` is **Last sync** in the refresh dialog only — it does **not** filter which SMS appear in the list.

#### 5.20.2 Live notification (as-built)

**Files:** `plugins/smsLiveNativeSources.js` (sole native poster), `capture/android/smsLiveNativeConfig.ts` (atomic settings snapshot), `capture/android/smsListener.ts`, `enrichLiveSms.ts`, `application/sms/sync.ts` (`processLiveSms`, inbox only), `ui/sms/notifications.ts` (permissions/tap compatibility), `ui/sms/SmsProvider.tsx`.

| Step | Behaviour |
|------|-----------|
| Listen | `react-native-android-sms-listener` — one broadcast per SMS (body + sender) |
| Enrich | Read last **5 min**, max **30** inbox rows; match body + sender → `deviceSmsId` for `dev:{id}` fingerprint |
| Parse | Same rules as inbox (`parseSmsMessage`) — honour cancelled/added |
| Skip | JS creates no inbox candidate; watermark may still advance. Native notifications independently use the saved keyword/amount gate. |
| Candidate + amount | JS prepends to `candidates` state only. Android posts immediately from SMS_RECEIVED; notification delivery does not wait for parsing, inbox reads, JS timers, or a settings refresh. |
| Title | **Amount \| Payee \| Date \| Time**, rendered by the existing Android receiver in every app state. Amount preserves the full token at the first currency chip in the SMS. Payee is one saved name/alias in the applicable scope; ambiguous/missing hits are omitted. Date/time use the native snapshot of profile display preferences. A parsed date with no clock leaves time empty. |
| Body | The native summary line, then the full SMS (BigText). Parse cautions remain on inbox cards; JS does not enrich or replace tray content. |
| Icon | **Small** (status bar): white `$` ring silhouette, tinted `#00B4FF`. **Large** (shade card left avatar): full-colour app logo (`notification_large_icon` from `assets/images/icon.png`). Icons are **native APK resources** — Metro reload never updates them; rebuild + reinstall required. |
| Channel | `sms-candidates` / Bank SMS / HIGH |
| Tap | Expo tray listener **and** `consumeColdStartSmsNotificationTap` **and** native doorway `/sms-live-tap?fp=` **queue** the SMS id + body (`rememberSmsNotificationTap`). Add opens only after the UI is hot (`userId` + `inboxReady`) via `/transactions/new?smsFingerprint=`. If a catch-up is still running and that SMS is not in the list yet, Add waits. Cold start may paint Home first, then push Add with the parsed fields. Last OS response is cleared only after that push. Add looks up the inbox card with `findSmsCandidate` (exact id, then live `hash:…` alias, then unique SMS body) before “SMS candidate not found”. |
| Native delivery | `SmsLiveReceiver` (plugin writes Kotlin on prebuild; `android/` is gitignored) posts NotificationCompat on Bank SMS in **every app state**. The existing Android amount/payee/date/time renderer, channel, icon, and tap link are unchanged. `sms_live_native.json` carries the saved notification settings. Tap is `expensemanager:///sms-live-tap?fp=` → doorway queues Add. Verify with `npm run verify:android-sms`, which also rejects stale generated sources. Plugin `1.9.3`; rebuild + install the matching JS/native APK. Metro reload alone cannot enable the new delivery path. |
| Settings publication | JS writes a unique temporary file beside `sms_live_native.json`, then moves it over the live file without deleting the live file first. Requests publish in order. The receiver sees the previous complete snapshot until the replacement is complete; failed write/move keeps that snapshot and reports an inbox error or the shared SMS-capture error notice. No second cache or schema change. |
| Ownership | Android always owns live SMS notifications. JS performs inbox updates, permission/channel setup, native-settings sync, and tap routing. Existing `sms_js_liveness` files from older installs are ignored. |
| Live toggle | Turning **Live notifications** On runs `ensureSmsNotificationSetup` first (POST_NOTIFICATIONS + Bank SMS channel). If permission denied, Live stays Off. Settings publication must finish before the toggle reports success. Setup/save/publication failures use the shared error notice and permit retry. |
| Dedupe | Native tray id is `sms-candidate:bodyhash:` + the trimmed SMS body hash. Repeat broadcasts replace that item instead of stacking. JS coalesces in-flight inbox events but never posts notifications, including after reopening. |

**Dismiss vs tray Clear (locked behaviour):**

| Action | Effect |
|--------|--------|
| Swipe / **Clear all** in Android shade | Removes notification UI only; candidate **stays** pending |
| Later SMS | Posts **new** notification only — does **not** re-show cleared alerts |
| **Dismiss** on inbox card | `sms_fingerprint_state.cancelled` — hidden until **Hard refresh** (dismissed SMS will be shown again). Slide-away is optimistic; if the hide fails to save, the card comes back and the inbox error banner shows. No confirm (Hard refresh is undo). |

**When live does not notify:** Parsing or Live toggle Off; native skip/OTP keywords; no matching currency/type/amount; missing/disabled `sms_live_native.json`; notification permission/channel disabled by Android. Cancelled/added fingerprints continue to filter the inbox. The native receiver handles new broadcasts from its settings snapshot and does not read ledger fingerprint state. Catch-up on open still rebuilds the inbox list and does **not** re-post tray items.

#### 5.20.3 SMS inbox — `/sms-inbox`

| Element | Behaviour |
|---------|-----------|
| Scope | No `accountId` → all candidates; `?accountId=` → §6.6 account filter (`matchesAccountInboxScope`) |
| Header | Title + count; subtitle scope; actions: **Search** (same type-to-find as Settings masters), **Dismiss all** (warning), **Settings** (fade), **Refresh ↻** |
| Parse chips | Always-visible row under the header (`SmsInboxParseFilterRow`). Four cycling chips — **Account** (Single → Multi → No account → Off), **Date** (In message → Arrived → Off), **Time** (In message → Arrived → No → Off), **Amount** (In message → No → Off). Off = that chip does not hide anything. On chips **stack** (AND). A display-only count `FilterChip` (number only, white on selected fill) sits on the **right** of the row (includes Search; `formatGroupedCount`). Copy/cycle/match: `domain/sms/inboxParseFilter.ts` + `smsInboxParseFilterPaint.ts`. Chips reset when the inbox unmounts (not in the URL). |
| Search | Header search icon opens the same **Search…** box (`SearchQueryField` + `matchesSearchQuery`). Matches SMS body, linked account name, expense/income, and date. Miss → **No matches**. Query is not in the URL. **Dismiss all** still applies to every pending row in the Home/account doorway, not only parse-chip or Search hits. No date-range filter / load more. |
| Callout | Removed from list header — refresh guidance is in ↻ dialog (§7.2.1) only |
| List | `LedgerDaySectionList` + `SmsInboxCandidateRow` / `SmsCandidateCard` |
| Card | Tap expand → full SMS + `[SMS Rcvd: …]` (`formatSmsTimestamp`, display prefs). Date on the card is parsed from the SMS text when a date is found (`In message`); otherwise the phone arrival day (`Arrived`). **Time sits under the date.** If the date is from the SMS, only a clock parsed from that SMS is shown (profile 12h/24h); if none, **No time found** (same class as Amount not detected). Arrival date still shows the arrival clock. Amber **N days far received vs parsed** when that parsed date is more than one calendar day from arrival (or more than 24 hours when the SMS also has a time). Copy: `formatMessageDateFarLabel`. |
| Footer | **Dismiss** (warning) · **Add transaction** (success); long-press Add → transfer. Double-tap Add opens **one** New (`navigateSmsInboxAdd` — not a second FormFooter). Hard refresh copy: dismissed SMS will be shown again (`smsRescanCopy`). |
| Refresh ↻ | `SmsFullRescanDialog` — bullets, orange callout, last sync, visibility colours (green=shown, red=hidden) |
| Pull-to-refresh | **Not shipped** |
| Empty | Shared `EmptyState` (`smsInboxEmptyPaint`). No candidates → **Scan inbox** (same Soft/Hard chooser as header ↻). First scan **fail** → **Could not scan SMS** + **Try again** (not “No SMS candidates”). Denied / unavailable → **Open settings** (not the settings permission strip). Parsing off and scanning have no button. Sync error banner: **Try again** + Dismiss (`SmsSyncErrorBanner`). `inboxReady` is set only after a **successful** catch-up / full rescan — a thrown rebuild is not “candidates loaded”. |

#### 5.20.4 Settings — `/settings/sms-helper`

| Section | Content |
|---------|---------|
| **In-app SMS ask** | First grant: `SmsPermissionAskDialog` — “**WM$G** reads bank SMS… Messages stay on your phone.” (`APP_SHORT_NAME`) |
| **Header permissions** | Top-right `HeaderIconButton` (`SmsHelperPermissionsHeaderButton`) — purple `!` when incomplete. Opens in-screen dialog (not `headerRight` Modal — Fabric crash risk). Three rows: **SMS read**, **Notifications**, **Battery unrestricted**. **Grant permission** / **Open settings** sit in the overlay `footer` (same sticky family as Search Filters). Both use `useHideOverlayForSystemScreen`: the dialog leaves the screen, the shared overlay-exit clock runs, then the system screen opens, and the dialog shows again only when that screen closes, so Back from Android Settings does not flash a hidden popup. Tapping the permissions icon while that screen is still open brings the dialog back. The same trip is used for the card-reminder overlay, the attachment viewer’s Open and Share, and the Attach chooser. Battery “granted” is soft AsyncStorage reviewed flag (no PowerManager native check). Hook: `useSmsHelperPermissionsChrome`. |
| Permission callout | `SmsPermissionCallout` — granted / denied badge on **SMS Helper settings only**. Inbox denied uses `EmptyState` + **Open settings**. **Grant permission** / **Open settings** here are 48px `Button` (success / warning), same as the header permissions dialog. |
| Global keywords | Expense, income, skip, currency, merchant, balance, exclude account numbers (`SmsKeywordSection`) |
| **Field dividers** | Every keyword group, the date-formats field, and the whole Account keywords block close with the shared `SettingsDivider` hairline, overridden to white (`colors.whiteA72`; `space[12]` above a group, `space[6]` above the account block because cards carry `space[10]`). Account keyword cards keep their own card border. |
| Account keywords | Per-account chips (`SmsAccountKeywordEditor`) |
| **Add keyword** | Both lists share one `SmsKeywordAddPopup` (same A4 shape as Add alias, including the dashed **+ Add keyword** row under the chips — no header + button; the row is tinted in the section colour via `DashedFieldButton` `accent` + `smsKeywordAddAccent`, expense red / income green / …): popup title names the field (**Add keyword for Expense keywords** / **Add keyword for {account}**), big field, live chip preview in the section colour (`SmsStaticChip` variant), inline **Already added** on case-insensitive duplicates, Add disabled until valid, keyboard opens via the §4.5a gate. Per-account Add also rejects duplicates (inline add never checked). Account cards use stable `key={row.id}` — saves repaint via the editor's own reload, never a version-bump remount (remount flashed every card's spinner and jumped the scroll). |
| **Reset to defaults (↻)** | Every reset button opens one shared `SmsKeywordResetConfirmDialog` (`WarningDialog`, Keep / Reset, red confirm). Global groups show **Will be removed · N** + **Will be added back · M** in the same `SmsKeywordChipWell` + `SmsStaticChip` wells as the field; per-account clear shows only **Will be removed · N** (no defaults to add back). Diff is case-insensitive (`diffSmsKeywordsForReset`); copy is `smsKeywordResetCopy`. No write until confirmed. |
| **Remove single pill** | Tapping any keyword pill (global groups + per-account) opens the same shared dialog with a **Remove “keyword”?** preview (`smsKeywordRemoveCopyForSingle`, red Remove) showing that chip — nothing is deleted until confirmed. |
| Date formats | Supported patterns info (`SmsDateFormatsSection`) — all 16 examples in one well with per-format sub-headers; example chips + example/storage highlights use the ledger-dates purple (`accentPurple`, same as `RelativeDayHint`), not currency blue. Each sub-header + its pills is a nested group so the well `gap` sits only between groups: header→pills **3** (`space[3]`), pills→next header **6** (`space[6]`). **Account keywords** section title is white (`textPrimary`). |
| Soft / Hard refresh | Compact `SmsHelperAction` (2-line labels, success / danger chips via `confirmPaint`). Permissions **Grant / Open** use 48px `Button` (success / warning). |
| Load | Spinner only before the first successful settings paint (`useSoftRefreshLoading`). First-load fail → `LoadErrorState`. Refresh fail keeps last keywords + inline error. Do not leave `loading || !settings` spinning forever after a throw. |

**Amount parse** (`extractAmountMinor`): use the **first** currency chip in the SMS (`INR`, `₹`, `Rs`, …). Scan ±24 chars around **that helper only**. Pick the **closest** full number. Equal distance → prefer the amount **after** the helper (typical `INR 42,000.00`, not `A/c no. 0111074`). Later chips (Avl Bal / limit) are ignored. No window hit → largest number only if a currency marker exists somewhere.

**Time parse** (`extractDate` → `parseTimeToHm`): date strategies capture an optional trailing clock as 24-hour (`H:MM[:SS]`, `HHMM`, `HHMMSS`) or 12-hour with AM/PM (`H:MM[:SS]`, `HHMM`, `HHMMSS`, with or without seconds/colons and any spacing before AM/PM). 12-hour times convert to storage `HH:mm` (e.g. `07:00:00 PM` / `070000PM` / `0700 PM` → `19:00`). Date and time must be separated by whitespace, comma, or semicolon. Mirror in the Android tray `TIME_TAIL` / `parseClock` (rebuild APK after editing).

#### 5.20.5 Transaction form (SMS path)

| Rule | As-built |
|------|----------|
| Entry | Inbox Add; notification tap; `?smsFingerprint=` on `/transactions/new` |
| Pre-fill | Amount, date, type guess, account rules per PRD §9 |
| SMS block | **Below Remarks**; expandable; **Remove SMS** on new + edit |
| Save | `status=sms`, `sms_body` set; fingerprint **added** in the **same** database write as the expense (`saveSmsTransaction` → `createTransaction` `smsFingerprint`). If the “used” mark fails, the expense is not left posted. |
| Detach on edit | `sms_body` null, `status=manual`; clear **added** fingerprint |
| Freemium | Same as manual — block on Save at limit |

#### 5.20.6 Data model (SQLite)

| Table | Role |
|-------|------|
| `sms_sync_state` | `last_sms_sync_at` per user |
| `sms_helper_settings` | Global keyword JSON arrays |
| `sms_account_keywords` | Per-account chips |
| `sms_fingerprint_state` | `cancelled` \| `added` + optional `transaction_id` |
| `transactions.sms_body` | Attached SMS text while linked |

Schema v14+ (`storage/local/schema.ts`). Fingerprints: `dev:{android_id}` or `hash:{djb2(sender|body)}` (`domain/sms/fingerprint.ts`).

#### 5.20.7 Module index

| Concern | Path |
|---------|------|
| Sync | `application/sms/sync.ts` |
| Parse context | `application/sms/parseContext.ts` |
| Domain parse | `domain/sms/parseSms.ts`, `syncWindow.ts` |
| Inbox parse chips | `domain/sms/inboxParseFilter.ts` + `ui/sms/smsInboxParseFilterPaint.ts` + `SmsInboxParseFilterRow.tsx` |
| Provider | `ui/sms/SmsProvider.tsx` |
| Notifications | `ui/sms/notifications.ts` + tap queue `ui/sms/smsNotificationTap.ts` + `useSmsNotificationTapOpen` |
| OS permissions chrome | `ui/sms/useSmsHelperPermissionsChrome.tsx`, `smsOsPermissions.ts`, `SmsHelperPermissionsHeaderButton.tsx` |
| Inbox screen | `app/sms-inbox.tsx` |
| Inbox empty chrome | `ui/sms/smsInboxEmptyPaint.ts` |
| Rescan copy | `ui/sms/smsRescanCopy.ts` |
| Android capture | `capture/android/smsInbox.ts`, `smsListener.ts`, `enrichLiveSms.ts` |
| Permissions plugin | `plugins/withAndroidSmsPermissions.js` (writes `SmsLiveReceiver` Kotlin on prebuild; receiver posts the tray) |
| Device privacy plugin | `plugins/withAndroidDevicePrivacy.js` — Auto Backup off; overlay stripped from release; debug keeps overlay |
| Debug vs release install | `plugins/withAndroidDevVariant.js` — debug icon **WM$G - Dev** (`com.wmsgmanager.app.dev`); release stays **WM$G** (`com.wmsgmanager.app`) |

#### 5.20.8 Tests

`domain/sms/__tests__/*` (includes `inboxParseFilter.test.ts`), `ui/sms/__tests__/smsInboxParseFilterPaint.test.ts`, `storage/local/__tests__/smsHelper.test.ts` — 124+ SMS-related Jest tests.

---

## 6. Account form field matrix (`AccountForm`)

Used by New + Edit account.

| Field | Always? | Options / input | Notes |
|-------|---------|-----------------|-------|
| **Name** | Yes | Free text | Required on save |
| **Type** | Yes | SelectField of account types in `sort_order` + **None** | CC badge if type is card-kind |
| **Opening balance** / **Outstanding amount** | Yes | AmountField → calculator | Label switches when type is card-kind |
| **As-of date** | Yes | DateField | Defaults to **today** on new |
| **Credit limit** | Card only | AmountField → calculator (optional) | Cleared if type not card |
| **Billing cycle day** | Card only | 1–31 number | Title hint `BILLING_CYCLE_DAY_HINT` → `(1–31, e.g. 15)`. Live helper: `statementPeriodLiveLabel` via `CycleLiveHint` — rule + dated e.g. (`Statement period: 16 of previous month to 15 of current month (e.g. 16-02-2026 to 15-03-2026)`). Same on bill tracker Add/Edit. |
| **Payment grace period** | Card only | 1–45 days after statement | Title hint `PAYMENT_GRACE_PERIOD_HINT` → `(days after statement, e.g. 18–20)`. Live helper: `paymentDueFromGraceLabel` via `CycleLiveHint` — example due date in Settings date format (`15-03-2026 → 04-04-2026`, not a fixed `15 Mar 2026`). Same on bill tracker Add/Edit. |
| **Minimum balance** | Non-card only | AmountField → calculator (optional) | Floor to protect — header Remaining shows balance above it, floored at ₹0 with `(₹X short)` below the floor. Cleared if type becomes card. |
| **Icon** | Yes | `EmojiIconField` | Red × clears. Name-field leading glyph is the stored icon only (`resolveAccountNamePreviewEmoji` — empty Icon → no emoji on Add/Edit). Type-default (`resolveAccountEmoji`) is lists/cards only. |
| **Archived** | Edit only | Toggle | Confirm on Save when the flag changed. Hide from pickers / Home live stack. History stays. |

#### Card-kind detection

Resolved from selected type’s `is_credit_card` (not from name string alone).  
Blank type (`None`) → treated as non-card asset.

#### Footer

| Button | New | Edit |
|--------|-----|------|
| Cancel | Yes | Yes |
| Delete | No | Yes → parent two-step dialog |
| Save | Yes | Yes |

Keyboard-aware scroll keeps fields above sticky footer.

---

## 6a. Transaction form field matrix (`TransactionForm`)

Used by **New + Edit** transaction (one form — no layout fork). **Detail** mirrors the same order (read-only). Layout locked to prototype **Option A** (spec `docs/superpowers/specs/2026-08-03-transaction-form-hero-layout-design.md`).

**Density:** form scroll horizontal inset `layout.screenHorizontalPadding` (12px); Screen body padding flushed so the form owns inset once.  
**Type wash:** `moneyFlow.*.screenTint` full-bleed under content **and** stack header (`TransactionTypeHeaderWash`); footer solid navy (no tint).  
**Hero:** spreadsheet only special surface — Amount · Date|Time · Account (+ To account on transfer); values date/time/account at **17px** (+1 vs body 16).  
**Body groups:** identical outer wells (`TransactionFieldGroup`); gap 12 between groups.  
**Icons:** account options use `resolveAccountEmoji`; category/sub/mode/payee use `resolveMasterEmoji` in labels.

| Field | Expense | Income | Transfer | Notes |
|-------|---------|--------|----------|-------|
| **Type chips** | Expense / Income / Transfer | | | **Above hero**; fixed position; clears category when type family changes. Blank **New** also opens **What do you want to add?** (same three choices). Sheet list height fits those three rows — no leftover scrollbar |
| **Hero · Amount** | Calculator (signed OK) | Calculator (signed OK) | Calculator **> 0** on save | Single compact row title+value+calc; value is `fontSize['4xl']` (24). Full-row opens calculator (`5xl` result, same as Settings format preview) |
| **Hero · Date \| Time** | DateField + TimeField sheets | same | same | Side by side (date ~1.45 flex); icon + value same row; ISO storage; closed display via `formatIsoForDisplay` (profile format + ` · Day`). Blank New auto-opens date then time after amount (today/now seed is not a skip). Time **Clear** leaves time empty and **continues** the guided chain; **Cancel** still **stops** the chain. SMS Add skips those sheets — date/time already come from the SMS (time stays empty when the message has no parseable time) |
| **Hero · Account** | Required (outflow) | Required (inflow) | Required (outflow) | Emoji + name wrap; chevron Add/Edit; gear → Settings Accounts; full-row opens picker. When **Group accounts by type** is on, sheet shows simple type section headers (Settings type order; accounts in Settings list order within type). Search flattens matches. Same helper: `buildAccountSelectOptions` (forms, recurring, analysis account chip). |
| **Hero · To account** | — | — | Required (inflow) | Same chrome as Account; transfer only; To list excludes From; same type grouping when preference on |
| **Body · Category · Sub** | **Category · Subcategory** | **Category · Subcategory** | **From · To** | One group well; pair chrome; two stacked SelectFields; gear on pair title |
| ↳ pair row 1 | Category (required on save) | Category | **From** = disabled mirror of Account | Placeholders: Category / From. Expense + investment category → compact **Inv** pill on closed SelectField + sheet rows (Add/Edit + read-only detail) |
| ↳ pair row 2 | Subcategory optional | Subcategory optional | **To** editable; options **exclude** From | Sub disabled when no category; To ≠ From on save |
| **Body · Remarks** | Auto-grow notes | Auto-grow notes | Auto-grow notes | Own group; one-line floor then grow with content (max 8 lines then scroll). Guided New (blank + SMS) **focuses Remarks and opens the keyboard** after Category (and Subcategory when that category has children). Transfer: after Time (blank) or Amount (SMS). Waits until the picker Modal has fully closed (`afterHostImeFocus`), then `focusHostTextInput` retries until the keyboard shows — one `focus()` is dropped while Android is still releasing the Modal window, and a later `focus()` is ignored. A tap on Remarks stops that retry. Does not lock form scroll before focus (remarks is below the fold). Does not auto-open payment mode / payee / tags / cashback. Cancel on an earlier sheet still stops before this. |
| **Body · Payment mode** | Optional | Optional | Optional | Group with Payee + Tags; SelectField + gear |
| **Body · Payee** | Optional | Optional | Optional | Dynamic label (Payee / Payer / …); gear → payees |
| **Body · Tags** | MultiSelectPillRow chips | same | same | Dashed **Add** chip → multi-select sheet only; gear → tags |
| **Body · Cashback %** | Optional SelectField | Optional SelectField | **Hidden** | Dropdown from cashback master rates; closed well `5%*0.25` (plain `5%` at ₹1.00) with signed ₹ as `valueAccent`; picker rows stay `5%`. While None, suggestion chips under the field (`5% (~70%)` — rate then smaller usage) for **this account + category + subcategory + payee** (empty sub/payee = no-sub / no-payee buckets, not category-only). Usage share of all matching spends; no-rate is in the denominator, not a chip. 100% one rate auto-fills on New / still-None only; None does not instantly re-fill the same match. Edit/copy with a % already set is not overwritten. Nominal % only. Price-tag icon **immediately left of** the gear opens a `CenteredOverlay` of the Cashback rates report for this account (all history); Close returns to the form. Gear → Settings cashback rates. Recurring templates have the gear only (no chips / auto-fill / report button). |
| **Body · Link** | Add: **Link transaction** CTA when unlinked; else value field | Same | Same | Detail/Edit always value field; search `mode=link`. Chip amount uses cash-flow sign (`formatTransactionLinkLabel`): spend **−**, refund **+**, transfer unsigned like the all-accounts list. Pass form/primary amount + type — not the already-signed search-row amount. |
| **Body · Attachments** | Strip + Attach | Strip + Attach | Strip + Attach | Same group as cashback/link; up to 5 files. Missing bytes (books-only restore) grey the chip + warning mark — record stays linked. |
| **Body · SMS** | Only if attached | same | same | Own group; Remove SMS on Add/Edit; hidden when no body |
| **Body · Reconciled** | Checkbox | Checkbox | Checkbox | Title line + checkbox only (no value shell); label **Reconciled** |

#### Master gears (title line + open sheet title)

| Title | Opens (manage list root; user uses **+** to add) |
|--------|--------------------------------------------------|
| Account (hero) | `/settings/accounts` |
| Category · Subcategory (closed pair gear + **Category** open sheet) | `/settings/categories` |
| **Subcategory** open sheet gear | `/settings/subcategories?categoryId={selected}` (+ `accountId` when account-wise); no category → `/settings/subcategories` (+ account if needed). Screen scrolls/highlights that parent group (`manageSubcategoriesHref`) |
| From · To | `/settings/accounts` |
| Payment mode | `/settings/payment-modes` |
| Payee (dynamic label) | `/settings/payees` |
| Tags | `/settings/tags` |
| Cashback % | `/settings/cashback-rates` (gear). Leading price-tag on Add/Edit (not Recurring, not transfer) opens the in-form Cashback rates **report** popup for this account — not this manage list. |

**No gear** on: Amount, Date, Time, Remarks, Link, Attachments, SMS, Reconciled, type chips.  
**Open sheet:** When a master picker sheet is open, the same gear appears on the **sheet title** (right). Tap → Manage route above (Subcategory sheet is the only gear that deep-links to Subcategories).  
**Round-trip:** `push` manage list → Back returns to same New/Edit (or Recurring template) screen; form draft preserved in form state; parent reloads masters via `useFocusEffect` (does not remount form / wipe draft). If Manage was opened from an **open** sheet gear, that picker sheet **reopens** after Back (`useReopenSheetAfterManageGear`). Closed-title gears leave the sheet closed.

#### Footer (matches AccountForm)

Shared `FormFooter` (AccountForm + TransactionForm + recurring + notes + Budget overlay): three `Button` chips in a row; bottom safe-area owned by the footer on full-screen forms (Screen omits `bottom` edge) so Cancel/Save sit in the middle of the bottom chrome. Budget Add/Edit is an overlay — pass `safeArea={false}` so the overlay card padding is not stacked with a second home-indicator lift. Transaction form uses solid navy shelf so type wash does not bleed under the buttons. A second Save tap in the same moment is ignored (`createExclusiveActionLock` — React `saving` greys the chip only after redraw).

| Button | New | Edit |
|--------|-----|------|
| Cancel (`secondary`) | Yes | Yes |
| Delete (`danger`) | No | Yes → one confirm |
| Save (`success`) | Yes | Yes |

Save honesty: success only after SQLite confirms. Pure `buildTransactionInput` before storage.

#### Amount / balance rules (domain)

- Asset: income +, expense − (negative expense refund +), transfer out − / in +.  
- Credit card: spend + outstanding, payment transfer to card −, overpay may go negative.  
- Running balance: never stored as authority; `computeRunningBalances` on read.  
- **Home/list display:** `accountBalanceDisplayMinor` flips card outstanding for UI (debt = − / red). Ledger headers and export keep domain sign.  
- Display ids: `T-000001`… from `user_profile.next_display_txn_seq`; never reuse after delete.

---

## 6b. Form field title → control spacing (as-built checklist)

**Rule (single source of truth):** The gap between a field **title** and its **control** is owned only by `FieldLabel` (`ui/components/FieldLabel.tsx`).

| Token / style | Value | Notes |
|---------------|-------|--------|
| Label type | `fontSize.fieldLabel` (14) | Uppercase name; optional `(hint)` same line |
| **Title → control gap** | **`space[3]` (3px)** | `FieldLabel` row `marginBottom` only (was `space[6]`; halved for denser forms) |
| Field-to-field stack gap | `marginBottom` on each field wrap (usually `space[16]`) | Separate from title→control |

**Do not** put parent `gap` / extra margin **between** a `FieldLabel` and its control. If a parent uses `gap` (e.g. modal body), **wrap** label + control so the flex gap does not stack on top of `FieldLabel`.

### Shared field components (all use `FieldLabel`)

| Component | Path | Label source | Status |
|-----------|------|--------------|--------|
| **FieldLabel** | `ui/components/FieldLabel.tsx` | — | SSOT for title type + title→control gap; optional **gear** (`onGearPress`) on title line only |
| **SelectField** | `ui/components/SelectField.tsx` | props `label` / `hint` / optional gear | ✅; `hideLabel` + `embedded` + `dense` for pair box rows; optional `sectionHeader` on options; open-sheet title gear + reopen-after-Manage |
| **MultiSelectPillRow** | `ui/components/MultiSelectPillRow.tsx` | props `label` + optional gear | ✅ +Choose pill strip + chips (ticket 05a); open-sheet title gear + reopen-after-Manage |
| **TextField** | `ui/components/TextField.tsx` | props `label` / `hint` | ✅ gap = `FieldLabel` only |
| **AmountField** | `ui/components/AmountField.tsx` | props `label` / `hint` | ✅ |
| **DateField** | `ui/components/DateField.tsx` | props `label` / `hint` | ✅ |
| **EmojiIconField** | `ui/components/EmojiIconField.tsx` | fixed `Icon (any emoji)` | ✅ label outside `controlBlock` so wrap/picker `gap` does not stack |
| **MasterEditorModal Name** | `ui/components/MasterEditorModal.tsx` | fixed `Name` | ✅ label + input wrapped; body `gap` is field-to-field only |

### Screen / surface checklist (every title-above-control field)

Use this when adding fields or auditing density. Every row must go through a shared component above (or call `FieldLabel` the same way).

#### Accounts

| Screen / surface | Fields with title above control | Via |
|------------------|---------------------------------|-----|
| New account `/accounts/new` | Name, Type, Opening/Outstanding, As-of date, card fields, Icon | `AccountForm` → shared fields |
| Edit account `/accounts/[id]/edit` | same | `AccountForm` |

| AccountForm field | Component |
|-------------------|-----------|
| Name | `TextField` |
| Type | `SelectField` |
| Opening balance / Outstanding amount | `AmountField` |
| As-of date | `DateField` |
| Credit limit (card) | `AmountField` |
| Billing cycle day (card) | `TextField` |
| Payment grace period (card) | `TextField` |
| Icon | `EmojiIconField` |

#### Transactions

| Screen / surface | Fields with title above control | Via |
|------------------|---------------------------------|-----|
| New / Edit transaction | Hero (Amount, Date, Time, Account, To), Category·Sub / From·To, Remarks, Payment mode, Payee, Tags, Cashback %, Link, Attachments, SMS, Reconciled | `TransactionForm` |
| Detail transaction | Same field order, read-only; `ViewOnlyHintStrip` | `TransactionDetailView` |

| TransactionForm field | Component | Notes |
|-----------------------|-----------|--------|
| Amount (hero) | `TransactionFormHero` + `AmountCalculator` | Compact single-line; full-row → calculator |
| Date / Time (hero) | `TransactionFormHero` + hidden `DateField` / `TimeField` | Sheets opened via `openRequestId`. Time wheels (`TimeWheelColumn`): hours/minutes fling and wrap; AM/PM snaps between the two rows (does not fling off-screen). Same `TimeField` on recurring + card reminder. Guided: **Clear** = empty time + continue; **Cancel** = stop. |
| Account / To (hero) | `TransactionFormHero` + hidden `SelectField` | Gear on Account; chevrons Add/Edit |
| Category · Subcategory / From · To | `TransactionFormCategoryPair` (txn + recurring) / transfer From·To elsewhere | Body group; wrap values; Subcategory sheet gear → Subcategories deep link |
| Remarks | `RemarksField` | Own body group; one-line floor, expands with text. Guided New last step: `focusRequestId` focuses the notes field and opens the keyboard (after cat/sub, or after time/amount on transfer). Chain uses `afterHostImeFocus` (not `afterOverlayExit`) so the picker Modal has released the window, then `focusHostTextInput` retries until `keyboardDidShow` (a single `focus()` stays down most of the time). A finger tap on the notes field cancels that retry so it cannot dismiss the keyboard under the tap. Do not call `useSuppressPreKeyboardFocusScroll` here (that lock keeps remarks off-screen and the IME never opens). Same tap model as TextField: `View` shell, padding on the notes input so a tap hits the native field and the keyboard stays up. Do not wrap this input in `AppPressable` / `FORM_ACTION_PRESS_PROPS`. Grow from `onContentSizeChange` only (`remarksGrowHeight`) — Android contentSize already includes padding; no mirror `Text`. Do not set `lineHeight` / `letterSpacing` on the Android notes field. Keep `scrollEnabled` on. Suggestions and the accept tick stay. Past-note suggestions overlay **above** the value well after the user edits (type/delete); the panel’s bottom sits on the field’s top edge and grows **up** (does not push the well down or cover it). Not on open, focus, or pre-fill alone. Stronger matches sit closer to the field (best last); scroll up for weaker ones. The suggestion list is a gesture-handler `ScrollView` so scrolling it does not move the form — do not disable the form scroll while the list is open (that stopped the list from scrolling). The green accept tick overlays the well (out of flow) so showing it cannot shrink the input or grow the field. Typing uses `useBufferedTextInput` (do not echo a stale `value` into the native field). Host group is `remarksFieldGroupStyle` (txn + recurring). Same component on new/edit transaction, recurring template add/edit. |
| Payment mode / Payee | `SelectField` + gear | Stacked in one body group |
| Tags | `MultiSelectPillRow` presentation=`chips` + gear | Dashed Add → sheet only |
| Cashback % | `SelectField` + gear + leading report icon + `CashbackSuggestPills` | Master rates; hidden on transfer. Chips/auto-fill from `suggestCashbackPercents` (Add/Edit only). Leading icon → `CashbackRatesReportOverlay`. Recurring: gear only. |
| Link | `TransactionLinkCta` (Add unlinked) or `TransactionLinkField` | |
| Attachments | `AttachmentFormSection` | Same group as cashback/link |
| SMS | `TransactionSmsBlock` | Only when attached |
| Reconciled | `TransactionReconciledRow` | Title + checkbox only |

**Not title→control fields** (different pattern; not in this gap rule): Expense/Income/Transfer **type chips**; hero Amount compact title row.

#### Masters (create/edit modals)

| Screen | Title→control fields | Via |
|--------|----------------------|-----|
| Payees `/settings/payees` | Name, Icon | `SimpleMasterManageScreen` → `MasterEditorModal` + `EmojiIconField` |
| Payment modes `/settings/payment-modes` | Name, Icon | same |
| Tags `/settings/tags` | Name (`#` prefix in shell) | same (`showIcon: false`) |
| Categories `/settings/categories` | Name, Kind, Icon | `MasterEditorModal` + `SelectField` + `EmojiIconField` |
| Subcategories `/settings/subcategories` | Name, Category, Icon | `MasterEditorModal` + `SelectField` + `EmojiIconField` |
| Account types `/settings/account-types` | Name | `MasterEditorModal` |

| Account types extra | Pattern | Notes |
|---------------------|---------|--------|
| Credit card behaviour | **Inline** row: text left + `Toggle` right | **Not** title-above-control; does not use `FieldLabel` gap |

#### Display settings (out of scope for this gap)

| Screen | UI | Why excluded |
|--------|-----|--------------|
| Date format `/settings/date-format` | `DisplayFormatPicker` | Live preview + radio list; no `FieldLabel` stack |
| Amount format `/settings/amount-format` | same | same |

### Layout anti-patterns (fixed / avoid)

| Anti-pattern | Where it showed up | Fix |
|--------------|--------------------|-----|
| Parent `gap` between `FieldLabel` and control | `MasterEditorModal` body | Wrap Name label + input in one child |
| Wrap `gap` including `FieldLabel` | `EmojiIconField` | `FieldLabel` outside `controlBlock`; gap only among field + quick picks |

### Change checklist (when adding a form field)

1. Prefer an existing shared field (`TextField`, `AmountField`, `DateField`, `SelectField`, `MultiSelectPillRow`, `EmojiIconField`).  
2. If you need a custom control, render `<FieldLabel label="…" />` then the control in the **same** non-gapped parent (or rely only on `FieldLabel`’s `marginBottom`).  
3. Do **not** hardcode uppercase field titles or a second title→control margin.  
4. Update **this §6b table** for the new field/screen.  
5. To retune density app-wide, change **only** `FieldLabel`’s `marginBottom` (`space[3]` today).

---

## 7. Domain & storage behaviors (non-UI)

### 7.1 Modules (seams)

| Module | Owns | Does not own |
|--------|------|--------------|
| `domain/money` | Minor units, display formats, running balance, calculator eval | SQLite, screens |
| `domain/dates` | ISO parse/format, statement period, payment grace, statement windows | UI chrome |
| `domain/creditCardStatus` | Card hub/cycle snapshots (FIFO, CF, cashback nets) | UI layout, SQLite |
| `storage/local/creditCardStatus` | List CC accounts + load → domain | Business rules (delegates to domain) |
| `domain/listOrder` | Dense assign, `planAlphabeticalListOrder` (flat + partitioned A→Z), next order | SQL |
| `domain/masters` | Others guards, subcategory match, scope resolution | Cascades / conversion I/O |
| `storage/local` | SQLite CRUD incl. transactions + T-id, seeds, dense reorder (A→Z uses same UPDATE as drag) | Business inventing in screens |
| `storage/mode` | AsyncStorage mode + React context | Ledger data |
| `ui/emoji` | Normalize/resolve emoji | Persistence |

### 7.2 Money storage

- Always **integer minor units** (paise).  
- UI converts at boundary (calculator → minor on form save).  
- Never IEEE float as authority.  
- **Rounding** for cashback ₹, calculator equals, and effective % is **half away from zero** (`domain/money` `roundHalfAwayFromZero`). Do not use bare `Math.round` on a signed money value (`-0.5` would become `-0`).  
- **Save/Add** rejects a transaction (and recurring template) whose active amount role is **+0 or −0**. Expense/income: “amount is required.” Transfer: “greater than zero.” Negative expense (refund) is still allowed. Typed `-0` / `-0.00` parse to `+0` then fail that gate.  
- Running balance is **computed**, not a stored ledger column.

### 7.3 Schema version

**Current:** `SCHEMA_VERSION = 38` in `storage/local/schema.ts` (same as this file’s header). Comments in `schema.ts` are the version essay.

| v | Content |
|---|---------|
| 3+ | Date/amount display on profile |
| 4+ | account_types; free-text accounts.type |
| 5+ | sort_order on master tables |
| 6+ | emoji icon on subcategories + payees; masters use emoji (not Ionicons keys as authority) |
| 7+ | `cashback_rates` master (`percent_bp`, `account_id` ready for Account-wise); scope type `cashback_rate` |
| 8+ | `time_display_format` (12h / 24h UI) |
| 9+ | Account-wise unique indexes on masters |
| 10+ | Master scope value `account_wise` (UI: Account-wise) |
| 11+ | `home_period_anchor` |
| 12+ | `transactions.status` includes `sms`; nullable `sms_body` |
| 13+ | `transactions.status` includes `excel_import` |
| 14+ | SMS helper tables (`sms_sync_state`, `sms_helper_settings`, `sms_account_keywords`, `sms_fingerprint_state`) |
| 15+ | `recurring_templates.skip_dates` |
| 16+ | `transaction_attachments` (local-only metadata; bytes on disk) |
| 17 | Master delete-impact indexes |
| 18 | `user_profile.group_accounts_by_type` |
| 19 | Credit-card opening balance cash-flow polarity |
| 20 | `recurring_templates.transaction_time` |
| 21–22 | SMS Helper parsing/live toggles (+ repair ALTER) |
| 23–24 | SMS autofill learning tables — retired in v34 (dropped; `features/smsAutofill` deleted) |
| 25 | `categories.is_investment` |
| 26 | Card payment reminder prefs |
| 27 | `recurring_template_tags` |
| 28 | `budgets` (`features/budget`, `CREATE IF NOT EXISTS`, no wipe) |
| 29 | `bill_trackers*` (`features/billTracker`, `CREATE IF NOT EXISTS`, no wipe) |
| 30 | `cashback_rate_set` on `transactions` + `recurring_templates` (0 = blank / no rate; 1 = a % was set, including 0%). Existing `cashback_percent_bp > 0` marked set. |
| 31 | Partial unique index `idx_transactions_recurring_occurrence` on `(user_id, recurring_template_id, transaction_date)` where `status = 'recurring'` and template id is not null. Catch-up Accept cannot post the same date twice. |
| 32 | `cashback_cap*` (`features/cashbackCap`, `CREATE IF NOT EXISTS`, no wipe) — rules, rule rates, period reversal overrides |
| 33 | `sms_mappings` (`features/smsMappings`, `CREATE IF NOT EXISTS`, no wipe) — owner match text + optional category / subcategory / payee |
| 34 | Drops retired SMS autofill tables (`sms_autofill_settings`, `sms_autofill_observations`, `DROP IF EXISTS`) — observations discarded; SMS mappings is the only SMS labeller |
| 35 | `payee_aliases` (`features/smsPayeeAliases`, `CREATE IF NOT EXISTS`, no wipe) — helper words on payees; SMS Add fills Payee from name + alias | |
| 36 | `reward_point_value_paise` on `accounts` + `transactions` (discardable `features/rewardConversion`; `ALTER … ADD COLUMN … DEFAULT 100` if missing — additive, no backfill; stamps `advanceSchemaVersion(db, 36)` after the step) | |
| 37 | `bank_check_days` — one bank amount per account per calendar day (`CREATE TABLE IF NOT EXISTS` + unique account/day; stamps `advanceSchemaVersion(db, 37)`). Does not rewrite transactions. Full backup includes the table. | |

Transactions store `cashback_percent_bp` + `cashback_rate_set` — **not** a FK to `cashback_rates`. Blank (`rate_set` 0) ≠ explicit 0%. Cashback ₹ is computed (`amount × % × point value`, one round), never stored as authority. Rates report + Excel Cashback ₹ include explicit **0%** (amount `0.00`); blank stays omitted. Reward conversion adds `reward_point_value_paise` (DEFAULT 100) to `accounts` (the live value) + `transactions` (the create-time snapshot; templates store none) — 2-arg `cashbackAmountMinor` keeps the identity path at 100.

### 7.4 Seeds (first run / ensure)

| Entity | Seeded |
|--------|--------|
| Account types | Bank, Cash, Wallet, Credit card (system) |
| Categories | Others×2 (system) + Food (+ Groceries 🛒, Dining out 🍽️), Transport 🚗, Rent 🏠, Shopping 🛒, Bills 🧾, Health 🏥, Entertainment 🎬, Salary 💰, Freelance 👔, Interest 📈 |
| Payment modes | UPI 📱, Card 💳, Net banking 🏦, Cash 💵, Wallet 👛 |
| Cashback rates | 1%, 2%, 3%, 4%, 5% (global; user-editable) |
| Tags / payees | Empty |
| Accounts | Empty |
| Master scope settings | 6 × global (incl. cashback_rate) |

`ensureStarterMasters` is **idempotent**: only inserts starters if user list empty (does not re-add after user deletes all).

### 7.5 Data mode persistence quirk

Mode is still in **AsyncStorage** (`em:data_mode`) for gatekeeping onboarding.  
Profile row also has `data_mode` in SQLite after DB init — product path is offline SQLite CRUD regardless of Online selection until ticket 11.

### 7.6 Write safety

- All writers should go through `runDbWrite` so BEGIN/COMMIT do not interleave.  
- `withDbTransaction` avoids double-ROLLBACK errors on expo-sqlite.

---

## 8. Screen × option quick reference

### Settings tiles summary

| Group | Tile | Options available in UI |
|-------|------|-------------------------|
| Data | Storage mode | Offline (auto; Online picker hidden today) |
| Data | Backup & Restore | Excel Export and Import · Full Backup and Restore · Attachments |
| Display | Currency / Date / Amount / FY | Editable preference screens |
| Masters | Scope + 7 lists | Full CRUD + order (see §5.7–5.15); subs nested |
| Intelligence | Recurring · SMS Helper (Android) | Template CRUD; SMS keywords/rescan. SMS mappings code is off (`SMS_MAPPINGS_ENABLED`) |
| Security | App PIN | Off / On → `/settings/app-pin` |

### Home period options

Day · Week · Month · Current financial year · Custom ≤360 · All time (shipped ticket 08). Custom-range **Cancel · Apply** sit in the overlay `footer` (same as Analysis custom range / Search Filters).

### Cards hub status pills

Header: `Due in N days` · `Overdue N days` · `Paid` (from domain `HubLastStatus`).  
Under last statement date: `yesterday` / `N days ago`. Under last due date: `today` / `tomorrow` / `in next N days` / `Overdue N` until settled, then `Paid`.

### Account type card flag

On / Off per type → drives account form card fields + Home liquid vs cards split.

### Category kind

Expense · Income (filter + create)

---

## 9. Explicitly not implemented (user-visible)

Do not document these as working:

1. Auth (email/password), logout, forgot password  
2. Online write-through sync / offline view-only banner (Online mode flag only)  
3. Freemium create limits / paywall (unlimited stubs; ticket **12**)  
4. Multi-device simultaneous edit / session  
5. Web UI  
6. Charts / budgets (Analysis has reports; **Cards tab** ships CC statement status viz — no charts/budgets)  
7. AI chat / AI quick-add  
8. Creating a recurring template **from an existing transaction**  
9. SMS on iOS (feature hidden)  
10. Attachment **cloud** sync (files stay on device)  
11. Battery unrestricted as a hard OS check (soft “reviewed” flag only)

~~Struck items that shipped:~~ … / **App PIN (12A)** / … — see status matrix §1.

---

## 10. Implementation tickets map (rough)

| Ticket | As-built |
|--------|----------|
| 01 Shell + mode + theme | Done |
| 02 Schema + money helpers | Done |
| 03 / 03b Accounts + types + Settings IA | Done |
| 04 Masters Global + Others | **Done** (manage UI + storage + seeds + emoji v6) |
| 04a–04d Maintainability prefactor | **Done** (icon write boundary, simpleMasters DRY, shared manage UI, subs primitives, unique errors, format load honesty) |
| 05 Transactions | **Done** (CRUD, running balance, calculator, ledger, T-ids) |
| 05a Transaction form layout + master gears | **Done** — layout Option A, stronger type wash, tags Choose button, FieldLabel gears, AccountForm footer; see §6a |
| 06 Account-wise scope | **Done** — Global / Account-wise + conversion |
| 07 Refund link / reconcile | **Done** — detail `/transactions/[id]`; link search; reverse list; Add refund; `is_reconciled` |
| 08 Home period stats (full) | **Done** — period + stats + Transactions tab + currency/FY + search host |
| 08a Transaction search filters | **Done** — fuzzy notes+T-id; full filter sheet; ledger pre-select; form link host |
| 09 Excel | **Done** — + ticket **17** masters hub/wizard; see §5.4a |
| 10 Recurring | **Done** — `domain/recurring` + Settings Intelligence + catch-up modal |
| 14 SMS Helper | **Done** — Android only; OS permissions chrome; see §5.20; `PRD/PRD.md` §29 |
| 15 Full backup | **Done** — `.embackup` create/restore |
| 16 Attachments | **Done** — form/detail/zip/All index; `PRD/PRD.md` §30 |
| 17 Excel masters | **Done** — import masters wizard + export Include masters |
| 11 Online auth/sync | Not started |
| 12 Freemium | Not started (import allowance stub unlimited) |
| 12A App PIN | **Done** — Security tile; lock every foreground; forgot wipe |
| 13 Deletes polish | Partial (account deletes shipped; PIN → **12A**; cloud wipe waits on **11**) |

---

## 11. How maintainers should update this file

**Mandatory** per **`PRD/PRD.md` §0.1** — same body of work as the code change.

When you ship a screen or change behavior:

1. Update the **Status matrix** (§1).  
2. Update that **screen section** (options tables + edge cases).  
3. Update **§9 Not implemented** if something moved from stub → shipped.  
4. Bump **Last inventory** date at top.  
5. Update **§3 Architecture** if seams or module depth changed.  
6. Do **not** rewrite PRD for as-built notes — PRD stays requirements.  
7. Do **not** create a second as-built file.

**Done definition:** code + (tests if required) + this file current.  
**Suggested commit note:** “Updated IMPLEMENTATION.md for [screen/area].”

---

## 12. File index (code)

| Concern | Path |
|---------|------|
| Routes | `app/**` |
| UI components | `ui/components/**` |
| UI hooks | `ui/hooks/**` |
| Emoji normalize | `ui/emoji/**` |
| Tokens | `ui/theme/tokens.ts` |
| Domain | `domain/{money,dates,listOrder,masters,sms,recurring,attachments,transactions,tags,freemium,pin}` |
| Application | `application/sms/**` |
| Android capture | `capture/**` |
| SMS UI | `ui/sms/**` |
| PIN UI | `ui/pin/**` (`PinLockProvider`, `PinKeypad`) |
| Attachments UI | `ui/attachments/**` |
| Excel / backup I/O | `importExport/{excel,fullBackup,attachments}` |
| SQLite | `storage/local/**` (incl. `pin.ts`, `wipeLocalData.ts`) |
| Mode | `storage/mode/**` |
| Requirements | `PRD/PRD.md` (v4.24 — single file; SMS §29 · Attachments §30 · Design §31–§32) |
| Module depth | `PRD/PRD.md` §6.4 |
| UI design rules | `PRD/PRD.md` §28 |
| Design overrides | `PRD/PRD.md` §31–§32 |
| Working UI notes | `prototype/ui-screens/UI_DECISIONS.md` |
| Tickets | `.scratch/phase-a/` |

---

*End of as-built inventory. Requirements remain in `PRD/PRD.md`.*
