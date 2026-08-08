# 06 — Excel masters + full backup round-trip for Investment flag

**What to build:** Excel Categories masters import/export includes **Investment** (Yes/No; blank = No). Income + Yes fails validation. Full backup export includes the flag; restoring a **new** backup keeps it; restoring an **old** backup without the column sets Investment **off** for all categories and **must not fail**.

**Blocked by:** 01 — Mark expense categories as Investment.

**Status:** ready-for-agent

**Parent design:** design spec X1 + backup stories  
**Code standard:** `/clean-maintainable-code` + `AGENTS.md` (mandatory).

### Agent delivery notes (best output)

- Follow existing Excel masters header/validate/commit patterns (Zod/string parse, not one-off fragile parsers).  
- Full backup: add column to categories table column list; use existing **restore default for missing columns** pattern so old backups succeed.  
- Export writes Yes/No (or project-consistent boolean export style).  
- Automated tests preferred: validate masters + backup omit-column default (mirror existing “older backup defaults” tests).  
- Template help text / sample headers if the project documents Categories columns — keep in sync.  
- No UI screen work unless export template strings are user-visible docs only.

### Acceptance criteria

- [ ] Categories Excel export includes Investment column reflecting the flag
- [ ] Categories Excel import sets flag for expense rows; blank → off
- [ ] Income + Investment=Yes fails validation with a clear message
- [ ] Full backup export includes the flag
- [ ] Full backup restore with flag present round-trips
- [ ] Full backup restore without the column: all categories off, restore succeeds
- [ ] Tests cover the above happy/edge paths
- [ ] `npm test` / `npm run typecheck` green
- [ ] **Milestone audit — logic:** Re-test old-backup path and income+Yes rejection; confirm no silent accept of invalid sheets
- [ ] **Milestone audit — UI:** N/A (or template/docs strings only if changed — keep clear for non-coders)

### Done means

Owner can spreadsheet-manage the flag and restore old phone backups without crashes.
