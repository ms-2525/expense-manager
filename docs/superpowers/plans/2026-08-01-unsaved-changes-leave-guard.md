# Unsaved Changes Leave Guard Implementation Plan

> **For agentic workers:** Execute inline in this session. Steps use checkbox syntax.

**Goal:** Block ambiguous leave (back / modal dismiss) when a create/edit surface is dirty; show Discard / Keep editing; Cancel and Save never warn.

**Architecture:** Shared `snapshotsEqual` + `useUnsavedLeaveGuard` + `UnsavedChangesDialog`. Forms own dirty snapshots and navigation leave after successful save. `MasterEditorModal` owns dismiss-guard with auto baseline for name/icon.

**Tech Stack:** React Native, Expo Router, React Navigation `beforeRemove`, existing `WarningDialog`.

## Global Constraints

- Dialog copy fixed per spec (Discard changes? / Keep editing / Discard).
- Cancel + Save: no discard dialog.
- Double-back while dialog open = Keep editing.
- Confirm Discard is not destructive (success variant).

---

### Task 1: snapshotsEqual + leave guard hook + dialog

**Files:**
- Create: `ui/navigation/snapshotsEqual.ts`
- Create: `ui/navigation/__tests__/snapshotsEqual.test.ts`
- Create: `ui/navigation/useUnsavedLeaveGuard.ts`
- Create: `ui/navigation/__tests__/useUnsavedLeaveGuard.test.ts`
- Create: `ui/components/UnsavedChangesDialog.tsx`

### Task 2: Wire TransactionForm + AccountForm + screens

Forms: baseline snapshot, guard, Cancel → allowLeaveOnce + onCancel; Save success → allowLeaveOnce + leaveAfterMutation(onCancel/goBack). Parents: remove success `router.back` / leaveAfterMutation from submit (and delete uses leaveGuardRef.allowLeaveOnce).

### Task 3: MasterEditorModal dismiss guard

Auto baseline name/icon on open; `extraIsDirty` optional; backdrop/requestClose guarded; footer Cancel/Save direct.

### Task 4: Wire complex master screens extraIsDirty if needed

Categories / subcategories / account-types / cashback as required.
