# 05a — Transaction form layout revamp + master quick-links (gears)

**PRD:** A4 follow-on · §§10.1–10.4b, 10.4a, 12.7, 12.9, 12.10, 28.0, 28.4–28.6 · moneyFlow §28 / tokens  
**Design refs:** `PRD/design-app.md` (form field patterns, soft footers, library-first) · `PRD/PRD.md` §28  
**As-built refs:** `docs/IMPLEMENTATION.md` §5.17–5.18 (txn routes), §6a (current form matrix — **this ticket replaces layout rows**), §6b (FieldLabel title→control gap SSOT)  
**Blocked by:** **05** — Transactions + balances + transfers *(implemented)*  
**Status:** done  
**Canonical:** **PRD v4.17** + owner UX lock (grill session 2026-07-31)  
**Scope rule:** **One form** for New + Edit (`TransactionForm`) — **DRY**. No New-only layout fork.

## Problem statement

Ticket **05** shipped working transaction CRUD, but the **Add/Edit transaction** form is cramped and inconsistent with how users want to enter data on a phone:

- Account/category icons are incomplete vs the rest of the app (type-default emoji missing on some labels).
- Side-by-side **Category | Subcategory** and **Amount | Date** squeeze long values (full dates hard to read).
- Horizontal padding wastes usable width.
- Type screen wash (`moneyFlow.*.screenTint`) is nearly invisible (especially expense red).
- Transfer account layout and labels are awkward; From/To should read as a pair without two competing editable “from” sources.
- Tags overflow-pill row is not the desired “button + selected chips” pattern.
- Users cannot jump to Settings masters mid-entry to add a category/payee/tag/etc., then return without losing the draft.

## What to build (demoable)

Revamp **New transaction** and **Edit transaction** so the form is denser, clearer, and faster for real entry — **without** changing save rules, T-ids, running balances, or storage schema.

1. **Layout Option A** (field order + type-specific boxes) per UI/UX lock below.  
2. **Stronger type wash** (expense clearly redder; income/transfer stepped up).  
3. **Master gears** on selected field titles → Settings manage lists; **Back** returns to the same form with **draft kept** and **lists reloaded**.  
4. **Footer chrome** matches **Account form** / app-wide soft Cancel · Delete · Save (not a custom transaction footer).  
5. Update **`docs/IMPLEMENTATION.md` §6a** (and §6b if FieldLabel/gear title pattern changes) so as-built matches shipped UI (PRD §0.1).

## User stories

1. As a user, I want account/category/mode/payee rows to show **icons the same way as the rest of the app**, so I recognize masters at a glance.  
2. As a user, I want the form to use **almost full screen width**, so fields are easier to tap and read.  
3. As a user, I want a **clear red/green/blue wash** by transaction type, so expense vs income vs transfer is obvious.  
4. As a user, I want **Category and Subcategory stacked in one seamless box**, so classification feels like one unit.  
5. As a user, I want **Amount and Date each full width**, so I can read the full date.  
6. As a user, I want **Payment mode and Payee side by side**, so optional masters stay compact.  
7. As a user, I want **Remarks above Tags**, with a **Choose tags** button and smaller selected chips, so tagging is deliberate and space-efficient.  
8. As a user on Transfer, I want **From · To** in the classification slot with From locked to the top Account, so I cannot desync “from”.  
9. As a user, I want a **gear on master field titles** to open the Settings list for that master, add items, press Back, and continue the same draft with new options available.  
10. As a user, I want **New and Edit** to behave the same, so I learn one form.

---

## UI / UX specification (owner-locked)

### Design system constraints (do not invent a second system)

| Source | Apply |
|--------|--------|
| **PRD §28.4–28.5** | `FieldLabel`, shared field chrome (TextField / AmountField / DateField / SelectField), soft footer wells Cancel `warning` · Delete `danger` · Save `success` |
| **PRD §28.0 / design-app** | Library-first; tokens in `ui/theme/tokens.ts`; Manrope; dark navy canvas |
| **design-app form patterns** | Labels via `FieldLabel`; no redundant section titles; footer one row equal-width pills |
| **IMPLEMENTATION §6b** | Title→control gap **only** from `FieldLabel` (`space[3]`); never parent `gap` between label and control |
| **AccountForm footer** | Match New account footer structure: transparent shelf, hairline top border, `BUTTON_HEIGHT` row, soft semantic buttons — **not** a custom opaque transaction-only footer |
| **Icons** | Same as rest of app (emoji in option/display labels via existing resolve helpers, e.g. account type-default). **No** custom side-well icon chrome just for this form |

### Screen density

| Rule | Value |
|------|--------|
| Form scroll horizontal inset | **`space[4]` (4px)** — near full-bleed; not 0 |
| Footer | **AccountForm-style** inset/chrome (not full-bleed) |
| Type wash | **`moneyFlow.*.screenTint` ~2–3× stronger** than current ~0.08 alpha — clearly visible wash, not a solid red/green/blue page |
| Disabled controls | **Clearly greyer** (subcategory before category; Transfer From mirror) — must read as disabled on the stronger wash |

