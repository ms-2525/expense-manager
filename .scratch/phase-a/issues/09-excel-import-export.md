# 09 — Excel template + import wizard + full export

**PRD:** A8 · §14, §15 (hook), Excel stack §6.2  
**Blocked by:** 04 — Masters (Global) + Others + Settings CRUD; 05 — Transactions + running balances + transfers  
**Status:** ready-for-agent  
**Canonical:** **PRD v4.13**

## Problem Statement

Users need CA-trustworthy backup and bulk load: official template, all-or-nothing import, full export with share on Android.

## Solution

Template (Instructions + Data + sample). Import ≤1000 rows; Zod/domain validate all; errors block entire file with count + examples + column names; preview → confirm → insert all with new T-ids and recalc. Export all txs including Reconciled; dates YYYY-MM-DD; Android share. Headers exact §14.5. Freemium remaining-creates check: wire if counter exists, else stub hook for ticket 12.

## User Stories

1. As a user, I want an official template, so that I know exact columns.
2. As a user, I want import validation before any write, so that a bad row cannot half-break my ledger.
3. As a user, I want clear error examples with column names, so that I can fix the file.
4. As a user, I want a preview before commit, so that I confirm counts.
5. As a user, I want export of all transactions, so that I have a backup.
6. As a user, I want Reconciled on export only (not import), so that import stays clean.
7. As a user on Android, I want to share the xlsx, so that I can save to Drive/WhatsApp.
8. As a free-tier user (when 12 ships), I want import blocked if rows exceed remaining creates, so that limits are honest.
9. As a user, I want masters to already exist by name, so that import does not invent categories.

## Implementation Decisions

- **Library-first (§5.8 / §19.1):** **ExcelJS** for read/write — do **not** hand-roll XLSX parsers. Expo document picker / file system / sharing for Android share. **Zod** at import boundary. If a better maintained Expo-friendly Excel package appears, compare and switch with identical product behavior.
- Headers **exact** §14.5; forbidden columns as PRD.
- Dates: Excel serial + `YYYY-MM-DD`; reject ambiguous regional text-only dates.
- All-or-nothing; status `manual`; assign new T-ids; sort_key from file row order for same-day.
- Cashback amount from file not authoritative; % may import.
- Linked Transaction Id if set must exist as T-######.
- Offline: write SQLite with save honesty. Online full path in 11 uses cloud-first per §7.2.1 when Online.
- Freemium: call `domain/freemium` if present; else no-op unlimited + TODO for 12.
- Module: `importExport/excel` only; balances via domain after insert.

## Testing Decisions

- All-or-nothing; bad category fails whole file; good file row order; freemium hook unit-testable.
- Highest seam: validate(workbook) → result; no partial DB on fail.

## What to build (demoable)

Excel hub: template, import wizard, export share. Entry from Settings/Home as a **tile or hub link** consistent with §12.10 (not a wall of options on root Settings).

## Acceptance criteria

- [ ] Template downloadable (Instructions + Data + sample row)
- [ ] Import wizard steps per §14.3; ≤1000 data rows
- [ ] Validate all rows; any error blocks all; show count + few examples with column names
- [ ] Preview → confirm → insert all; new T-ids; recalc; status manual
- [ ] Canonical headers §14.5; forbidden columns handled as specified
- [ ] Export all txs + Reconciled; YYYY-MM-DD; Android share
- [ ] Masters must already exist (name match); no create-on-import
- [ ] Subcategory (if present) must belong to the row’s category (§12.7); else row error / all-or-nothing fail
- [ ] Freemium over-limit import: stub or real block wired for ticket 12
- [ ] No success UI until storage commit path succeeds (Offline SQLite; Online after 11: cloud-first)
- [ ] Excel via **ExcelJS** (or better evaluated replacement) + Zod — no hand-rolled XLSX engine (§19.1)

## Out of Scope

Master bulk import; partial import; live freemium paywall UI (12).

## Further Notes

Remind Offline users to export periodically (home/settings copy). Import must resolve masters by name within scope rules; subcategories must match parent category when both columns present (§12.7). Canonical: **PRD v4.13**.
