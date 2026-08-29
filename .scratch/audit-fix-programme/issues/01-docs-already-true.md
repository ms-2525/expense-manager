# 01 — Docs that already match the phone

**What to build:** Docs that describe the app **as it ships today**. README and the ledger-sync audit must say schema **29** and six tabs. The storage-helpers that already exist get one ledger row so a future agent does not reinvent them. Stale IMPLEMENTATION sentences (Budget Analysis pill, ledger tap→Edit, Excel vs trackers, Autofill door) match the phone. Transfers stay **off** the Analysis gallery (owner Q6). **No product code. No restyle.**

**Blocked by:** None — can start immediately.

**Status:** done (2026-08-28)

**Plan:** `docs/superpowers/plans/2026-08-28-audit-fix-programme.md` Task 1  
**Findings:** L-01, L-05, M1-05, L-03 (verify only), M5-05 / Q6, M4-06, M6-04, M7-07, M9-08

---

## Agent contract

**Gold:** Live `SCHEMA_VERSION` in schema storage (must be 29). Ledger persistence row already says 29. Tabs: Home · Transactions · Analysis · Budget · Cards · Settings.

**Do not:** dump report §7 into the ledger. Do not write “keep last paint on refresh fail”, Q2 toggle, or derived `primary` (those are later tickets). Do not invent the storage helpers — only **list** them. Do not add a Transfers gallery tile.

---

## Files (this ticket only)

- `README.md` — schema 28 → **29**; v29 = bill trackers (`CREATE IF NOT EXISTS`, no wipe).
- `docs/AI-LEDGER-SYNC-AUDIT.md` — header/summary still saying schema 28 / five tabs: mark as **snapshot 2026-08-26**; live schema 29; six tabs. Do not rewrite the whole inventory.
- `AI_LEDGER.md` §5.4 — one row **Shared internals**: `sqliteErrors` (`isUniqueConstraintError`, `userFacingErrorMessage`), `denseSortUpdate` (`buildDenseSortOrderUpdate`), `normalizeOptionalText`, `normalizeMasterIcon`, `masterListWhere`, `masterLookups`, `ids` (`newId`/`nowIso`), `paintLoadTiming`.
- `AI_LEDGER.md` §4 leftover empty dirs (`ui/text/`, `ui/prototype/notesSuggestions/`) — **grep**; report §7 item 1 claims already gone. Skip if gone (L-03).
- `docs/IMPLEMENTATION.md`:
  - Architecture Budget row: tab Budget, **no** Analysis header pill (M6-04).
  - Ledger tap → **Detail**, then Edit (M4-06).
  - Excel may export tracker **masters** when Include masters is ON; it does **not** carry cycles/payments (M7-07). Do not delete the Bill Trackers sheet to “match” a stale sentence.
  - Autofill door: Helper header sparkles → `/settings/sms-autofill` (M9-08).
  - Analysis gallery: Transfers **off** the tiles; route kept (Q6).
- `AUDIT_PROGRESS.md` — Fix status for this ticket’s IDs only.

---

## Acceptance criteria

- [x] Grep of `schema 28` / `SCHEMA_VERSION = 28` in README + sync-audit header no longer claims live schema is 28
- [x] Sync-audit cannot be read as “five tabs” for today’s app (snapshot note is enough)
- [x] Ledger §5.4 names the shared internals that already exist; no new helper files
- [x] IMPLEMENTATION cannot be read as: Budget is an Analysis pill; ledger tap opens Edit; Excel never mentions trackers; Autofill lives as a section on the Helper screen
- [x] IMPLEMENTATION / report: Transfers stay off gallery; route not deleted
- [x] Tracker marks L-01, L-05, M1-05, M4-06, M6-04, M7-07, M9-08, M5-05 closed-as-decided / Fixed as appropriate
- [x] `npm run typecheck` green (docs-only)

## Validation audit — Logic

- [x] Did not add or change runtime modules
- [x] Did not dump §7 into the ledger
- [x] Did not describe last-paint / Q2 toggle / derived primary as if they already ship

## Validation audit — UI

- [x] Phone unchanged (docs only)
