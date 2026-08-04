# 06 — Cards statement detail UI (variant A cards)

**What to build:** Inside one credit card, the **statement cycle list** from the final prototype (A-style colored cards), using the app’s design system and domain snapshots from ticket **04**.

**Blocked by:** **05** — Cards hub tab UI  
**Implement order:** **5th**

**Status:** ready-for-agent

**Parent:** `01-credit-card-status-spec.md`  
**UI source of truth (layout/content):** `prototype/credit-card-status/ui.html` **detail / cycle cards**  
**Visual system source of truth:** existing app design system — **check the codebase**.  
**Code standard:** Follow **`/clean-maintainable-code`** for every change in this ticket (mandatory).

### Clean / maintainable code (required)

- Presentational only; cycles come from domain via data hook.
- Split cycle card into small components if the screen grows large.
- Reuse money formatting / colors from existing presentation helpers.
- No payment allocation or calendar logic in UI.
- **clean-maintainable-code** mandatory.

### UI behaviour (must match prototype + app chrome)

- Back to Cards hub; title shows card identity.
- Cycles newest first: open + up to 12 closed.
- **Blue — Open cycle:** period + Open cycle pill; CF / current cycle / due / balance position; date strip Statement + Due with grey **in next N days** pills; cashback box; no payment pot.
- **Red — Payment pending:** period + Payment pending pill; CF / charges / due / paid / pending; Statement · Due · Last payment; **Last payment date yellow** while pending; under Due: **Overdue N days** or **Due in N days** pill; cashback box.
- **Green — Paid:** Fully paid on green if on time; if late: Fully paid on red + under it **Late by N days** pill; title chip Late when late.
- No section titles on date boxes (column labels only); full-height dotted column dividers.
- Cashback net in separate compact box (including open cycle).

### Acceptance criteria

- [ ] Detail reachable from hub for complete cards only
- [ ] Cycle list matches final prototype content/behavior (colors, pills, yellow partial pay, late-by placement)
- [ ] Visuals use existing app tokens/components (not a foreign HTML look)
- [ ] Domain remains source of truth for all numbers/status
- [ ] **clean-maintainable-code** followed