### Field order (top → bottom)

1. **Account** (SelectField) — label always **Account** (including Transfer)  
2. **Type chips** — Expense | Income | Transfer — **fixed position** (do not move when type changes)  
3. **Shared seamless box** (see below) — type-dependent content  
4. **Amount** — full width  
5. **Date** — full width, **own line** (not beside amount)  
6. **Payment mode | Payee** — **side by side** (dynamic payee label per §10.4a)  
7. **Remarks**  
8. **Tags** — title + gear + **Choose tags** button + selected chips  
9. **Cashback %** — expense/income only  
10. Placeholders (Link to original / Reconciled) — unchanged stubs for **07**

### Shared seamless box (classification slot)

**Visual (Option A):** One outer card/border; two stacked controls; **no** mini-labels inside; **no** double-card look (not two fully independent field stacks with large gaps).

#### Expense / Income

| Element | Spec |
|---------|------|
| Title | **`Category · Subcategory`** (one `FieldLabel`; middle dot) |
| Row 1 empty placeholder | **Category** |
| Row 2 empty placeholder | **Subcategory** |
| Behaviour | Category required on save (existing rules). Subcategory optional; filtered by parent (§12.7). Clear subcategory when parent no longer matches. Subcategory **prominently disabled** when no category (and when no subs). |
| Gear | → Settings **Categories** list |

#### Transfer

| Element | Spec |
|---------|------|
| Title | **`From · To`** |
| Top Account field | Still shown **above** type chips; label **Account**; **only** editable source of outflow |
| Box row 1 **From** | **Disabled mirror** of top Account (same value/icon); not independently editable; updates when top Account changes |
| Box row 2 **To** | Editable; empty placeholder **To** |
| To picker | **Hide** the From account from options (cannot pick same account). Existing save rule still rejects From === To |
| Gear | → Settings **Accounts** list |

### Tags

| Rule | Spec |
|------|------|
| Title | **Tags** + gear |
| Button | Always visible: **Choose tags** |
| Empty masters | Button disabled (or equivalent) when no tags exist — honest empty state |
| Sheet | Multi-select all tags (existing sheet language OK); order = master `sort_order` |
| Selected chips | Shown **outside** under/near button |
| Chip interaction | **Display-only** — **no** tap-to-remove on the form; add/remove **only** via button → sheet |
| Chip size | **Smaller container padding**; **text size unchanged** |

### Master gears (title line only)

Small **settings gear** on the **right of the title line** for master pickers only.

| Title | Gear opens (manage **list**, not auto-create modal) |
|--------|------------------------------------------------------|
| Account | Settings → Accounts |
| Category · Subcategory | Settings → Categories |
| From · To | Settings → Accounts |
| Payment mode | Settings → Payment modes |
| Payee (dynamic label) | Settings → Payees |
| Tags | Settings → Tags |

**No gear** on: Amount, Date, Remarks, Cashback %, type chips, placeholders.

#### Navigation + draft integrity

| Rule | Spec |
|------|------|
| Open | `push` manage list on stack (same app navigation family as today) |
| Back | Returns to **the same New or Edit transaction screen** — not Home, not Settings root as the final stop |
| Draft | **All form values preserved** while away |
| Lists | **Reload masters** on focus/return so newly added category/payee/tag/account appears in pickers |
| Add flow | User uses **+** on the manage screen (existing CRUD). **No** create-on-type on the transaction form (PRD / ticket 05 rule) |

### Icons in pickers / closed fields

- Account options/display: same resolve path as account lists/cards (include **type-default** when account icon empty).  
- Category / subcategory / payment mode / payee: same emoji-in-label pattern as elsewhere — **no** custom icon wells on this screen.

### Product rules unchanged (do not regress)

- Field requiredness and type matrix §10.1–10.3  
- Dynamic payee labels §10.4a  
- Pure `buildTransactionInput` → storage; save honesty  
- Calculator on Amount; DateField library sheet  
- Transfer amount > 0; From ≠ To  
- T-ids, running balances, delete confirm (edit) — untouched  

---

## Implementation decisions

- **DRY:** All layout/gear/tint/tags behaviour lives in **`TransactionForm`** (and small shared helpers if needed, e.g. `FieldLabel` optional trailing action). Screens `transactions/new` and `transactions/[id]/edit` stay thin loaders.  
- **FieldLabel:** Prefer extending **`FieldLabel`** (or a thin wrapper) for optional trailing gear so title type + title→control gap stay SSOT (§6b). Gear must not break `space[3]` gap rule.  
- **Shared box:** Prefer one presentational pattern for Category·Subcategory and From·To (stacked selects in one chrome) rather than two one-off layouts.  
- **Tint:** Adjust `moneyFlow.*.screenTint` (and only if needed companion soft tokens) so **all** consumers of the wash stay coherent — if only the transaction form should get the stronger wash, document that in IMPLEMENTATION and keep token intent clear. Prefer single stronger tint app-wide if nothing else depends on the faint wash.  
- **Focus reload:** Use navigation focus / `useFocusEffect` (or equivalent) to reload masters when returning from gear destinations — do not require remounting the form and wiping state.  
- **Libraries first:** No new form framework. Reuse SelectField, DateField, AmountField, Button, WarningDialog, existing Settings manage routes.  
- **Tests:** Prefer pure tests for any new form-layout helpers; smoke checklist on device for layout + gear round-trip. Do not snapshot brittle pixel layouts unless already a project pattern.

