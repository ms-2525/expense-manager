# Transaction form — SMS hero + grouped body (locked prototype Option A)

**Date:** 2026-08-03  
**Status:** Approved for implementation  
**Prototype (visual / layout authority):** `prototype/transaction-screens/` **Option A only**  
**Applies to:** Add transaction · Edit transaction · Transaction detail (read-only)  
**Does not change:** Domain rules, save/validation, master scopes, SMS parse engine, attachment limits

---

## Problem Statement

The live Add / Edit / Detail transaction screens use an older stacked form layout. The owner spent significant time locking a modern layout in an in-app prototype (Settings → Prototypes → Option A). That layout is easier to scan for SMS-prefilled fields, keeps long master names readable, and groups the rest of the form consistently. Shipping must match that prototype’s structure and density — not a free redesign or a loose “inspired by” port.

## Solution

Restyle **one shared form chrome** used by New, Edit, and Detail so it matches **prototype Option A** pixel-and-structure faithfully:

1. **Hero spreadsheet** (SMS-core): Amount · Date | Time · Account (and To account on transfer).  
2. **Body groups** with identical outer wells + field shells for everything else.  
3. **Type wash** (expense red / income green / transfer slate) full-bleed under content **and** under the stack title bar.  
4. Mode-specific affordances (chevrons, Link button, Tags Add, Reconciled checkbox row) as locked below.

Business behaviour (what is required, gears, calculators, pickers, SMS remove, attachments, footer) stays the product we already ship — only **layout / chrome / density / order** change.

---

## User Stories

1. As a user opening **Add transaction**, I want SMS-relevant fields (amount, date/time, account) grouped at the top in a clear hero, so I can confirm what the bank message implied first.  
2. As a user opening **Edit transaction**, I want the same layout as Add, so I never relearn the form.  
3. As a user opening **Detail** (read-only), I want the same structure without edit-only chevrons / Add chips, so scanning still matches Edit.  
4. As a user, I want the **type colour wash** (expense red, etc.) to cover the full screen including the **nav title**, so the form feels one continuous surface.  
5. As a user, I want **exactly 12px** horizontal content inset (`layout.screenHorizontalPadding`), with the wash edge-to-edge (no double padding).  
6. As a user, I want **Amount** on one compact hero row: title + value + calculator, full-row tap opens calculator.  
7. As a user, I want **Date** and **Time** side by side (date slightly wider), icon + value on one line, left-aligned, date display **`dd MMM yyyy`** (profile/date format still drives storage ISO; closed display for this hero uses this short pattern when product format allows — see Implementation Decisions).  
8. As a user, I want **Account** in the hero with emoji, wrapping long names, full-row tap opens account picker; chevron on Add/Edit only.  
9. As a user on transfer, I want **To account** as an extra hero row under Account (same chrome).  
10. As a user, I want **type chips** (Expense / Income / Transfer) above the hero, same behaviour as today.  
11. As a user, I want **Category · Subcategory** as one pair title and one shared pair chrome (two stacked value rows + divider), not two separate outer cards — same pattern as live From·To, with chevrons on Add/Edit.  
12. As a user on transfer, I want the pair chrome to be **From · To** as today (From mirror of Account when product already does that).  
13. As a user, I want **Remarks** in its own body group well immediately under category/sub, so notes are not buried.  
14. As a user, I want **Payment mode**, **Payee**, and **Tags** in one body group well, with chevrons on mode/payee (Add/Edit) and **Tags → Add** chip opening the multi-select sheet only.  
15. As a user, I want **Cashback %** with dropdown/select affordance on Add/Edit; signed amount may show in the value (green +, red −); title does **not** need “Cashback Amt: …” when amount is already in the field (prototype lock).  
16. As a user on **Add**, I want **Link** as a **Link transaction** button (not a select field).  
17. As a user on **Detail/Edit** with/without a link, I want link shown as a value field (label “Link to another transaction”), not the Add CTA.  
18. As a user, I want **Attachments** with strip + Attach/Add and remove X on Add/Edit.  
19. As a user, I want **SMS** only when a body is attached; title **SMS**, body, **Remove SMS** on Add/Edit.  
20. As a user, I want **Reconciled** as a **single title line** with checkbox at the end — no value shell under it.  
21. As a user, I want body field **values** at Manrope Medium **16** and titles at FieldLabel **14** Bold; hero date/time/account values at **17** (+1 vs body).  
22. As a user, I want empty optional fields still visible (placeholder / —), except SMS which hides entirely when absent.  
23. As a user, I want master **gears** on titles that already have them (account, category pair, payment mode, payee, tags, cashback rates) — behaviour unchanged.  
24. As a user, I want Cancel / Delete / Save footer behaviour unchanged.  
25. As a user, I want no truncation of long category/payee/account names in body fields (wrap; hero account wraps).  
26. As a developer, I want one form implementation for New+Edit and detail chrome that mirrors it, so layout cannot fork again.  
27. As a developer, I want the throwaway prototype kept until visual QA, then deletable without leaving production dependencies on `prototype/transaction-screens` for runtime product paths.

