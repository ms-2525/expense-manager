# Comprehensive Audit Report — Where'd my money go (WM$G)

| Meta | Value |
|------|-------|
| Audit started | 2026-08-26 |
| Status | **In progress** — Step 1 + module 0 + **module 1 (Data layer & sync) complete**. 1 of 12 modules done. Next: module 2 (Money, dates & domain rules). |
| Progress tracker | [`AUDIT_PROGRESS.md`](../AUDIT_PROGRESS.md) (repo root) — module statuses live there, not here |
| Skill in force | `clean-maintainable-code` — **audit-only pass**: no code, ledger, or doc changes applied until the owner approves each item |
| Baseline health | At audit start: typecheck **PASS** · tests 2,081 passed with 1 suite failing to load (L-02). **After the owner-approved exception fix on 2026-08-26: 328/328 suites · 2,085/2,085 tests green**, typecheck PASS. |

> **How to read this report.** Every finding has four parts: **What we found** (plain English, no code jargon),
> **Why it matters** (what could actually go wrong for you), **Where it is** (feature/screen first, files second),
> **Recommended fix** (one line). Findings are appended module-by-module as the audit progresses — this document
> is usable even before the audit is fully complete.

**Priority legend**

| Priority | Meaning |
|----------|---------|
| **P0 — Critical** | Actively causing wrong data, crashes, or risk of corrupting/losing expense data. Fix first. |
| **P1 — High** | Not broken today but a real risk: duplicated business logic, multiple sources of truth, error handling that can silently hide a failure. |
| **P2 — Medium** | Inconsistency that hurts maintainability or polish: mismatched chrome, partial duplication, files that will become hard to safely edit. |
| **P3 — Low** | Nice-to-have cleanup: cosmetic issues, naming, non-urgent refactors. |

---

## 1. Executive summary (updated as modules complete)

- The app's architecture is genuinely healthy: the layer rules (pure rules / database / screens) are actually followed in the code — one hole found and documented (M1-04), otherwise no violations in a full sweep.
- The AI ledger (the map future AI sessions read before editing) was checked against the real code and is **substantially accurate**: every component, utility and hook it names really exists. Two small documentation gaps found (below).
- **One real test-infrastructure problem found and fixed** (owner-approved): `npm test` was exiting red because one test file couldn't load. Full suite now green (328/328 suites).
- **Module 1 (the database layer) is audited and clean of data-loss risk**: no P0/P1 findings. Balance math has one source of truth, writes are rollback-safe, paint caches can't overwrite newer data, recurring Accept can't double-post. Six hygiene findings (3×P2, 3×P3) are in §5 — the biggest is that deleting a whole account leaks its attachment files on disk.
- Modules 2–12 remain.

---

## 2. Module plan (CONFIRMED by owner 2026-08-26)

See `AUDIT_PROGRESS.md` for the status table. Twelve modules, confirmed order (highest data risk first):

1. **Data layer & sync** — the database itself: how transactions/accounts/masters are stored, schema upgrades, the paint caches that keep Home fast
2. **Money, dates & domain rules** — every calculation/format rule (amounts, balances, dates, periods)
3. **Transactions core** — add/edit/view/search transactions, links, attachments
4. **Ledger & accounts** — Home screen, account statements, month/recent lists, archive, notes
5. **Analysis & reports** — Analysis hub, reports, calendar (incl. sideways view)
6. **Budget** — the Budget tab and its editor
7. **Cards & bill trackers** — Cards hub, statements, payment reminders, bill trackers
8. **Recurring & catch-up** — recurring rules and the catch-up flow
9. **SMS Helper** — SMS reading/parsing, inbox, tray notifications
10. **Import / export / backup** — Excel import/export, full backup, attachments backup
11. **Settings & masters** — Settings hub, all manage lists, display preferences, PIN
12. **Navigation, chrome & overlays** — screen shells, tab bar, popups, theme consistency, crash-safety nets

Each module pass will also re-check the ledger claims for that module (Step 1 continues per-module) and add
ambiguities to §6 and ledger-update proposals to §7 as they surface.

---

## 3. Step 1 — Ledger accuracy check (complete, 2026-08-26)

**Method:** read all of `AI_LEDGER.md` (§1–§7); independently re-verified against code: schema version, named constants, provider stack claims, every named hook/component path in §4–§5 (spot-verified samples across all sections), layer import rules, tab routes, plugins, scripts, dependencies vs `package.json`. Also cross-read today's existing `docs/AI-LEDGER-SYNC-AUDIT.md` (2026-08-26) and re-checked its claims rather than trusting them.

