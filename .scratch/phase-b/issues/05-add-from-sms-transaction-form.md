# 05 — Add from SMS → transaction form

**What to build:** Tapping Add on a candidate opens the normal transaction form with SMS pre-fill; Save creates a real ledger row with SMS attached; edit supports viewing and detaching SMS.

**Blocked by:** 04 — Candidate lists (Home + account)

**Status:** ready-for-agent

**PRD:** `PRD/PRD-sms.md` §§6.4–6.5, 7.4, 9, 10, 14.2–14.5  
**Clean-code:** `/clean-maintainable-code` · extend `TransactionForm` — no fork

## Implementation Decisions

- **One form:** Route SMS Add into existing **`TransactionForm`** / `transactions/new` with candidate id or prefill payload — **do not** create `SmsTransactionForm` or duplicate validation. Extend props for initial values + optional SMS attachment block only.
- **Validation:** Reuse existing **Zod** / `buildTransactionInput` path. SMS pre-fill does not bypass category/account required rules.
- **Save path:** Call the **same** transaction create function manual entry uses; pass `status: 'sms'`, `sms_body`, `sms_received_at`, `sms_fingerprint`. Running balance and T-id rules unchanged (**domain/money** + existing storage).
- **Detach:** Edit path clears SMS fields and sets `status: 'manual'` through existing update API — one code path, not a special-case SQL hack.
- **SMS attachment UI:** Extract **`SmsAttachmentBlock`** component (2-line collapse, tap expand, remove action) — used on edit; keep out of remarks field. Reuse soft footer / button tokens from §28.
- **Long-press Add:** Pass `initialType: 'transfer'` + account pre-fill via existing form state builder — do not fork transfer layout.
- **Candidate consumption:** After successful Save, remove candidate via storage + fingerprint link in one transaction (SQLite) where possible — avoid partial state if Save fails.
- **Save honesty:** Success only after confirmed write; error keeps user on form with message (same as manual).
- **KISS:** No auto-fill of category, payee, tags, remarks from SMS body.

## Testing Decisions

- Pure: map `SmsCandidate` → form initial values (expense/income/transfer long-press cases).
- Storage: Save sets `status = sms` and fingerprint; detach → manual; rescan does not resurrect saved fingerprint.
- Reuse existing transaction tests patterns — extend, do not replace.

## Acceptance criteria

- [ ] **Add** opens the same transaction form as manual entry (not a separate form)
- [ ] Pre-fill: type guess (expense/income), amount if parsed, date per text-then-received rule, account(s) per match rules; account list context always pre-selects that account on Add
- [ ] Category, subcategory, payee, payment mode, tags, remarks are **not** auto-filled from SMS
- [ ] User can switch Expense ↔ Income ↔ Transfer before Save; shared field values retain per PRD §9.2
- [ ] **Long-press Add** opens form in transfer mode with outflow/inflow pre-fill per PRD §9.3; small hint on list about long-press
- [ ] Save runs normal validation (category required for income/expense, both accounts for transfer, etc.)
- [ ] Successful Save: `status = sms`, full SMS body stored, fingerprint linked; candidate removed from lists; row appears in ledger
- [ ] Edit saved SMS transaction: SMS shown in separate bubble/block (not remarks); first 2 lines collapsed, tap expands/collapses full body
- [ ] **Remove SMS** on edit: clears body, sets `status = manual`, other fields unchanged
- [ ] Saved SMS with fingerprint does not reappear as candidate on rescan
- [ ] Detached SMS may reappear on rescan if no longer linked by fingerprint
- [ ] Optional: ledger or list row indicator that transaction came from SMS (speech-bubble or source label — keep subtle)
- [ ] No duplicate transaction create or validation logic outside existing modules
