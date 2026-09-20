# 03 — Report button left of gear + popup

**What to build:** On Add / Edit Cashback % (not transfer), a control sits **immediately left of** the settings gear. Tap opens a **popup** of the Cashback rates report for **this form account** (all history). Close leaves the form and the draft. Gear still opens Settings → Cashback rates. No nested `Modal` under keyboard scroll.

**Blocked by:** 02 — Form chips, hide/show, auto-fill

**Status:** ready-for-agent

**Parent spec:** `.scratch/cashback-rate-suggestions/spec.md`  
**Workflow:** `.scratch/cashback-rate-suggestions/AGENT-WORKFLOW.md`  
**Exhaustive track:** **UI/UX** (button + overlay states).

## Gold-standard siblings

- FieldLabel manage gear (title row, 32×32 hit)
- Analysis cashback rates header **price-tag** ring (same icon family)
- `CenteredOverlay` + `selectSheetStyles.sheet` (form popups; `safeArea={false}` footer if any)
- `AnalysisCashbackRatesReport` (reuse the report; do not build a second matrix)
- Keyboard dismiss before overlay (Filter sheet / guided add)

## Files this ticket owns (do not wander)

- Generic **leading** title action on the field label / SelectField (left of gear), cashback is first consumer
- Wire Cashback % on Add/Edit: leading action opens overlay; gear unchanged
- Overlay host: existing Cashback rates report, this account locked, Categories / Payees chips as on Analysis
- Tests: leading button exists left of gear; overlay open/close; transfer has neither; gear path unchanged; no `Modal` under the form scroll

**Do not** change suggest math or pill policy (01–02). Do not `router.push` to Analysis (Option B rejected).

## Behaviour

- Button only when Cashback % is shown (expense/income)
- Accessibility: opens cashback rates report; gear remains Manage cashback rates
- Popup: this account’s matrix, all history; Close / backdrop dismiss → form
- Draft amounts, category, chips stay
- OverlayHost / CenteredOverlay only

## Verify

- [ ] Title row: report control immediately left of gear
- [ ] Open overlay shows Cashback rates report for the form account
- [ ] Dismiss returns to the same New/Edit
- [ ] Transfer: no leading button
- [ ] Gear still navigates to cashback-rates manage (round-trip draft)
- [ ] `npm.cmd test` + `npm.cmd run typecheck` green
- [ ] Two audits pasted; open bugs none

**Demo:** New spend on HDFC → tap the new icon left of the gear → HDFC cashback rates matrix popup → close → still on New, chips still there if None.
