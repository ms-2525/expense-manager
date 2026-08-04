# Excel import Time — Implementation Plan

> **For agentic workers:** Implement task-by-task with TDD. Steps use checkbox syntax.

**Goal:** Add optional Time to Excel transaction import (native Excel time + text), update template, store `HH:mm`.

**Architecture:** Mirror `parseImportDateCell` with `parseImportTimeCell`; wire through validate → commit; headers/template/PRD.

**Tech Stack:** Existing Excel import module, `domain/dates/parseTimeToHm`, Jest.

## Global Constraints

- Storage time is always `HH:mm` 24h or null.
- Blank Time OK; blank Date not OK.
- All-or-nothing import unchanged.
- Import batch same-day order remains file row `sort_key`.

---

### Task 1: `parseImportTimeCell` (TDD)

**Files:** `importExport/excel/parseImportTime.ts`, `__tests__/parseImportTime.test.ts`

- [ ] RED: blank → null; text `09:30`; `2:30 PM` → `14:30`; Date UTC 09:30; serial `9.5/24` → `09:30`; invalid throws
- [ ] GREEN: implement parser
- [ ] Refactor if needed

### Task 2: Headers + validate + commit (TDD)

**Files:** `headers.ts`, `types.ts`, `validateImport.ts`, `commitImport.ts`, related tests

- [ ] RED: validateImport accepts Time; commit writes `transaction_time`
- [ ] GREEN: wire parser; INSERT uses value or null
- [ ] Update template sample + instructions
- [ ] PRD §14.8 + IMPLEMENTATION note

### Task 3: Verify

- [ ] `npm test -- --testPathPattern=importExport/excel`
