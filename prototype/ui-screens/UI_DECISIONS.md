# UI decisions from prototype (must match PRD §28)

**Canonical source for implementers:** `PRD/PRD.md` **§28** (and §9.2a–b, §10.4a–b, §10.12, §11, §12).  
This file is a short working mirror so the prototype folder stays self-explanatory. If anything conflicts, **PRD wins**.  
**Aligned with PRD v4.11** (accounts form chrome, display prefs, payment grace, account types CRUD, overflow pills, list order §12.9, amount calculator §9.2c / §28.12, Settings IA §12.10 / §28.13, category-specific subcategories §12.7).

## Font
- **Manrope** for all app UI (not Jokker/Matter from marketing extract).

## Tokens
- Source of truth in app: `ui/theme/tokens.ts`.  
- Background `#000814`; primary `#1c6cff`; money + green / − soft red.  
- Marketing extract: `PRD/design-app.md` (inspiration only + Phase A override section).

## Home
- Search affordance (payee, remarks, T-id, etc.) — compact **search icon** where chrome is tight.
- Period control = **dropdown** (not chips).
- Each **account card** shows for selected period:
  - Balance (green if +, soft red if −; no “owed” word)
  - Income amount + **txn count**
  - Expense amount + **txn count**
  - Transfer amount + **txn count**
- Account leading glyph: stored **emoji** or type default when empty.

## Display preferences (profile)
- **Date display format:** `DD-MM-YYYY` | `DD-MMM-YYYY` | `YYYY-MM-DD` | `MM-DD-YYYY` (default DD-MM-YYYY). Storage always ISO `YYYY-MM-DD`.
- **Amount display format:** `indian` | `western` | `integer` (default indian). Storage always integer minor units.

## Add / edit account (§28.7–28.8)
- Stack header title only — **no** second in-body page title.
- Field labels: `NAME (helper)` on one line via `FieldLabel` — helpers not on a second line.
- No redundant section “Opening” above “Opening balance”.
- **Date + Icon** share side-well chrome:
  - Height 52; left tinted well; **blue accent on right edge of well**; text fills remainder.
  - Calendar icon centered, size 24; emoji well matches.
- **Type:** user-managed list; overflow pills A→Z + **…** (§28.10); blank/None allowed.
- Card-kind only: Credit limit; **Billing cycle day** + statement-period helper; **Payment grace period** (days after statement, e.g. 18–20) + due-date example — **not** payment due day-of-month.
- Footer: Cancel = **red solid pill + white text**; Save = **green solid pill + white text**; equal horizontal gutters; compact height.

## Overflow pills (§28.10) — types & tags
- Order = saved **`sort_order`** from list Settings (not permanent A→Z).
- Show as many as fit; trailing **…** opens full list (includes already-visible options).
- Account type = single-select; tags = multi-select.

## List order (§12.9 / §28.11) — all pick lists
- Lists: account types, accounts, categories, subcategories, payment modes, tags, payees.
- Manage screen: **A→Z** and **Z→A** one-shot buttons; **drag-and-drop** rearrange.
- Every picker in the app uses that saved order.

## Amount calculator (§9.2c / §28.12)
- Tap any **AmountField** (txn amount, opening/outstanding, credit limit) → calculator screen/modal.
- Keys: digits, decimal (if not integer mode), **+ − × ÷**, clear, backspace, **±**, optional `=`.
- Live result; **negative finals allowed**.
- **Green tick** = commit result into the field and close.
- **Red cross** (and hardware back) = discard; field unchanged.
- Math is decimal-safe in `domain/money`; form Save still enforces type rules (e.g. transfer > 0).

## Settings root (§12.10 / §28.13)
- **Clean hub:** section **groups** → **tiles** (title + current value + chevron).
- Change a setting only **after opening** the tile (detail screen).
- **Forbidden on root:** expanded date/amount format radios, full master lists, multi-option dumps.
- Masters / account types / scope / PIN / delete = more tiles under their groups when those features ship.

## Subcategories (§12.7)
- **Category-specific** — each sub has one parent category.
- Manage under parent; picker shows only children of selected category.
- Others: no subcategories. Category change clears mismatched subcategory.

## Add transaction
- **Account** above Income / Expense / Transfer type control.
- Category + subcategory side by side (hidden/disabled for transfer).
- Date: profile display format + weekday helper; storage ISO.
- Tags as pills; remarks large box.
- **Subtle full-screen background tint** by type (expense soft red, income soft green, transfer soft blue).
- **Masters show icons**: account, category, subcategory, payment mode, payee/payer.
- Icon **once** (leading) — not duplicated in option text.
- **Link to original** immediately **before** “Matched to statement”.

### Dynamic label rule (`payee_payer` field)
| Type | Label |
|------|--------|
| Expense | **Payee / Merchant** |
| Income | **Payer / Source** |
| Transfer | **Payee / Payer (Optional)** |

### Linking (refund)
- Optional **Link to original** on child; search overlay; max one linked original per child; many children → one original.
- **Original detail:** reverse section **Linked transactions** (PRD §10.8.1); omit when empty; not required on ledger list.

## Transactions list (ledger)
- Day headers: date + **weekday**.
- **Search icon** next to settings (not full-width search bar). Compact filters.
- Density: **≥10 cards** visible in list viewport.
- Leading icon: **subcategory if set, else category**; transfer → transfer icon.
- Row1: Category · Subcategory (highlight) | T-id top right  
- Row2: Payment mode · Payee (**muted**) | Amount  
- Row3: Notes 1 line | tag + running bal  
- Card tint + tags by type.
