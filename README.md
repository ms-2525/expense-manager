<p align="center">
  <img src="assets/images/icon.png" width="96" alt="WM$G app icon" />
</p>

<h1 align="center">Where'd my money go (WM$G)</h1>

<p align="center">
  <strong>Offline-first personal finance for one person.</strong><br />
  Accounts, transactions, budgets, credit-card statements, cashback, SMS capture, Excel, and backup — all on the phone.
</p>

<p align="center">
  Android app · Expo SDK 57 · on-device SQLite · schema v32<br />
  Dark navy UI · no cloud account · not a business / GST / multi-client product
</p>

---

## What this is

**WM$G** (`Where'd my money go`) is a working personal money app. The books live in SQLite on the device. There is no sign-in and no sync across phones yet.

The launcher name is **WM$G** (debug install: **WM$G - Dev**). The header title is **Where'd my money go (WM$G)**.

It is built for one person who wants:

- Signed balances that stay correct after every change (integer paise / cents, not floating-point)
- Bank / UPI SMS turned into draft transactions on Android
- Credit-card statement status, cashback %, and optional cap rules
- Budgets by category with leftover slices
- Excel in and out, plus a full `.embackup` of the books

---

## Screenshots

<p align="center">
  <img src="images/calendar1.jpg" width="240" alt="Cash-flow calendar" />
  <img src="images/calendar2.jpg" width="240" alt="Day transaction list" />
  <img src="images/Credit%20Card.jpg" width="240" alt="Cards hub" />
</p>
<p align="center">
  <img src="images/Screenshot_20260826_104725.jpg" width="240" alt="Budget" />
  <img src="images/Screenshot_20260826_152338.jpg" width="240" alt="Credit-card statement detail" />
  <img src="images/Screenshot_20260830_230908.jpg" width="240" alt="Cashback amount with cap buckets" />
</p>

| Cash-flow calendar | Day list from a tap | Cards hub |
| Budget envelopes | Statement cycles | Cashback amount + caps |

---

## Tabs

**Home · Transactions · Budget · Analysis · Cards · Settings**

| Tab | What you get |
|-----|----------------|
| **Home** | Period window (day / week / month / FY / custom / all time). Balance · Outstanding · Net, then EXP · INV / INC · TRF. Account cards with signed current balance. Search, Add, and (Android) SMS. |
| **Transactions** | Recent movements across every account. Tap a row → view, then Edit. Search opens the shared filter screen. |
| **Budget** | Category / sub-category envelopes (expense, income, investment). Time boxes (day → year) or category view. Leftover = unbudgeted slices. Pace matrix on **%**. |
| **Analysis** | Reports hub: categories, trends, investments, cash-flow calendar, cashback amount, cashback rates. Hide archived from the header ring. |
| **Cards** | Credit-card statement picture (not a second ledger): last / current cycle, due / paid / pending, FIFO. Bill trackers mix in with a purple **BILL** fold. |
| **Settings** | Data · Display · Masters · Intelligence · Security. Excel, full backup, attachments, recurring, SMS Helper, App PIN. |

---

## What’s shipped

### Money & accounts

- Accounts with opening balance (or card outstanding) + as-of date; archive keeps history
- Account types (Bank, Cash, Wallet, Credit card, plus your own) with optional credit-card flag
- Income, expense, transfer; **Investment** is an expense category flag, not a fourth type
- Running balances per line; T-ids (`T-000001`); amount calculator on every amount field
- Optional cashback % (blank ≠ 0%), live ₹, signed caption + **N% CB** pill on ledger cards
- Link another transaction (refunds), reconciled tick (marker only), remarks, tags, payee, mode
- Receipt photos / PDFs (up to 5); pinch zoom + **− 100% +**; share/open uses the real filename
- One notes pad per account (and per bill tracker)

### Find & reports

- Shared Search: fuzzy notes + T-id, full filter sheet (type, dates, accounts, category/sub, payee, mode, amount, link, reconciled, attachments, source)
- Analysis: cash-flow calendar (Type or Cash flow; landscape overlay), category / investment matrices, trends
- **Cashback amount:** net after cap rules, RAW / REV / NET buckets, % summary, date-wise list
- **Cashback rates:** category or payee matrix of % × count; **Apply cashback %** ticks matching spends
- Hide archived accounts is one session flag on every Analysis screen (Budget always includes archived)

### Cards & bills

- Derive-only credit-card status (`buildCreditCardStatus`): open + 12 closed cycles, due soon / overdue, carry-forward
- Statement cashback box is **net** when cap rules apply
- Optional Android daily tray: statement generated + still unpaid
- **Bill trackers** (rent, Jio, etc.): not accounts — never in Home / Analysis / Excel accounts. Same Cards chrome, purple **BILL** mark

### Budget

- Parent fill + named sub slices + leftover
- Green / amber / red bars; tap a sub for the transaction sheet; parent **⋮** for Add sub-category / Linked
- FY quarter and half-year follow Settings financial-year start (April Q2 = 1 Jul–30 Sep)

### Recurring

- Daily / weekly (one or several days) / monthly / annually
- Catch-up on open: Accept / Edit / Cancel per date (nothing posts silently). Accept all / Cancel all confirm first
- Posted rows get `status=recurring`; one post per template + date

### SMS Helper (Android)

- Reads bank / UPI SMS on the phone (last ~90 days, up to 100). Hidden on iPhone
- Inbox from Home or an account ledger: **Add** (pre-filled form) or **Dismiss**
- Live tray notification when a matching SMS arrives; tap opens the inbox, not Home
- Optional **SMS Autofill**: learns category / sub / payee from SMS-linked saves
- Settings → Intelligence → SMS Helper: keywords, per-account hints, Soft / Hard refresh, OS permissions

