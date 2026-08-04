# 06 — Credit-card doors: Home/ledger ↔ Cards + incomplete → edit

**What to build:** From a credit-card account on Home (and account ledger chrome), the user can reach the Cards experience for that account. If Cards says setup is incomplete (cycle/grace missing), the primary CTA opens account edit — not only “Back to Cards.”

**Blocked by:** None — can start immediately.

**Status:** done

## Acceptance criteria

- [x] Credit-card accounts on Home expose a clear path to that account’s Cards screen (dedicated control or documented tap target — must not remove ledger access).
- [x] Account ledger chrome for a credit-card account likewise can open Cards.
- [x] Incomplete Cards setup screen primary CTA navigates to account edit for cycle/grace; secondary may still go back.
- [x] Non–credit-card accounts unchanged.
- [x] Optional polish in-scope if cheap: Credit Card badge on Home account card when the account is a CC (already exists elsewhere).
- [x] Relevant tests / typecheck green.

## Explicit non-goals

- Recalculating due/cashback on Home (Cards hub remains the status surface).
- Statement header Add gating (ticket 02).
- Settings Accounts reconciled badge (follow-up).
