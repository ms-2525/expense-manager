# 02 — Notes Delete leaves the stack

**What to build:** After the user **Deletes** account notes or bill-tracker notes, they land on the **account** or **tracker** screen — not a blank notes editor. If notes **Edit** fails to load, they see the same error card as notes **Read** (Try again), never an empty pad.

**Blocked by:** None — can start immediately (docs ticket 01 is independent).

**Status:** implemented (2026-08-28)

**Plan:** Task 2  
**Findings:** M4-01 (account **and** tracker notes), M4-05 (same two Edit screens)

---

## Agent contract

**Gold (leave-stack):** Transaction **Edit** Delete uses `router.dismiss(2)` so view-only Detail cannot bounce into a broken state.

**Why `router.back()` is wrong here:** notes **index** and notes **read** both `replace` to Edit when the note is empty. After Delete, `back()` lands on Read (or index), which immediately opens a **blank editor**.

**Chrome gold:** `notesReadPaint` — any load error → `LoadErrorState`; hide Edit until load succeeds.

**Do not:** `replace` to `notes/index` (that doorway also sends empty → Edit). Do not invent a second notes form. Do not change Save/attachment rules.

---

## Files (this ticket only)

- `app/accounts/[id]/notes/edit.tsx` — after successful `deleteAccountNoteForAccount`, `leaveAfterMutation` → `router.replace` to `/accounts/{id}` (the account, not notes).
- `app/cards/trackers/[trackerId]/notes/edit.tsx` — same → `/cards/trackers/{trackerId}`.
- Both Edit screens: load-fail uses the same gate as Read (`notesReadPaint` / `LoadErrorState`). Never paint an empty pad on error.
- Tests: extend `ui/accounts/__tests__/notesReadPaint.test.ts` or add Edit paint tests — error is not `'ready'`.
- `docs/IMPLEMENTATION.md` — notes Delete leaves the pad.
- `AI_LEDGER.md` — Read’s empty→Edit is **doorway only**, not post-delete. Same for tracker notes.
- `AGENTS.md` — add hazard if missing: notes Delete must leave the notes stack.
- `AUDIT_PROGRESS.md` — M4-01, M4-05 Fixed.

**Decision lock (leave path):**

```
leave.allowLeaveOnce();
leaveAfterMutation(() => router.replace(parentScreenHref));
```

Parent = account route or tracker detail — **not** notes index/read.

---

## Acceptance criteria

- [x] Delete account notes → account screen (not blank editor)
- [x] Delete tracker notes → tracker screen (not blank editor)
- [x] Notes Edit load failure → `LoadErrorState` + Try again; pad not shown
- [x] Save notes still `back()` as today (this ticket is Delete + load-fail only)
- [x] IMPLEMENTATION + ledger + tracker updated same change set
- [x] Targeted tests + `npm run typecheck` (+ `npm test` if you touched product code)

## Validation audit — Logic

- [x] Both editors share the leave-stack rule (no account-only fix)
- [x] Empty→Edit redirect still exists on Read/index for the **doorway** (new notes)
- [x] No second exclusive Save lock

## Validation audit — UI

- [x] Edit error chrome matches Read (`LoadErrorState`, not a different retry button)
- [x] Overlay/footer unchanged except navigation after Delete
