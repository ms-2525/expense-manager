# Unsaved changes leave guard — design

**Date:** 2026-08-01  
**Status:** Approved for planning  
**Goal:** If the user tries to leave a create/edit surface with unsaved edits via an ambiguous leave path, warn with Discard / Keep editing. Explicit Cancel and Save never show this warning.

## Decisions (locked)

| Topic | Choice |
|-------|--------|
| Dialog actions | **Keep editing** · **Discard** (no Save-from-dialog) |
| Scope | Every create/edit screen and master editor |
| Dirty rule | Snapshot compare vs values when the surface opened |
| Ambiguous leave | Header back, system/gesture back, modal X / backdrop |
| Explicit leave | **Cancel** and **Save** — leave/persist with **no** discard dialog |
| Chrome | Reuse `WarningDialog`; thin shared wrapper for copy |
| DRY | Shared hook + shared dialog; no per-screen one-off guards |

## Behavior

When the user attempts an **ambiguous leave** and current values **differ** from the open snapshot:

1. Block leave.
2. Show discard dialog:
   - **Title:** Discard changes?
   - **Message:** You have unsaved changes. Discard them and leave, or keep editing?
   - **Tone:** `warning`
   - **Cancel button label:** Keep editing
   - **Confirm button label:** Discard (not destructive/red — abandon edits, not delete a record)
3. **Keep editing** → close dialog, stay on the form/editor.
4. **Discard** → close dialog, complete the pending leave (back or close modal).
5. If **not dirty** → leave immediately (no dialog).

### Explicit actions (no dialog)

| Action | Behavior |
|--------|----------|
| **Cancel** (footer) | Leave immediately without saving, even if dirty |
| **Save** | Persist then leave as today; no discard prompt |

### Double-back while dialog is open

If the discard dialog is visible and the user presses back again (button or gesture): treat as **Keep editing** — dismiss the dialog and stay on the form. Do **not** discard or leave.

## Architecture

### 1. `useUnsavedLeaveGuard`

Shared hook used by stack screens and modal editors.

**Responsibilities:**

- Accept `isDirty` (or current snapshot + baseline) and `enabled`
- On stack screens: subscribe to React Navigation `beforeRemove`; when dirty, `preventDefault` and open the dialog
- Track a one-shot **allow leave** flag so Cancel / successful Save / Discard can navigate without re-prompting
- Expose dialog visibility and handlers: `keepEditing`, `discardAndLeave`, `allowLeaveOnce` (name may vary)

**Not responsible for:** computing field snapshots (callers own that), running Save validation, or delete confirms.

### 2. Snapshot / dirty helpers

- Each surface builds a plain serializable snapshot of **editable** fields only.
- Baseline captured when the surface opens (for edit: after load completes).
- `isDirty = !snapshotsEqual(current, baseline)`.
- Shared `snapshotsEqual` (stable compare) lives next to the hook so all screens share one definition.

### 3. `UnsavedChangesDialog`

Thin wrapper around existing `WarningDialog` with fixed copy and Keep editing / Discard labels. One place to change wording/chrome.

### 4. Wiring patterns

**Stack forms** (e.g. transaction new/edit, account new/edit):

- Mount hook + dialog.
- Header / system back → guarded by `beforeRemove`.
- Footer **Cancel** → `allowLeaveOnce()` then `router.back()` (or equivalent).
- Footer **Save** success → `allowLeaveOnce()` then leave (existing `leaveAfterMutation` pattern).

**Master editors** (`MasterEditorModal` and parents):

- Same dirty rule on X, backdrop, and Android `onRequestClose`.
- Footer **Cancel** / **Save** close immediately (no discard dialog).
- Prefer centralizing dismiss-guard inside `MasterEditorModal` (or a shared dismiss helper) so every master list stays DRY; parents pass `isDirty` / snapshot props as needed.

### 5. Out of scope / non-interference

- Account ledger months ↔ recent `beforeRemove` stays unchanged (not a form dirty guard).
- Nested pickers (date, time, select, emoji) closing themselves do **not** trigger discard; only leaving the form/editor does.
- Existing delete / validation `WarningDialog` flows unchanged.
- No Save action on the discard dialog.

## Coverage (v1)

| Surface | Type |
|---------|------|
| Transaction new / edit | Stack |
| Account new / edit | Stack |
| Categories, subcategories, account types | `MasterEditorModal` |
| Tags, payees, payment modes (`SimpleMasterManageScreen`) | `MasterEditorModal` |
| Cashback rates and any other `MasterEditorModal` users | `MasterEditorModal` |

If a new create/edit surface is added later, it must use the same hook/dialog — not a custom Alert.

## Edge cases

| Case | Behavior |
|------|----------|
| Edit still loading | Guard disabled until baseline is set |
| Save validation failure | Stay on form; still dirty; back still warns |
| Dialog open + back again | Keep editing (dismiss dialog) |
| Not dirty + back | Leave immediately |
| Cancel while dirty | Leave immediately, no dialog |
| Save success | Leave immediately, no dialog |

## Testing

- Unit: `snapshotsEqual` / dirty detection for representative snapshots (including “changed then reverted” → not dirty).
- Unit/hook: `beforeRemove` prevented when dirty; allowed after `allowLeaveOnce`; second back while dialog open → keep editing.
- Manual: one stack form + one master modal — dirty back → dialog; Cancel/Save → no dialog; double-back → stay editing.

## Non-goals

- Auto-save
- Save from the discard dialog
- Warning on Cancel or Save
- Blocking leave from Home / Settings list screens that are not editors
