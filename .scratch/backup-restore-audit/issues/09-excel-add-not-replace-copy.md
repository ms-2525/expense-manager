# 09 — Excel confirm says add, not replace

**What to build:** Excel transaction import must **say clearly** that Confirm **adds** new rows with new T-ids. Importing the same file again **duplicates** money. Do **not** build a skip-duplicates / fingerprint engine.

**Blocked by:** None — can start immediately

**Status:** implemented

**Priority:** P2

**Spec:** parent `spec.md` stories 30–31

## Acceptance criteria

- [x] Pick-step rules and preview summary state: adds rows; does not replace the ledger; same file again duplicates
- [x] Confirm button label can stay “Confirm import” if the summary above it is explicit
- [x] No matching/skip of existing transactions
- [x] `docs/IMPLEMENTATION.md` says Excel is add-only and not a device migrate (full backup is)
- [x] `npm test` and `npm run typecheck` green (copy helpers tested if extracted)

## After implementation — Logic audit (required)

- [x] Importing a file twice still inserts 2× rows (behaviour unchanged, now honest)
- [x] No silent upsert

**Notes:**
Copy only. `commitImport` still inserts new T-ids. No skip/fingerprint engine.

## After implementation — UI audit (required)

- [x] Preview “Ready to import” block is readable on a phone
- [x] Wording is plain language (no “idempotent” / “fingerprint”)
- [x] Tokens only; no new banner colour system

**Notes:**
`EXCEL_ADD_ONLY_*` strings used on pick rules + preview hero. Confirm still “Confirm import”. Tokens unchanged.