**Verdict:** the ledger is accurate. Every named file/symbol checked exists where claimed. Dependencies listed are all installed and used. Layer rules hold. The disagreements found are small, and per the Conflict Rule they are listed here for **your confirmation** before the ledger/docs are edited:

| ID | What we found | Why it matters | Where it is | Recommended fix | Priority |
|----|---------------|----------------|-------------|-----------------|----------|
| L-01 | The root `README.md` still says the database schema is version **28**; the real code (and the ledger + IMPLEMENTATION doc) says **29** — bill trackers added the 29th version. | Future AI sessions that trust the README get a stale picture of your database shape. Confusing-but-not-dangerous on its own; it's the kind of drift that compounds. | Root `README.md` (schema section) | One-line update of README to schema 29 with the v29 note. | P3 |
| L-02 | `npm test` ends red: the test file for card-payment-reminder scheduling can't even load because a small preferences file it pulls in uses phone-storage (AsyncStorage) without the test mock. Result: 327 suites pass, 1 fails, 2,081 tests pass. | Your safety net is reporting failure every run, so a future real breakage could be dismissed as "that same old failure". The affected suite's own tests simply don't run at all today. | Card reminders test (`application/cards/__tests__/syncScope.test.ts`) via emoji-preferences storage (`storage/prefs/masterEmojiPicker.ts`) | **✅ RESOLVED 2026-08-26** (owner-approved exception): added the standard AsyncStorage mock — same as the sibling prefs tests. Full suite now green: 328/328 suites, 2,085/2,085 tests. | P1 |
| L-03 | The ledger's folder map lists two leftover empty folders (`ui/text/`, `ui/prototype/notesSuggestions/`) that no longer exist — they were deleted in an earlier cleanup but the map still describes them. | Trivial, but the ledger should describe the app as it is today; a future agent might look for dead folders. | `AI_LEDGER.md` §4 closing paragraph | Delete that sentence when the ledger update batch is applied. | P3 |
| L-04 | A folder named **"Clean maintainable code skill"** at the repo root contains a tiny **17-August copy of AI_LEDGER.md** (7.7 KB vs today's 137.8 KB). It's committed to the repository, so an AI agent could read that ancient snapshot and think it's the real map. | If any session opens the wrong `AI_LEDGER.md`, it would navigate from a months-stale picture of the app — exactly the failure the ledger exists to prevent. | `Clean maintainable code skill/AI_LEDGER.md` (also `Data import/` and `github-check/` are owner scratch folders sitting in the app repo) | **✅ ACTIONED 2026-08-26** (owner decision): stale skill snapshot + `github-check/` quarantined to `docs/outdated dump/` with a **DO NOT REFER** README. (`Data import/` left in place — owner's live working data.) | P2 |
| L-05 | Today's own sync-audit document (`docs/AI-LEDGER-SYNC-AUDIT.md`) says in its summary "schema 28" even though the ledger and code are at 29 — the doc was written just before bill trackers landed. | Same drift class as L-01; that audit is the reference inventory for ledger checks, so its header numbers should match reality. | `docs/AI-LEDGER-SYNC-AUDIT.md` §1 | Note the doc as "snapshot at v28" or update the two numbers when convenient. | P3 |

**Also verified and confirmed correct** (no findings): tab list (Home/Transactions/Analysis/Budget/Cards/Settings), schema v29 with bill-tracker tables, `orientation: default`, all 5 config plugins, all 3 scripts the ledger names, constants (button height 48, recent page 50, analysis page 40, rescan 90 days/100 messages), onboarding flag false, all 18 named hooks/components sampled exist at their stated paths, `Alert.alert` appears only inside the shared dialog system, no layer-rule violations anywhere (`domain` imports nothing forbidden; `storage` imports no UI; screens never write to the database directly).

---

## 4. Module 0 — Cross-cutting sweep (complete, 2026-08-26)

Sweep performed: layer imports across all folders, raw database writes from screens, system alert dialogs, dead files/folders, git hygiene, baseline typecheck + tests, dependency manifest vs ledger.