## Suggested seams

```
ui/components/
  FieldLabel.tsx          # optional trailing action (gear) — keep gap SSOT
  TransactionForm.tsx     # layout Option A + type box + tags button mode
  MultiSelectPillRow.tsx  # or txn-specific tags block: button + display chips + sheet
  (optional) MasterPairBox / stacked selects chrome for Category·Sub + From·To
ui/theme/tokens.ts        # stronger moneyFlow screenTint if shared
app/transactions/*
  new.tsx / edit.tsx      # focus reload masters; Screen padding if form owns 4px inset
docs/IMPLEMENTATION.md    # §6a matrix + gear map + density notes
```

## Acceptance criteria

### Layout & density

- [ ] New and Edit transaction share **one** form implementation (no layout fork)  
- [ ] Field order matches **UI/UX specification** (Account → type chips → shared box → Amount → Date → mode|payee → Remarks → Tags → Cashback → placeholders)  
- [ ] Form horizontal inset ≈ **4px**; fields feel near full-width  
- [ ] Footer matches **AccountForm** soft Cancel · Delete · Save pattern  
- [ ] Expense/income/transfer **screen tint clearly visible** (~2–3× prior strength); expense reads redder  
- [ ] Amount and Date are **full width on separate rows**  
- [ ] Payment mode and Payee are **side by side**  
- [ ] Remarks is **above** Tags; Cashback remains after Tags (expense/income)

### Shared box

- [ ] Expense/Income: one box titled **Category · Subcategory**; stacked controls; placeholders **Category** / **Subcategory**  
- [ ] Subcategory disabled state is **obviously** greyed when no category  
- [ ] Transfer: box titled **From · To**; From is **disabled mirror** of top Account; To editable  
- [ ] Top field on Transfer is labeled **Account** (not a second competing “From account” editor)  
- [ ] To picker **excludes** the From account  
- [ ] Type chips **do not change position** when switching Expense / Income / Transfer  

### Icons & masters display

- [ ] Account/category/subcategory/mode/payee labels show icons **consistent with the rest of the app** (including account type-default when empty)  
- [ ] No custom side-well icon chrome invented for this form  

### Tags

- [ ] **Choose tags** button always available when tags exist  
- [ ] Selected tags shown as chips; **smaller padding**, **same text size**  
- [ ] Chips are **display-only** (no toggle on chip tap); selection only via sheet  
- [ ] Tag order follows master **`sort_order`**  

### Gears

- [ ] Gear appears on title line only for: Account, Category · Subcategory, From · To, Payment mode, Payee, Tags  
- [ ] No gear on Amount, Date, Remarks, Cashback, type chips, placeholders  
- [ ] Each gear opens the correct **Settings manage list** (see table)  
- [ ] Gear opens list root (user uses **+** to add) — not a special create-only deep link unless already supported without new product surface  
- [ ] After Back: user is on the **same** New/Edit transaction; **draft values preserved**; **master lists reloaded** with new items  

### Non-regression & docs

- [ ] Save/validation/T-id/balance/calculator/DateField behaviour from ticket **05** unchanged  
- [ ] `npm test` and `npm run typecheck` pass  
- [ ] `docs/IMPLEMENTATION.md` §6a (and related) updated to the new layout + gear map  
- [ ] FieldLabel title→control gap remains SSOT (§6b)  

## Out of scope

- Refund link search / reverse list / reconcile complete (**07**)  
- Home period stats (**08**)  
- Master Global/Account-wise scope (**06**)  
- Create-on-type masters from the form  
- Redesign of Settings manage screens themselves (only navigation targets)  
- Changing storage schema or money domain rules  

## Testing / device smoke

1. New expense: fill all fields; date fully readable; tint red enough; save OK.  
2. Switch type chips: chips stay put; box swaps Category·Sub ↔ From·To; values clear per existing type-change rules.  
3. Transfer: change top Account → From mirror updates; To list omits From; save dual-ledger still works.  
4. Gear → add category → Back → draft intact → new category in picker → save.  
5. Tags: Choose tags multi-select; chips display-only; smaller chips.  
6. Edit transaction: same layout + gear reload path.  
7. Footer looks like New account (soft wells, equal width).

## Handoff

Implement **05a** per this ticket’s **UI/UX specification** and acceptance criteria.  
Canonical product still **PRD v4.17**; chrome **§28** + **design-app** form patterns; as-built **IMPLEMENTATION.md** must match after ship.  
Prefer extend `FieldLabel` + `TransactionForm` over a parallel form system.