---

## Implementation Decisions

### Visual authority

| Rank | Source |
|------|--------|
| 1 | **In-app prototype Option A** — Settings → Prototypes → Transaction screens → A (Detail / Edit / Add mode switch) |
| 2 | This spec |
| 3 | Existing `docs/UI.md` + tokens — tokens/chrome primitives only; layout order follows Option A |
| 4 | Old ticket 05a form matrix — **superseded for layout order** where it conflicts with Option A |

**Do not** invent spacing, new fonts, or alternate IA. **Do not** “improve” the prototype while implementing. Side-by-side QA against Option A is mandatory.

### Screen / wash / padding

- `Screen` content horizontal pad **0** (flush); form scroll owns **`layout.screenHorizontalPadding` (12)**.  
- Type wash: `moneyFlow[type].screenTint` on full content tree under the stack.  
- Stack **header** uses the same wash recipe (transparent header + headerBackground = navy base + type tint) so title bar matches body.  
- Footer dock stays solid as today so buttons stay readable.

### Hero (spreadsheet) — only special surface

Shared outer border + internal hairline grid; soft type wash inside.

| Row | Content | Notes |
|-----|---------|--------|
| 1 | Amount | One line: `AMOUNT` + `*` + value + calculator icon; value type-coloured; full-width hit target → calculator |
| 2 | Date \| Time | Date flex ~1.45, Time ~1; icon + value same row; left-aligned; value size **17** |
| 3 | Account | Emoji + name (wrap); chevron Add/Edit; value size **17**; full-width hit → account sheet |
| 4 | To account | Transfer only; same as Account row |

- Amount title size matches FieldLabel recipe; amount **value** keeps the locked prototype size (25px extrabold) unless Option A is re-measured — implementers copy Option A, not this number if A differs after polish.  
- Date closed display for hero: prefer **`dd MMM yyyy`** style shown in prototype when aligning to product date formats; storage remains ISO. If profile format cannot express that short form, use profile display but keep density/icons/layout.  
- Hero height stays **compact** (tight cell padding as Option A).  
- Full-cell hit targets without changing layout (invisible press layer or full-row pressable that does not restyle chrome).

### Type chips

- Remain **above** the hero.  
- Behaviour and chrome: keep existing type chips (selected uses moneyFlow soft/border/solid).

### Body groups — one outer well recipe

Every non-hero group uses the **same** outer surface (radius, border, fill, padding **12**, gap **12** between fields).  
Every field uses **FieldLabel** + inner shell (`fieldStyles` / equivalent):

1. **Category · Subcategory** (or From · To) — pair chrome inside one group.  
2. **Remarks** — alone in one group.  
3. **Payment mode · Payee · Tags** — one group.  
4. **Cashback % · Link · Attachments** — one group (cashback hidden on transfer as today).  
5. **SMS** — only if attached; outer group + shell (soft purple fill allowed **inside** shell only).  
6. **Reconciled** — group or trailing row: title + checkbox only.

Even vertical gap between groups = Option A (`12`).

### Field-specific locks

| Field | Lock |
|-------|------|
| Body value type | Manrope Medium, `fontSize.input` (16) |
| Titles | `FieldLabel` (14 Bold uppercase muted) |
| Category pair | One `FieldLabel` with pairLabel Subcategory + gear; two rows; chevron each row on Add/Edit |
| Tags Add | Dashed Add chip; opens **existing multi-select sheet only** (not free-type, not manage screen) |
| Cashback | Select/dropdown chevron on Add/Edit; amount may sit in value coloured ±; no “Cashback Amt:” title hint required when amount is in value |
| Link Add | Centered **Link transaction** button (icon + label) |
| Link Detail/Edit | Value field “Link to another transaction”; clear/change behaviour as today’s `TransactionLinkField` |
| Reconciled | Single line title + checkbox at end; **no** dark value box |
| SMS | Hidden when no body; Remove SMS on mutable modes |
| Empty optionals | Still shown (— / placeholder); SMS is the exception |