| ID | What we found | Why it matters | Where it is | Recommended fix | Priority |
|----|---------------|----------------|-------------|-----------------|----------|
| M0-01 | Same as L-04 (tracked here as the repo-hygiene view of it): ~11 folders at the repo root are **not part of the app** — scratch notes (`.scratch`, `.commandcode`, `.claude`, `.superpowers`), owner data files (`Data import` with your real bank Excel), an old skill snapshot (`Clean maintainable code skill`), `github-check`, `images`. Some are committed to the repository. | Clutter slows down and confuses AI sessions reading the project; committed personal files (bank export) sit in your repo history. No app damage. | Repository root | Owner decides what to keep; move keepers out of the repo or add them to the ignore list; delete the stale ledger snapshot. | P3 |
| M0-02 | The audit docs confirm multiple overlapping audit/planning documents exist (maintainability audit, near-duplicate audit, consistency-parity audit, fix plans). They are useful but their scopes overlap and some predate the budget/bill-tracker features. | Future sessions may follow an older document's advice that doesn't account for newer features. | `docs/` folder | During later modules, cross-check each older doc's claims when relevant and note stale ones (no bulk rewrite now). | P3 |

**Positive findings from the sweep** (worth keeping, so you know what's working):

- Layer rules are genuinely followed across all ~1,095 files — pure business rules never touch the database or screens, screens never write to the database directly. This is the single most important property for safe future AI edits, and it holds.
- Typecheck passes with zero errors.
- 2,081 tests pass.

---

## 5. Module findings

_Findings are appended here as each module audit completes. Each subsection is named `Module N — <name>`._

### Module 1 — Data layer & sync (complete, 2026-08-26)

**Scope audited:** everything under `storage/` (~19.8k lines, 99 files) — schema + all 29 migrations, the write queue and transaction safety, transaction create/update/delete, account CRUD, all master CRUD, master scope conversion (Global ↔ Account-wise), ledger + running-balance math, Home money aggregation, all four fast-paint caches + the invalidation hub, recurring catch-up Accept/Cancel, profile preferences, PIN, freemium stubs, full wipe (Forgot-PIN), data-mode boot, SMS helper state. Also swept for the module's usual risks: duplicated balance math, silent error swallowing, writes that skip the safety queue, caches that can go stale.

**Headline: the data core is sound.** No P0 (data-loss/corruption) and no P1 findings. Specifically verified good:

- All balance math flows through one place (`domain/money`); screens do not re-sum money — the audit found only display-only sums (chart bar percentages, matrix column totals).
- Every write goes through a serialized queue with proper BEGIN/COMMIT/ROLLBACK; the T-number sequence is allocated inside the transaction so two saves can never collide.
- Deleting a transaction deletes its attachment files *after* the database delete succeeds — the safe order.
- The four fast-paint caches (Home, account ledger, Cards, global recent) all carry a generation counter so an in-flight refresh can never overwrite a newer write.
- Recurring catch-up Accept is idempotent — tapping it twice cannot post the bill twice.
- No silent error swallowing on money paths: every `catch` that returns quietly is either a deliberate fail-safe (detail screen still paints if a balance lookup fails), a Zod validation detail, or a preference-only read.

| ID | What we found | Why it matters | Where it is | Recommended fix | Priority |
|----|---------------|----------------|-------------|-----------------|----------|
| M1-01 | Deleting a **whole account** removes its transactions from the database but leaves their **attachment files** (photos/receipts) sitting on disk forever. Single-transaction delete handles this correctly; account delete collects only the account-note files, not the transaction files. | Over time, deleting accounts leaks storage on the phone — files that no transaction references, that never show in the Attachments list and can never be cleaned up from the app. No data is lost; it's a slow disk leak. | Settings → account delete (`storage/local/accounts.ts` `deleteAccount`) | Before deleting, collect the same attachment-key list the single-transaction path uses, and purge the files after the delete succeeds — copy the existing pattern. | P2 |
| M1-02 | Switching a master list between **Global ↔ Account-wise** rewrites the category/payment-mode/etc. links on all your transactions and also **wipes all budgets**, but it never tells the fast-paint caches or the reminder scheduler that anything changed. | Until the next screen refresh, Home/ledger screens can briefly show stale category names or the pre-switch investment split, and the Budget tab can show deleted budgets until you revisit it. Self-heals on navigation, but it breaks the app's own rule that every write must invalidate caches. | Settings → Master scope (`storage/local/masterScopeConversion.ts` `convertMasterScope`) | Call the existing `clearAllPaints()` at the end of a successful conversion — one line, uses the existing seam. | P2 |
| M1-03 | The **Forgot-PIN full wipe** resets the profile but forgets three newer preference columns added later (group-accounts-by-type, card-payment-reminder on/off + time) — it predates them. Also its delete list names one table twice (harmless). | After a full wipe, your "group accounts by type" setting and the Android card-reminder schedule survive when everything else was reset — surprising, and contrary to the wipe's "back to fresh" intent. The duplicate list entry is cosmetic. | Forgot-PIN wipe (`storage/local/wipeLocalData.ts`) | Add the three columns to the profile reset statement; remove the duplicated table entry. | P2 |
| M1-04 | The SMS "detach message from transaction" write is the **one raw database write found outside the storage layer** — it lives in `application/sms` and skips the serialized write queue every other write uses (also hand-rolls the timestamp instead of the shared helper). | Today it's safe in practice, but it's a hole in the app's most important safety rule ("all writes through one queue in one place"). Future AI edits that copy this pattern could introduce real write races. | SMS pipeline (`application/sms/transactions.ts` `detachSmsFromTransaction`) | Move the UPDATE into `storage/local` behind the standard write queue, keeping the same exported name. | P2 |
| M1-05 | The ledger's "storage public API" table omits several small shared helpers that many master files reuse: duplicate-name error detection, dense reorder SQL builder, optional-text normalizer, icon normalizer, scoped-list WHERE builder, batch name-map loaders, id/timestamp helpers, paint-load timing. | A future AI session that doesn't know these exist may reinvent one of them — exactly the duplication this audit hunts for. The ledger should list them. | `AI_LEDGER.md` §5.4 vs `storage/local/index.ts` barrel | Add one row to §5.4 naming these shared internals (proposed in report §7). | P3 |
| M1-06 | Two small hygiene items in accounts storage: the "how many transactions will be deleted" warning count ignores the user filter (counts every profile in the database — fine while the app is single-user, wrong the day it isn't), and `listLastTransactionDates` is exported but no longer used by anything (replaced by a combined balances+dates loader). | Latent bug for any future multi-profile or restore scenario; the dead export just invites confusion. Neither affects you today. | `storage/local/accounts.ts` (`getAccountDeleteImpact`, `listLastTransactionDates`) | Add the user filter; drop the dead export from the barrel (keep until the ledger-update batch if safer). | P3 |

**No ambiguities requiring owner decisions came out of Module 1.**

---

## 6. Ambiguities — owner decisions needed (Step 3)

_Questions collected during module audits. None yet — the first batch is expected once module audits begin. Numbered questions with a recommended answer (❓ Q1, ➡️ recommended) will be asked in chat; decisions are recorded here._

---

## 7. Proposed AI_LEDGER.md updates (Step 4 — NOT applied)

_Pending owner confirmation. Nothing here is edited into the ledger until you approve._

1. **(from L-03)** Delete the sentence about empty leftover dirs `ui/text/` and `ui/prototype/notesSuggestions/` in §4 — they no longer exist.
2. **(from L-02, if fix lands)** No ledger text change expected, but the fix plan doc should record the Jest mock convention.
3. **(from M1-05)** Add one row to §5.4 "Storage public API" naming the shared internal helpers not currently listed: `sqliteErrors` (`isUniqueConstraintError`, `userFacingErrorMessage`), `denseSortUpdate` (`buildDenseSortOrderUpdate`), `normalizeOptionalText`, `normalizeMasterIcon`, `masterListWhere`, `masterLookups` (batch name/icon maps), `ids` (`newId`/`nowIso`), `paintLoadTiming`.
4. **(from M1-02)** Add `convertMasterScope` to the §5.4 write-entry inventory comment in `paintInvalidation.ts` once its invalidation lands (so the "keep this list current" list stays true).
5. _More proposals will be appended per module._

---

## 8. Change log of this report

| Date | Change |
|------|--------|
| 2026-08-26 | Report created. Step 1 complete (findings L-01…L-05). Module 0 complete (M0-01…M0-02). Module plan proposed (§2). Baseline recorded. |
| 2026-08-26 | Owner confirmed the 12-module plan (§2). **L-02 fixed** (test suite now fully green 328/328 · 2085/2085). **L-04 actioned** — stale skill snapshot + `github-check/` quarantined to `docs/outdated dump/` with a DO-NOT-REFER README. Changes staged in git, not committed. |
| 2026-08-26 | **Module 1 — Data layer & sync complete.** Findings M1-01…M1-06 appended to §5 (3×P2, 3×P3; no P0/P1). Executive summary + §7 proposals updated. Tracker updated (1/12 modules done). |
