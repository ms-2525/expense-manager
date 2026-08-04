# 01 — Transaction form + detail match Option A hero layout

**What to build:** Users opening **Add**, **Edit**, or **Detail** transaction see the locked Option A layout: SMS-core **hero** (amount · date/time · account), type wash through the nav title, body fields in equal wells (category pair → remarks → mode/payee/tags → cashback/link/attachments → SMS if any → reconciled title+checkbox). All existing save, validation, gears, calculators, pickers, SMS, attachments, and footer behaviour keep working. Visual QA against the in-app prototype is the primary bar for “done.”

**Blocked by:** None — can start immediately.

**Status:** ready-for-agent

**Spec:** `docs/superpowers/specs/2026-08-03-transaction-form-hero-layout-design.md`  
**Prototype:** Settings → Prototypes → Transaction screens → **A** (switch Detail / Edit / Add)  
**Code quality:** Follow **`/clean-maintainable-code`** (see section below) for the entire implementation.

---

## What to build (user-visible)

1. Restyle the **shared** New + Edit transaction form and the **Detail** read-only view so structure, spacing, wash, and density match Option A.  
2. **Hero:** spreadsheet Amount (single line + calculator) → Date | Time → Account (+ To account on transfer); full-row taps open the same tools as today.  
3. **Body groups** with identical outer chrome and even gaps; pair Category·Subcategory (From·To on transfer); Remarks alone; mode/payee/tags; cashback/link/attachments; SMS only if attached; Reconciled as title + checkbox only.  
4. **Add-only:** Link is a **Link transaction** button. **Tags Add** opens the multi-select sheet only. Chevrons on select fields on Add/Edit.  
5. **Type wash** edge-to-edge including stack header; content inset exactly global 12px once (no double pad).  
6. Typography: body values Manrope Medium 16; hero date/time/account values 17; titles via FieldLabel.

---

## Acceptance criteria

### Visual / product (must match Option A)

- [ ] Side-by-side with prototype **Option A** (Detail, Edit, Add): layout order, hero density, body group chrome, and wash match — no “close enough” redesign.  
- [ ] Horizontal content inset is **12px** only; type wash is full-bleed including nav title.  
- [ ] Hero: Amount one-line title+value+calculator; Date|Time with icons left-aligned; Account (+ To) with emoji; compact heights.  
- [ ] Hero date/time/account value size is **1px larger** than body field values (16 → 17).  
- [ ] Category·Subcategory (or From·To) is one pair chrome; Remarks in its own group under it.  
- [ ] Payment mode / payee / tags share a group; Tags **Add** opens tag multi-select only (Add/Edit).  
- [ ] Cashback % shows dropdown affordance on Add/Edit; hidden on transfer as today.  
- [ ] **Add:** Link transaction **button** (not a select). **Detail/Edit:** link value field with existing clear/change behaviour.  
- [ ] SMS block only when SMS attached; Remove SMS on mutable modes.  
- [ ] Reconciled: single title line + checkbox at end — no value shell.  
- [ ] Long master names wrap (no ellipsis) in body and hero account.  
- [ ] Master gears, calculator, date/time sheets, save/delete/cancel, unsaved leave, attachments, freemium paths still work.  
- [ ] Existing unit tests for transaction input / form masters / leave-guard still pass.  
- [ ] No production code depends on `prototype/transaction-screens` at runtime.  
- [ ] IMPLEMENTATION transaction form field matrix updated after ship (layout order).

### Clean / maintainable code (`/clean-maintainable-code`)

- [ ] **KISS / YAGNI:** Layout-only change; no new domain layer, no speculative abstractions, no second parallel form system “for later.”  
- [ ] **SoC:** UI chrome vs existing conversion/storage stays separated — do not move save/validation into layout components; keep using `buildTransactionInput` and existing hooks.  
- [ ] **DRY:** One shared chrome for New+Edit; Detail mirrors the same structure without forking field order. Extract shared layout only when form + detail would otherwise duplicate structure **and** both stay visually identical.  
- [ ] **Library-first:** Reuse existing app primitives (`FieldLabel`, `fieldStyles`, `SelectField`, amount/date/time fields, `FormFooter`, `moneyFlow` tokens, Ionicons) — do not reinvent pickers, date math, or field chrome.  
- [ ] **No god-file growth without reason:** If the form becomes harder to maintain, split **layout chrome** into focused presentational pieces; keep business state/hooks where they already live.  
- [ ] **No drive-by restyles:** Touch only transaction form + detail (and minimal stack header options needed for wash). Do not restyle global tokens or unrelated screens.  
- [ ] **No prototype runtime dependency:** `prototype/**` is visual reference only; product code never imports it for shipping UI.  
- [ ] **No silent breakage:** Preserve leave-guard, dirty snapshots, and error surfaces; no `console.log` spam; no empty catch that hides save failures.  
- [ ] **Types stay honest:** Props for any new layout pieces are explicit; no `any` to paper over layout.  
- [ ] **Verify:** Existing unit tests green; manual path Add / Edit / Detail / transfer / SMS still works.

---

## Explicit non-goals

- Changing domain rules, SMS parse, freemium limits, attachment caps  
- Options B–E  
- Restyling ledger / Home / Settings  
- Token system redesign  
- Deleting the prototype folder (optional follow-up after QA)

---

## Agent notes

### Visual authority (non-negotiable)

1. Open **Settings → Prototypes → Transaction screens → A**.  
2. Switch **Detail / Edit / Add** and match each mode.  
3. Spec: `docs/superpowers/specs/2026-08-03-transaction-form-hero-layout-design.md`.  
4. If prose and prototype disagree on **layout**, **prototype Option A wins**.  
5. Do not “improve” spacing, fonts, or IA while implementing.

### Clean-maintainable-code rules (required)

Apply the project skill **`clean-maintainable-code`** for every edit:

| Principle | How it applies here |
|-----------|---------------------|
| **Library-first** | Use existing field components, tokens, Ionicons, navigation — not custom date engines or new UI kits. |
| **KISS / YAGNI** | Ship Option A layout; no framework for “future form builders.” |
| **SoC** | Layout components present; submit/masters/SMS/attachments stay in existing hooks/handlers. |
| **DRY** | Shared structure between form and detail; duplicate once only if coincidence. |
| **SOLID (pragmatic)** | Small presentational surfaces with clear props; no deep inheritance. |
| **Do not** | Expand `TransactionForm` into unrelated refactors; restyle app-wide; import prototype into production. |

### Implementation approach (suggested order)

1. Flush padding + type wash (screen + stack header) without moving fields.  
2. Build hero shell (Amount / Date|Time / Account) wired to existing field openers.  
3. Reorder body into Option A groups; pair chrome; Remarks alone.  
4. Mode affordances: chevrons, Tags Add, Link CTA on Add, Reconciled row.  
5. Align Detail view to same structure (read-only).  
6. Visual QA vs Option A; run unit tests; update IMPLEMENTATION form matrix.

### After ship

Prototype folder may be deleted per `prototype/transaction-screens/README.md` (separate cleanup, not required to close this ticket).
