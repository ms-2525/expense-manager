# AUDIT PROGRESS — Comprehensive multi-session audit

> **READ THIS FILE FIRST in every audit session.** It is the single source of truth for where the audit
> has been and what is left. Do not rely on chat history or memory of prior sessions.

| Meta | Value |
|------|-------|
| Audit started | 2026-08-26 |
| Skill in force | `clean-maintainable-code` (audit-only pass — no code changes until owner approves) |
| Codebase size at start | ~142,866 lines · 1,095 tracked TS/JS files |
| Findings report | [`docs/COMPREHENSIVE-AUDIT-REPORT.md`](docs/COMPREHENSIVE-AUDIT-REPORT.md) — append module findings here as each module completes |
| Ledger update proposals | Section 7 of the report (proposed, **not applied** until owner confirms) |
| Baseline at start | Typecheck: **PASS** · Tests at start: 2,081 passed, 1 suite failed to load (L-02) · Git: clean, fully committed |
| Current baseline | **All green**: typecheck PASS · **328/328 suites · 2,085/2,085 tests** (L-02 fixed 2026-08-26 with owner exception approval; stale docs quarantined to `docs/outdated dump/` per L-04). Changes staged in git, **not committed** — owner to decide. |

## Steps of the audit

| Step | Description | Status |
|------|-------------|--------|
| 1 | Ledger accuracy check (AI_LEDGER.md vs code) | ✅ Complete (2026-08-26) — findings L-01…L-05 in report §3 |
| 2 | Module plan proposed + owner confirmation | ✅ Plan **confirmed by owner** 2026-08-26 (12 modules, order approved) |
| 3 | Module-by-module deep audits | ⏳ In progress — 1 of 12 complete (see module table below) |
| 4 | Ambiguities → owner decisions | ⏳ Collecting during module audits (report §6) |
| 5 | Proposed AI_LEDGER.md updates | ⏳ Collecting (report §7) |
| 6 | Final prioritized findings + closure | ⏳ Only when every module below is **Complete** |

**Closure rule:** the audit is NOT complete until every module in the table below has status **Complete**
and its findings appear in the report. Do not summarize from memory — verify against this table.

## Module checklist

Audit order is recommended (highest data risk first). Owner may reorder.

| # | Module | What it covers (roughly) | LOC* | Status | Last touched | Findings live at |
|---|--------|--------------------------|------|--------|--------------|------------------|
| 0 | Cross-cutting sweep | Layer rules, stray `Alert.alert`, dead dirs, deps, baseline health | — | ✅ Complete | 2026-08-26 | Report §3 (L-findings) + §4 (M0) |
| 1 | Data layer & sync | `storage/local` (schema, transactions, masters, accounts, paint caches), `storage/mode`, `storage/prefs`, `storage/sms` | 19.8k | ✅ Complete | 2026-08-26 | Report §5 (M1-01…M1-06) |
| 2 | Money, dates & domain rules | `domain/**` (money, dates, listOrder, masters rules, freemium, pin, tags, accounts, accountNotes, text, branding) | 21.5k | ⬜ Not started | — | Report §5 |
| 3 | Transactions core | Form, detail, new/edit routes, search, link/share, attachments (ui + routes + presentation helpers) | ~18k | ⬜ Not started | — | Report §5 |
| 4 | Ledger & accounts | Home, account ledger, month/recent views, account forms, archive, notes | ~10k | ⬜ Not started | — | Report §5 |
| 5 | Analysis & reports | Analysis hub, reports, matrix, calendar (incl. landscape), drill sheets | ~9k | ⬜ Not started | — | Report §5 |
| 6 | Budget (feature) | `features/budget` + budget tab + editor + chips/grains | 6.5k | ⬜ Not started | — | Report §5 |
| 7 | Cards & bill trackers | Cards hub/detail/statement, reminders, `features/billTracker` | ~8k | ⬜ Not started | — | Report §5 |
| 8 | Recurring & catch-up | Templates form (god file), detail/edit, catch-up screen + domain rules | ~6k | ⬜ Not started | — | Report §5 |
| 9 | SMS Helper | `domain/sms`, `application/sms`, `capture`, `ui/sms`, `features/smsAutofill`, tray + tap queue | ~8k | ⬜ Not started | — | Report §5 |
| 10 | Import / export / backup | `importExport/excel`, `fullBackup`, `attachments` zip + their Settings screens | 9.6k | ⬜ Not started | — | Report §5 |
| 11 | Settings & masters | Settings hub, manage lists (incl. forks), masters CRUD, display prefs, PIN | ~11k | ⬜ Not started | — | Report §5 |
| 12 | Navigation, chrome & overlays | Routes thinness, tab bar, headers, overlays/motion, theme tokens, ErrorBoundary coverage | ~9k | ⬜ Not started | — | Report §5 |

\* LOC = non-test source lines, rounded; tests add on top.

## Session log

| Date | Session did | Next session should |
|------|-------------|---------------------|
| 2026-08-26 | Step 1 (ledger accuracy) complete; cross-cutting sweep (module 0) complete; module plan proposed; report + this tracker created. | Owner confirmed plan + decided L-04 (quarantine) and L-02 (fix now). |
| 2026-08-26 (same day, session 2) | **L-02 fixed** (AsyncStorage mock in `syncScope.test.ts`; full suite green 328/328 · 2085/2085). **L-04 actioned**: stale skill snapshot + github-check moved to `docs/outdated dump/` with a DO-NOT-REFER README. Changes staged, not committed. | Start **module 1 — Data layer & sync** (`storage/**`). Re-read this file first; append findings to report §5; update this table as the module completes. |
| 2026-08-26 (session 3) | **Module 1 — Data layer & sync COMPLETE.** Audited schema/migrations, write queue + transactions, transaction CRUD, ledger/balance math, home money aggregates, all 4 paint caches + invalidation hub, accounts CRUD, master scope conversion, recurring catch-up, profile, wipe, freemium stubs, data-mode boot. Findings **M1-01…M1-06** appended to report §5 (3×P2, 3×P3; **no P0/P1 data-integrity issues**). Data core verified sound: balance math stays in domain, write path is rollback-safe, paint caches epoch-guarded, catch-up Accept idempotent. | Start **module 2 — Money, dates & domain rules** (`domain/**`). Re-read this file first; append findings to report §5. |