### Masters & display

- Categories + subs, payment modes, tags, payees, cashback rate shortcuts
- Each list **Global** or **Account-wise** (categories and subs switch together)
- Drag reorder or A→Z / Z→A; emoji icons; type-to-find Search…
- Currency symbol, date/time format, Indian / Western / no-comma amounts, FY start month

### Backup & Excel

- Excel: download template, import transactions (validate then commit), import masters, export (optional masters)
- Full backup `.embackup` (name starts `WM$G-backup-…`); restore replaces local data. PIN is **not** in the backup
- Attachments zip is separate (bytes are not inside `.embackup`)

### Privacy

- Optional 4-digit **App PIN** (lock on open / return from background). Forgot PIN wipes this phone after two warnings
- Android Auto Backup **off**; release APK does not request overlay permission
- SMS bodies stay on the device

As-built inventory (every screen and edge case): [`docs/IMPLEMENTATION.md`](docs/IMPLEMENTATION.md). Owner-facing tour: [`docs/Expense-Manager-User-Feature-Guide.docx`](docs/Expense-Manager-User-Feature-Guide.docx).

---

## Not built yet

| Area | Status |
|------|--------|
| Online account + cloud sync | Not built (Offline is auto-selected) |
| Freemium / paywall | Stub only — everything is open |
| Web UI | Not built |
| iPhone SMS Helper | Not possible the same way |
| Fingerprint / Face ID | Not built |
| Recurring “from this transaction” | Not in this version |

---

## Stack

| Piece | Choice |
|-------|--------|
| App | Expo **SDK 57** · React Native · TypeScript · Expo Router |
| UI | NativeWind + `ui/theme/tokens.ts` · Manrope · Reanimated |
| Data | **expo-sqlite** on device (integer minor units) |
| Validation / dates | Zod · date-fns via `domain/dates` |
| Excel / zip | ExcelJS · JSZip |
| SMS (Android) | Inbox + live receiver plugin · `expo-notifications` |

**Debug APK:** `com.expensemanager.app.dev` · launcher **WM$G - Dev**  
**Release APK:** `com.expensemanager.app` · launcher **WM$G**  
They do not share the same books. Metro reload never changes the id or tray icon — rebuild + reinstall.

---

## Run

Needs a **development build**, not Expo Go (SMS, PIN splash, orientation, and SQLite native bits).

```bash
npm install
npm start                 # Metro
npm run android           # install WM$G - Dev (passes --app-id .dev)
npm test
npm run typecheck
```

| Command | Purpose |
|---------|---------|
| `npm start` | Expo dev server |
| `npm run android` | Native debug install (**WM$G - Dev**) |
| `npm test` | Unit tests |
| `npm run typecheck` | TypeScript |
| `npm run verify:android-sms` | SMS / notification / battery bits in the Android tree |

CMD vs PowerShell, release APK / AAB, and device rebuild: [`COMMANDS.md`](COMMANDS.md).

If PowerShell blocks `npm` scripts, use `npm.cmd start`.

---

## Architecture

```
app/**              Thin routes — compose hooks + UI + navigate
ui/**               Shared chrome, forms, feature screens
domain/**           Pure rules (money, dates, SMS parse, analysis, …) — no SQLite, no React
storage/local/**    SQLite CRUD, Zod at write, schema, seeds, paint caches
storage/mode/**     Offline / Online gate (picker hidden; Offline auto-selected)
application/**      Multi-step orchestration (SMS pipeline)
capture/android/**  OS SMS permissions / inbox / live listener
importExport/**     Excel, full backup, attachment zip
features/**         Optional slices: budget, billTracker, cashbackCap, smsAutofill
```

`SCHEMA_VERSION` is **32** in `storage/local/schema.ts` (through cashback cap tables). New installs use CREATE; existing device DBs run `runMigrations` and stamp after each step.

---

## Docs

| Doc | Role |
|-----|------|
| [`docs/IMPLEMENTATION.md`](docs/IMPLEMENTATION.md) | **As-built truth** — what ships today |
| [`PRD/PRD.md`](PRD/PRD.md) | Product intent / future rules |
| [`docs/UI.md`](docs/UI.md) | Chrome / theme (with `ui/theme/tokens.ts`) |
| [`AGENTS.md`](AGENTS.md) | Rules for AI agents editing this repo |
| [`AI_LEDGER.md`](AI_LEDGER.md) | Stack map, shared hooks, AI hazards |
| [`COMMANDS.md`](COMMANDS.md) | Run / build / device cheat sheet |
| [`docs/Expense-Manager-User-Feature-Guide.docx`](docs/Expense-Manager-User-Feature-Guide.docx) | Plain-language tour |

Code wins for “what works today.” The PRD wins for “what we still want.” User-visible behaviour change → update IMPLEMENTATION in the same change set.

---

## For AI agents

1. Read **`AGENTS.md`**, then **`AI_LEDGER.md`**, then **`docs/IMPLEMENTATION.md`**.
2. Small, correct changes. Do not rewrite, restyle the whole app, or invent a second cache / form / dialog system.
3. Money = integer minor units via `domain/money`. Dates = ISO `YYYY-MM-DD` via `domain/dates`.
4. After user-visible work, update IMPLEMENTATION the same session.
5. `npm test` and `npm run typecheck` before claiming done.
