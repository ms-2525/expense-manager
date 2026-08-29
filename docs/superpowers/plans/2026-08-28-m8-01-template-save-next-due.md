# M8-01 Template Save next-due (❓ Q3 Option A)

> **For agentic workers:** Execute in this session with TDD. Do not split `RecurringTemplateForm`. Do not invent a second catch-up cursor.

**Goal:** After Recurring template Save, catch-up follows the **new calendar**: keep unpaid dates that are still valid; drop dates that are not.

**Architecture:** Pure helper in `domain/recurring` reuses `listCatchUpCandidatesForTemplate` (posted/skip excluded). `updateRecurringTemplate` passes posted txn dates + current `next_due` as the walk start. Catch-up Accept/Cancel stay on `nextDueAfterResolve` only.

**Tech Stack:** Existing `domain/recurring` + `storage/local/recurringTemplates` + Jest.

## Global Constraints

- Integer paise, ISO dates, no `new Date(userString)` product parse.
- Do not rewrite posted occurrence transactions (template edit = future only).
- Do not walk from `start_date` when that would resurrect pruned skip dates (start from current `next_due`).
- Do not import `recurringCatchUp` from `recurringTemplates` (cycle).
- Do not add a Recurring-only Save lock.
- `npm test` (targeted) + `npm run typecheck` before claiming done.

---

### Before Checklist

* **Intent:** M8-01 / Q3 Option A — template Save pointer uses the new schedule, not `nextOccurrenceAfter(lastPostedDate)` alone.
* **Gold-standard sibling:** `listCatchUpCandidatesForTemplate` + `collectPostedDates` (same posted/skip rules as catch-up listing).
* **Chrome sibling:** N/A (no UI).
* **Reuse:** `firstOccurrenceOnOrAfter` via listing; `collectPostedDates`.
* **Files:** `domain/recurring/candidates.ts` + tests + barrel; `storage/local/recurringTemplates.ts`; `recurringCatchUp.ts` (shared posted-dates read); IMPLEMENTATION; AI_LEDGER; audit tracker.
* **Risk:** Medium (cursor). Tests lock later-first + 1st→5th.
* **Verification:** Domain tests red then green; typecheck; targeted recurring tests.

## File map

| File | Responsibility |
|------|----------------|
| `domain/recurring/candidates.ts` | `nextDueAfterTemplateSave` |
| `domain/recurring/__tests__/candidates.test.ts` | Option A cases |
| `domain/recurring/index.ts` | Export |
| `storage/local/recurringTemplates.ts` | Call helper on update; list posted dates for one template |
| `storage/local/recurringCatchUp.ts` | Use that posted-dates reader (no duplicate SQL) |

## Tasks

- [x] **T1** Failing tests for `nextDueAfterTemplateSave` (later-first amount-only keeps Jan 1; 1st→5th → Jan 5; chronological stays after last post; 1st→5th after Jan+Feb posted → Mar 5 not Jan 5; skip not resurrected; past end → null).
- [x] **T2** Implement helper: `from = max(start, previousNextDue ?? start)`; list 1 candidate with `isActive: true` and far `todayIso` so the pointer may sit in the future; return that date or null.
- [x] **T3** `listPostedOccurrenceDatesForTemplate` on templates module; catch-up + update use it; `updateRecurringTemplate` sets `next_due` via the helper.
- [x] **T4** IMPLEMENTATION + ledger + audit tracker (M8-01 fixed). User-visible: one IMPLEMENTATION sentence.

## Out of scope

Recurring form split, M8-03…M8-07, schema, walking from `start_date` to “repair” templates already saved under the old jump.
