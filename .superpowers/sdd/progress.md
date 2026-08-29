# SMS Helper fixes progress

Workspace: main (in-place, no branch)
Started: 2026-08-05


Task 01: complete (commits 50e063a..6d617d6, review clean)
  Minors deferred: catalog only documents dd-MM-yy comma variants; redundant no-time test; no explicit named-month comma test
  Controller resolved ??: Soft/Hard via application/sms/sync.ts rebuildPendingInbox ? parseSmsMessage ? extractTransactionDate; no ledger rewrite (parser-only)

Task 02: complete (commits 6d617d6..06f33f6, review clean)
  Minors deferred: openCandidateAccountIds alias; no open-SMS ù1-day explicit test; parse-time notification mutual-flag lag (spec OK)
  Controller resolved ??: mutual flagging via withPossibleDuplicateFlags on inbox list; parse-time one-sided OK per spec list-recompute wording

Task 03: complete (commits 06f33f6..ef8f879, review clean)
  Minors deferred: backup tableColumns omit toggles; live pref can stay true while parsing Off; rebuildPendingInbox Off untested; feature header shell vs permissions ring; cold-start parsingEnabled flash

Task 04: complete (commits ef8f879..4c40b7d + coalesce fix, review clean after re-review)
  Minors deferred: coalescing test mirrors scheduler; deferred refresh not awaited by callers
Follow-up hotfix: 2fc96a7 schema v22 repair for parsing_enabled (v21 stamped without ALTER)

Final review: Ready (a80b05e3); Important backup columns fixed in 9b2ce82
All tickets 01-04 complete on main (50e063a..9b2ce82)

---

# Audit remaining-opens (tickets 10ù12)

Workspace: main (in-place, no commit ù owner forbade)

Task 8 / ticket 10: complete (no commit, review Approved)
  Minors deferred: `masterKindChangeIsFirstLoad()` always-false helper unused by screens; honest lock is source grep no `setLoading(true)`
  M12-03 deferred to ticket 12 (branded ErrorBoundary)

Task 9 / ticket 11: complete (no commit, review Approved; spring mass restored)
  Minors deferred: matrix heat test is source grep; accentBlue alias asserted twice; issue 11 UI boxes vs no device pass

Task 10 / ticket 12: complete (no commit, review Approved; Global day Net persisted on existing paint cache)
  Minors deferred: dead `return` after FK fail-closed throw in commitRestore; no SQLite test that off-page rows enter day totals
  M8-04 skipped (already Fixed on ticket 05)
  M9-07 leave-as-is (columns kept, no Settings chips)
