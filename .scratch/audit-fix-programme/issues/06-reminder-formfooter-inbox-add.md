# 06 — Reminder FormFooter + inbox Add lock

**What to build:** Card-payment-reminder **Save** uses the same Save bar as every other form (double-tap cannot fire twice). SMS inbox **Add** opens **one** New transaction screen — a second tap does not stack another New.

**Blocked by:** None — can start immediately.

**Status:** done (2026-08-28)

**Plan:** Task 4  
**Findings:** M12-02, M9-02

---

## Agent contract

**Gold:** `FormFooter` already holds `createExclusiveActionLock`. Pass `onSave={onSave}` (the async function), **not** `() => void onSave()`. Overlay: `safeArea={false}` because `CenteredOverlay` already pads the card.

**Do not:** invent a reminder-only mutex. Do not add a second FormFooter lock for inbox Add. Inbox Add is a **navigate** lock (`runExclusiveAction` / `router.replace` per fingerprint). SMS Add **Save** still `back()` — the damage is a stacked second New.

---

## Files (this ticket only)

- `ui/cards/useCardPaymentReminderChrome.tsx` — replace custom Cancel/Save `Button`s with `FormFooter` (`onCancel={closeDialog}`, `onSave={onSave}`, `saving={busy}`, `safeArea={false}`). Permission **Grant** belongs in `CenteredOverlay` `footer` if it is a CTA (pairs ticket 10; may do Grant here if the overlay is open).
- `ui/sms/SmsProvider.tsx` `navigateToAdd` — lock or `replace` so double-tap does not `push` twice. Test: two calls → one navigation.
- Follow `ui/components/__tests__/formFooter.test.tsx` for footer wiring.
- IMPLEMENTATION + ledger: reminder is a FormFooter **consumer**; inbox Add is navigate-lock. Tracker: M12-02, M9-02

---

## Acceptance criteria

- [x] Reminder overlay Save/Cancel are FormFooter chips (same height/chrome as Budget Add/Edit overlay)
- [x] Double-tap Save on reminder cannot run two writes (lock is FormFooter’s, not a new helper file)
- [x] Double-tap inbox Add → one New route
- [x] `onSave={onSave}` not `() => void onSave()`
- [x] Docs + tracker. Tests + typecheck

## Validation audit — Logic

- [x] `createExclusiveActionLock` not duplicated as `reminderLock.ts`
- [x] Inbox lock is on navigate, not on TransactionForm Save

## Validation audit — UI

- [x] `selectSheetStyles` / overlay pad: no unpadded popup (card has no default body pad)
- [x] FormFooter `safeArea={false}` on this overlay
