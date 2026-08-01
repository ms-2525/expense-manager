# UI decisions (must match PRD §28)

**Canonical source:** `PRD/PRD.md` **§28** (and §6.4, §9, §11, §12).  
If anything conflicts, **PRD wins**.  
**Aligned with PRD v4.18.**

---

## How to use this file

1. **Global rules live in PRD §28.0–28.7** — tokens, AppHeader, tab bar, buttons, fields, manage-list rows, Settings accents, WarningDialog.  
2. **Do not re-invent** chrome per screen. Per-screen notes below are **deltas only**.  
3. **Library-first** (PRD §5.8 / §19.1): prefer existing packages; compare candidates; pick the best fit — no custom drag/calendar/Excel engines.  
4. **Deep modules** (codebase-design / PRD §6.4): UI calls `domain/*` and `storage/local`; no money/master rules inline in screens.  
5. Code: `ui/theme/tokens.ts`, `ui/branding.ts`, `ui/components/*`, `ui/emoji/*`.

---

## Font & tokens

- **Manrope** only.  
- Canvas `#000814`; primary `#1c6cff`; money + green / − soft red.  
- Income/expense washes: `moneyFlow` (same green/red family).  
- Copilot section accents: blue / orange / green / pink (`settingsSectionAccents`).  
- **Footer buttons (soft wells):** Save = soft green well + green label; Cancel = soft amber + amber label; Delete = soft rose + rose label. **Not** neon solid fills (`btnSuccess*` / `btnWarning*` / `btnDanger*`).  
- Marketing extract: `PRD/design-app.md` (inspiration + Phase A overrides).

---

## Libraries (owner preference)

| Use case | Prefer | Notes |
|----------|--------|--------|
| Drag reorder | `react-native-sortables` | Manage lists; not a homebrew gesture stack |
| Date calendar | `react-native-ui-datepicker` | Themed sheet; system dialog was too limited |
| Domain dates | `date-fns` | One date lib for product math (PRD §6.2) |
| Forms / Excel | Zod, ExcelJS | No hand-rolled parsers |
| Keyboard forms | `react-native-keyboard-aware-scroll-view` | Focused fields above keyboard |

If another library fits Android + Expo + theme better, **switch** after a short comparison — do not reinvent.

---

## Global chrome (every screen)

| Element | Rule |
|---------|------|
| App name | `Expense Manager` (`APP_NAME`) as **AppHeader eyebrow** — same spacing as old “Your money”; all tab headers same height |
| Tab bar | **Home · Settings** only; no Accounts tab; CC Tracker later |
| Stack | Title = screen name; body reuses Screen + form patterns |
| Manage lists | `ManageListToolbar` (Sort A→Z/Z→A rings + Add); `ManageSortableList`; card border 1.5; **› ☰** top-right; create/edit via `MasterEditorModal` on `CenteredOverlay` |
| Buttons | Soft semantic Cancel / Save / Delete (hue wells, not neon solids); same-row CRUD footers |
| Confirms / notices | **`WarningDialog`** + **`useNoticeDialog`** when impact is quantified or validation fails; multi-step delete = parent swaps copy |
| Money / dates | Profile formats; ISO storage |
| DateField sheet | Cancel · **Select date** · **Today**; day-tap commits; Today jumps month only; pill border on **inner View** |
| Icons | **Unified emoji** — `EmojiIconField` (type/paste + 30 picks + red ×); normalize via `ui/emoji/masterEmoji` |

---

## Home

- Header: Overview + search icon (stub until txs).  
- Period control (local state until ticket 08); summary widgets (liquid / cards / all / period income stub).  
- Account cards: order = `accounts.sort_order`; type + name + balance + I/E/T (stats zero until txs).  
- Manage → `/settings/accounts`.

---

## Settings root

- Groups: **Data** (blue), **Display** (orange), **Masters** (green), **Coming soon** (pink).  
- Masters tiles (**shipped**): Accounts, Account types, Categories, Payment modes, Tags, Payees.  
- Subcategories: **not** a root tile — open from Categories.  
- Tile = icon · title · summary · chevron. No expanded pickers on root.

---

## Settings → Account types

- Manage-list chrome (global).  
- Row: name + System/Custom · Card.  
- Modal: name + credit-card **Toggle**.  
- Footer soft Cancel · Delete · Save; Delete → WarningDialog.

---

## Settings → Accounts (Masters)

- Manage-list chrome **same as account types**.  
- **Flat** list (not grouped) so sort is global.  
- Card: type (uppercase) · name (larger) · Start/Opening · Last txn/Current full width.  
- Order drives Home.

---

## Settings → other masters (shipped)

- Same manage-list chrome + soft footers + WarningDialog cascades.  
- **Categories:** kind filter; Others protected; emoji; navigate to subcategories.  
- **Subcategories:** grouped by parent category boxes; drag within parent; + per box; emoji on subs.  
- **Payment modes / Payees:** name + emoji.  
- **Tags:** name only.  
- Seeds: `storage/local/masterSeeds.ts` with **emoji** (§27.16).

---

## New / Edit account

- Stack title only.  
- Type: **SelectField** (sheet + CC ✓), not pills.  
- Date: weekday in field (` · Mon`); calendar sheet as global DateField rules.  
- Icon: **`EmojiIconField`** (same as masters).  
- Keyboard-aware form scroll.  
- Footer row: **Cancel** · **Delete** (edit only, two warnings §9.4 via WarningDialog) · **Save** — soft semantic variants.

---

## Display prefs

- Date / amount formats on **detail** screens only.
- Shared **`DisplayFormatPicker`**: live preview + original radio list; Display **orange** accent (preview / selected row / radio).

---

## Overflow pills

- Still for **tags** (and similar multi-select) on transaction forms later.  
- Account type form uses **SelectField**.

---

## List order (§12.9)

- A→Z / Z→A one-shot + drag; all pickers use `sort_order`.  
- **A→Z path (app-wide):** `planAlphabeticalListOrder` → paint immediately → same dense `reorder` as drag (`buildDenseSortOrderUpdate`). Do not wait on SQLite before showing sorted rows.  
- Partitions: categories filter **All** by kind; subcategories by parent.  
- Dense rewrite via `buildDenseSortOrderUpdate` (shared for all ordered tables).  
- Subcategories: order **within parent only**.

---

## Amount entry

- **Today:** `AmountField` inline (grouped keyboard).  
- **Product rule:** tap amount → calculator; green tick / red cross; signed finals OK (§9.2c / §28.6) — ship before transaction forms.

---

## Transactions / ledger (target)

- Unchanged product rules; density ≥10 cards; type tints (`moneyFlow`); emoji icons once.

---

## Module depth (short)

| Layer | Rule |
|-------|------|
| `domain/*` | Pure rules; no SQLite/UI |
| `storage/local` | Cascades, Zod at write, reorder SQL |
| `app/**` | Thin composition only |
| Fake ports | Not until Online needs a second adapter (PRD §6.4) |