### Behaviour preserved (non-visual)

- `buildTransactionInput` / validation / freemium / attachments draft / SMS attach-remove / unsaved leave / master gears / calculator / date-time sheets / link search route.  
- Detail remains read-only presentation of the same field order.  
- Transfer: hide cashback; pair becomes From·To; hero shows To account.

### Modules / seams (preferred)

Prefer **deepening the existing form** rather than a second form component:

- Restructure layout chrome of the shared transaction form + detail view that already mirror each other.  
- Reuse `FieldLabel`, `fieldStyles`, `SelectField` (embedded/dense for pair), `AmountField` / calculator host, `DateField` / `TimeField`, `TransactionLinkField` (adapt empty Add presentation to CTA if needed without forking domain), `AttachmentFormSection`, `FormFooter`, `moneyFlow`.  
- Extract only if it reduces duplication between form and detail **without** visual drift (e.g. shared hero shell).  

**No** production runtime import from `prototype/transaction-screens` (prototype is reference + QA only).

### Testing seams

Highest useful seams (prefer existing):

1. **Manual visual QA** vs prototype Option A (Detail / Edit / Add) — primary acceptance.  
2. **Existing pure seams** remain green: `buildTransactionInput`, form masters utils, leave-guard snapshots — layout must not break contracts.  
3. Optional: small pure helper only if date-format display for hero is extracted (unit-test format string); do not invent UI snapshot theatres.

---

## Testing Decisions

- Good tests assert **behaviour** (save payload, required fields, mode-specific visibility: SMS, cashback on transfer, link CTA on add).  
- Visual match is verified **manually** against Option A on a real device/emulator width.  
- Do not snapshot entire screens as the only gate.  
- Regression: open Add from Home, Edit from detail, Detail from ledger, SMS-prefilled Add, transfer type switch.

### Visual QA checklist (must all pass)

- [ ] Wash edge-to-edge; content inset 12px; header tint matches body  
- [ ] Hero order Amount → Date|Time → Account (+ To on transfer)  
- [ ] Amount single-line title+value+calc; compact height matches Option A  
- [ ] Date/time icons same row as values; left-aligned; date not truncated  
- [ ] Body groups equal chrome; Remarks under category; Reconciled after SMS  
- [ ] No SMS block when no SMS  
- [ ] Add: Link transaction button; Tags Add chip; chevrons on selects  
- [ ] Detail: no chevrons / Add chips; Reconciled checkbox disabled or non-mutating as product rules  
- [ ] Long names wrap (no ellipsis on masters)  
- [ ] Footer Cancel/Delete/Save unchanged behaviour  

---

## Out of Scope

- Changing domain money rules, master scope, freemium limits, SMS parse, attachment caps  
- Redesigning ledger cards, Home, Analysis, Settings masters  
- Shipping the Prototypes settings entry as a permanent product feature (may remain until QA then delete)  
- Options B–E of the prototype gallery  
- New transaction fields  
- Online/sync  

---

## Further Notes

- Prototype path: `prototype/transaction-screens/OptionA.tsx` + `shared.tsx` + `sampleData.ts`.  
- Settings hub: Prototypes → Transaction screens (throwaway glue under `app/settings/prototypes*.tsx`).  
- After ship + QA, delete prototype folder and settings glue per `prototype/transaction-screens/README.md`.  
- Ticket: `.scratch/transaction-form-hero/issues/01-transaction-form-hero-layout.md` (single implementation ticket).  
- Supersedes layout order in IMPLEMENTATION §6a / ticket 05a where they conflict; update IMPLEMENTATION matrix after ship.

---

## Implementation Decisions — transfer of control

| Topic | Decision |
|-------|----------|
| One ticket | Entire visual restyle + detail parity in **one** agent-sized ticket with strict QA against Option A |
| Prefactor | Allowed only if zero visual change and unblocks clean form structure (e.g. extract pair chrome already used) |
| Risk | Form is large; implementers must not “cleanup” unrelated fields or restyle tokens app-wide |
