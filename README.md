# Expense Manager

Personal finance app (Phase A — **core largely shipped**). Built offline-first on device SQLite.

| Doc | Role |
|-----|------|
| **`docs/IMPLEMENTATION.md`** | **As-built truth** — what the app does *today* (must stay current) |
| **`PRD/PRD.md`** | Product intent / future rules |
| **`docs/UI.md`** | UI chrome / theme (match shipped code + `ui/theme/tokens.ts`) |
| **`AGENTS.md`** | Rules for AI agents editing this repo |
| **`docs/AI-MAINTAINABILITY-AUDIT.md`** | Maintainability audit + backlog |
| **`COMMANDS.md`** | Run / build / device cheat sheet |

## Stack

Expo ~57 · React Native · TypeScript · Expo Router · NativeWind · expo-sqlite · Zod · date-fns · ExcelJS · Manrope

**Data today:** Offline SQLite only (Online/cloud not wired). SMS Helper is **Android**-oriented.

## Architecture (short)

| Layer | Role |
|-------|------|
| `domain/*` | Pure rules (money, dates, SMS parse, masters, analysis, …) |
| `storage/local` | SQLite CRUD, schema, seeds, paint caches |
| `storage/mode` | Offline/Online gate (AsyncStorage; picker hidden) |
| `application/*` | Multi-step orchestration (e.g. SMS pipeline) |
| `capture/*` | OS SMS permissions / inbox / listener |
| `importExport/*` | Excel, full backup, attachment zip |
| `ui/*` | Shared chrome, forms, hooks |
| `app/**` | Thin routes (compose + navigate) |
| `features/*` | Optional / discardable experiments (e.g. SMS autofill) |

Prefer **deep modules** (small interface, lots of behaviour). Details: `docs/IMPLEMENTATION.md` §3 · PRD §6.4 · `AGENTS.md`.

## What’s shipped (high level)

| Area | Status |
|------|--------|
| Tabs | **Home · Transactions · Analysis · Budget · Cards · Settings** |
| Accounts, masters, scope, list order | Shipped |
| Transactions, transfers, ledger, search | Shipped |
| Analysis reports hub | Shipped |
| Cards (credit-card statement status) | Shipped (derive-only viz) |
| SMS Helper + inbox (Android) | Shipped |
| SMS autofill learnings | Shipped (optional; `features/smsAutofill`) |
| Recurring + catch-up | Shipped |
| Excel import/export + masters import | Shipped |
| Full backup (`.embackup`) + attachments | Shipped |
| App PIN | Shipped |
| Online auth/sync · freemium paywall · web | **Not built** |

Full matrix: `docs/IMPLEMENTATION.md` §1.

## Schema

`SCHEMA_VERSION` lives in `storage/local/schema.ts` (currently **29**).  
**v29** = bill trackers (`bill_trackers*`, discardable `features/billTracker`, `CREATE IF NOT EXISTS`, no wipe). CREATE is source of truth for many DDL/CHECK changes — dev may need a local DB wipe after hard schema edits. See schema file comments + IMPLEMENTATION.

## Run

### Dev server

```bash
npm start
```

For a **custom dev client / native SMS** path, use device build commands in [`COMMANDS.md`](./COMMANDS.md) (Expo Go alone may not cover all native modules). Debug installs as **WM$G - Dev** (`com.expensemanager.app.dev`) so it can sit next to the release **WM$G** APK.

If PowerShell blocks `npm` scripts, use `npm.cmd start` or enable scripts for your user.

## Scripts

| Command | Purpose |
|---------|---------|
| `npm start` | Expo dev server |
| `npm test` | Unit tests |
| `npm run typecheck` | TypeScript check |
| `npm run android` | Native Android debug install (**WM$G - Dev**; `--app-id` `.dev`) |

**Full cheat sheet (CMD vs PowerShell, APK, device rebuild):** [`COMMANDS.md`](./COMMANDS.md).

## For AI agents

1. Read **`AGENTS.md`** first.  
2. Prefer **`docs/IMPLEMENTATION.md`** over chat memory for “what exists.”  
3. After user-visible changes, update IMPLEMENTATION the same session.  
4. Run `npm test` and `npm run typecheck` before claiming done.

## Still open (product)

- Online auth + cloud sync (ticket-class **11**)  
- Real freemium / paywall (**12**)  
- Web UI  

Do **not** treat old “ticket 04 next” notes as current — Phase A core is largely in the app already.
