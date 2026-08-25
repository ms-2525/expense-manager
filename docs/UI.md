# Where'd my money go (WM$G) — UI / UX style guide (as-built)

**Purpose:** Describe how the **shipped app** looks and behaves so implementers match existing chrome.  
**Authority:** If this file, PRD §28, or a prototype disagree with code → **code wins**.  
**Canonical tokens:** `ui/theme/tokens.ts` (mirrored in Tailwind).  
**Canonical components:** `ui/components/*`, `ui/masters/*`, plus feature folders `ui/sms/*`, `ui/recurring/*`, `ui/analysis/*`, `ui/cards/*`, `ui/attachments/*`, `ui/accounts/*`.  
**Inventory of screens / behaviour:** `docs/IMPLEMENTATION.md` (what exists; not a second design system).  
**Last synced from code:** **2026-08-20** (every `Button` is the Create-backup Cancel chip: navy surface + hue border, no solid fill)

---

## 0. How to implement UI in this repo

1. Open a **sibling shipped screen** and copy structure (Settings row, manage list, form, ledger card, Excel hub card, Cards cycle, Analysis report).  
2. Import colors / type / space / radii / `iconSize` from `@/ui/theme/tokens` — do **not** invent hex values or magic glyph sizes.  
3. Reuse primitives below — do **not** create parallel buttons, fields, dialogs, empty cards, or Settings rows.  
4. Prototypes (`prototype/**`) = **product flow and content only** — **not** a license to restyle. Match tokens + shipped components.  
5. Marketing extract `PRD/PRD.md` §31 = inspiration; Phase A does **not** use Jokker/Matter or 112px heroes.  
6. Prefer **libraries** for gestures, pickers, calendars, zip/image/PDF (see §13) — do not hand-roll engines when a maintained package fits.  
7. Change **only what the feature needs**. Do not drive-by restyle unrelated screens.

---

## 1. Brand & product chrome

| Item | Value / rule |
|------|----------------|
| App name | `Where'd my money go (WM$G)` (`APP_NAME`). Short mark **WM$G** (`APP_SHORT_NAME`) for SMS permission copy, Excel creator / template title, and full-backup file prefix. `ui/branding` re-exports `domain/branding`. |
| Tab headers | `AppHeader`: **eyebrow** = `APP_NAME`, **title** = screen name (Overview, Transactions, Analysis, Cards, Settings). Drill-ins with `onBack` hide the eyebrow (same as native stack). |
| Stack screens | Native stack title = screen name; system back; optional **headerRight**. Excel **Download template** is the only labeled header chip. Everything else is a `HeaderIconButton` ring. |
| Visible tabs | **Home · Transactions · Analysis · Cards · Settings** (`FloatingTabBar`). Do not show Accounts as a tab. |
| Mood | Dark finance · deep navy canvas · calm soft wells · one action blue |

Header title has equal side gaps (`layout.headerTitleSideGap` = 5) so the title shrinks between back and trailing actions.

---

## 2. Color theme (from `tokens.ts`)

### 2.1 Canvas & surfaces

| Token | Hex / value | Use |
|-------|-------------|-----|
| `colors.background` | `#000814` | Base canvas |
| `colors.backgroundElevated` | `#041028` | Gradient top / elevated navy |
| `colors.surface` | `#0a1f3d` | Panels, sheet search bg |
| `colors.surfaceAlt` | `#081b36` | Alt surface |
| `colors.surfaceHighlight` | `#0f2a52` | Highlighted surface |
| `screenCanvasGradient` | `#041028` → `#000814` → `#00050d` | Full-screen wash on `Screen` (vertical, locations 0 / 0.28 / 1) |

Do **not** add strong radial page glows or light themes.

### 2.2 Text

| Token | Hex | Use |
|-------|-----|-----|
| `textPrimary` | `#f0f4fa` | Titles, primary values |
| `textSoft` | `#c5d0e0` | Subtitles / secondary body |
| `textMuted` | `#7f8ba4` | Placeholders, captions, transfer solid |
| `textSecondary` | `#6d82a0` | Lower emphasis |

### 2.3 Action & strokes

| Token | Value | Use |
|-------|-------|-----|
| `primary` | `#1c6cff` | Primary CTA fill, links, glow/ring accents |
| `primaryBright` | `#1c6cff` | **Same hex** as `primary`. Analysis still *names* `primaryBright`; it is not a second blue. Do not invent a lighter everyday blue. |
| `primarySoft` | `rgba(28, 108, 255, 0.18)` | Soft wells (incl. `ViewOnlyHintStrip`) |
| `primaryGlow` | `rgba(28, 108, 255, 0.35)` | Glow |
| `stroke` | `rgba(255,255,255,0.07)` | Hairlines |
| `strokeStrong` | `rgba(255,255,255,0.12)` | Stronger edges |
| `fieldBorder` | `rgba(255,255,255,0.26)` | Form field outlines (brighter than stroke) |
| `reconciledMark` | `#157a3d` | Reconciled tick fill (Home last-txn + ledger kind row) |

Android tray accent `#00B4FF` is **OS tint** (SMS + card reminders), not in-app chrome.

### 2.4 Money polarity (one scheme app-wide)

| Token | Hex | Meaning |
|-------|-----|---------|
| `moneyPositive` | `#3dde7a` | + amounts, income |
| `moneyNegative` | `#ff7a8a` | − amounts, expense |
| `moneyNeutral` | `#f0f4fa` | Neutral amounts |

Stock balances (Home cards, Home Balance·Outstanding·Net, ledger header, month closing, Settings Opening/Current) use an explicit **`+/−`** (`stockBalanceAmountDisplay` / `MoneyText` `signed`). Credit-card debt **flips** for display (`accountBalanceDisplayMinor`) so outstanding is minus / red.

**Investment is not a fourth money colour for amounts.** Amounts stay green/red. Investment **chrome** (kind tag, category badge, Inv pill, Home INV well) uses `accentOrange` `#f68002` so it does not sit with lifestyle expense red.

**Transaction type washes** (`moneyFlow`) tint the form / detail canvas (footer stays solid navy):

| Kind | Solid | Soft / border | Screen tint |
|------|-------|---------------|-------------|
| Income | green | success soft | `rgba(61,222,122,0.18)` |
| Expense | soft red | danger soft | `rgba(255,122,138,0.22)` (stronger) |
| Transfer | muted slate | grey soft | `rgba(127,139,164,0.16)` |
| Investment (kind only) | orange | orange soft | ledger/card wash `rgba(246,128,2,0.45)` border — stored type stays expense |

### 2.5 Soft semantic footer wells vs Button chips

**Never** neon solid Cancel/Save/Delete fills on the dark canvas.

`Button` chips (and SMS Soft/Hard tiles) sit on `surface` with a hue **border + label** (`btnPrimaryBorder` / `btnSuccessBorder` / `btnDangerBorder`). They do **not** use the Bg wells as a fill.

FormFooter uses the **same Button chips** as Settings / dialogs (navy surface + hue ring + hue label). Do **not** fill those actions with the Bg wells.

Caution strips still use the Bg wells:

| Role | Bg | Border | Label |
|------|-----|--------|-------|
| Success strip | `btnSuccessBg` | `btnSuccessBorder` | `#6bcf8e` (`btnSuccessLabel`) |
| Warning strip | `btnWarningBg` | `btnWarningBorder` | `#c9ad55` (`btnWarningLabel`) |
| Danger strip | `btnDangerBg` | `btnDangerBorder` | `#e88996` (`btnDangerLabel`) |

Everyday warning / danger **strips** (SMS date-far caution, card partial-pay date, restore banner) use these wells — not gold, Material yellow, pastel chips, or a second red.

Dialog: `dialogBackdrop` `rgba(0,8,20,0.72)`; accent bars `dialogAccentWarning` / `dialogAccentDanger`.

### 2.6 Settings group accents

Token object is `settingsSectionAccents`. The **pink** key is still named `soon` in code; the **on-screen group is Security**.

| Group (on screen) | Token key | Solid | Soft | Shipped tiles |
|-------|-----------|-------|------|----------------|
| Data | `data` | `#1c6cff` | blue soft | Storage mode, Backup & Restore |
| Display | `display` | `#f68002` | orange soft | Currency, Date & time, Amount format, FY |
| Masters | `masters` | `#00cc4b` | green soft | Scope, Accounts, types, categories, modes, tags, payees, cashback |
| Intelligence | `intelligence` | `#c084fc` | purple soft | **Recurring** (all platforms); **SMS Helper** (Android only) |
| **Security** | `soon` | `#ff33aa` | pink soft | **App PIN** (shipped — not a “coming soon” label) |

Also: `accentRed` `#ff4433` for rare accents; `accentPurple` `#c084fc` for last-txn hints and running-balance captions.

### 2.7 Switch (`Toggle`)

Use token keys — do not hardcode old hex from memory.

| State | Track | Track border | Thumb | Thumb border | Glyph |
|-------|-------|--------------|-------|--------------|-------|
| Off | `switchTrackOff` `#1c2a42` | `switchTrackBorderOff` | `switchThumbOff` `#dce3ed` | `switchThumbBorderOff` | `switchGlyphOff` `#5c6d86` (−) |
| On | `switchTrackOn` `#4a8ae8` | `switchTrackBorderOn` | `switchThumbOn` `#ffffff` | `switchThumbBorderOn` | `switchGlyphOn` `#1c6cff` (✓) |

The off knob is the **light** grey so it reads on the dark track. Do **not** restore `#9aacbf`.

Animated via Reanimated in `ui/components/Toggle.tsx` (track 50×30, thumb 24, − / ✓ drawn in-component — not Ionicons).

### 2.8 Card gradients (`GradientSurface` + `expo-linear-gradient`)

| Variant | Use |
|---------|-----|
| `custom` | User masters, accounts, Excel action cards, default rows (navy diagonal + blue edge) |
| `system` | System rows (Others, system types) — cooler slate |
| `surface` | Settings group shells |

Direction ≈ top-left → bottom-right (`cardGradients` in tokens).

**Cards tab cycle shells** (`ui/cards/cardsStatusChrome.ts`) reuse official hues: open **blue**, unpaid **red**, paid **green**. Do not invent a fourth cycle palette.

---

## 3. Typography

**Font family:** Manrope only (`fonts.regular` … `extrabold` = 400–800).

OEM / Samsung “font scale” is **locked off** (`plugins/withLockFontScale.js` + RN patch) so these px sizes match across phones. Do not re-enable `allowFontScaling` globally without product approval.

### 3.1 Size scale (`fontSize`)

| Key | px | Typical use |
|-----|-----|-------------|
| `xs` | 10 | Tab labels |
| `2xs` | 11 | Micro |
| `sm` | 12 | Captions, subtext, bracket hints |
| `md` | 13 | Dense secondary |
| `base` / `fieldLabel` | 14 | Field titles (`FieldLabel`) |
| `body` | 15 | Primary body / title-above-subtext |
| `input` / `lg` | 16 | Form values / strong body |
| `title` | 17 | Empty-state titles; hero date/time/account |
| `xl` | 18 | Section / nav |
| `2xl` | 20 | Emphasis titles / Excel counts |
| `3xl` | 22 | Large money (`MoneyText` lg) / Excel success title |
| `4xl` | 24 | Form amount on Add transaction |
| `5xl` | 28 | Onboarding hero / calculator result / Excel ✓ |
| `emoji` | 24 | All emoji glyphs (lists, wells, picks, Excel drop) |

### 3.2 Icon glyph sizes (`iconSize`)

| Key | px | Use |
|-----|-----|-----|
| `header` | 22 | Header rings (Add / Search / Back / SMS / notes / reminder) + period steppers |
| `chevron` | 18 | › / ▼ on cards, settings, Excel, forms |
| `empty` | 28 | Empty-state + Excel / backup action wells |
| `close` | 18 | Search / filter / Excel file / chip / field-clear X |
| `calendar` / `fieldAffordance` | 24 | Date/Time wells |
| `calculator` | 22 | Amount affordance |
| `tags` | 22 | Tags well |

**Exceptions (do not “fix” to header 22):** tab-bar glyphs are **20** (`FloatingTabBar`). Ledger **source** markers (SMS / recurring / excel_import) are `TRANSACTION_SOURCE_ICON_SIZE` **15** (`transactionSourceIcon.ts`). Cash-flow calendar month-arrow wells stay **36×36** (not `HeaderIconButton`).

### 3.3 Shared text recipes

| Recipe | Spec |
|--------|------|
| `textStyles.subtext` | regular · 12 · `textSoft` |
| `textStyles.titleAboveSubtext` | semibold · 15 · `textPrimary` (always subtext **+ 3**) |
| `textStyles.runningBalance` | medium · 12 · `accentPurple` · right-aligned — ledger card + transaction detail (not polarity green/red) |

Use `<Subtext>` / `<TitleAboveSubtext>` or these tokens — do not invent a third pair.

### 3.4 Form value type

`fieldValueTypography`: Manrope **Medium** · `fontSize.input` (16) · `textPrimary`.  
Muted / adornment variants in `ui/components/fieldStyles.ts`.  
Add-transaction amount hero is `fontSize['4xl']` (24). Calculator result is `fontSize['5xl']` (28) — same as Settings format preview. Do not invent 25 / 40.

---

## 4. Spacing, radius, layout

| System | Rule |
|--------|------|
| `space` | 4px grid (0,2,3,4,**5**,6,8,10,12,14,16,20,22,24,32,36,40,44,48,52,72) |
| `radii.card` | 18 (cards, Excel heroes) |
| `radii.md` | 14 (fields) |
| `radii.sm` | 12 (compact wells, Excel interiors, SMS keyword + / reset) |
| `radii.pill` | 9999 (circles / chips) |
| Horizontal inset | `layout.screenHorizontalPadding` = **12** (all screens) |
| Extra bottom | `layout.extraBottomPadding` = **5** above gesture (plus safe area math in tab bar / form footer) |
| Header title gap | `layout.headerTitleSideGap` = **5** |
| Field height | **52** (`space[52]`) |
| Button height | **48** (`BUTTON_HEIGHT`). `Button` `compact` = 24 (`COMPACT_BUTTON_HEIGHT`) — SMS inbox + catch-up row actions. Soft/Hard refresh uses `SmsHelperAction` (2-line wrapping tile), not that half-height |
| Form footer chips | **48** (`FORM_FOOTER_DOCK_HEIGHT` = `BUTTON_HEIGHT`) |
| Floating tab bar | **50** outer (`FLOATING_TAB_BAR_HEIGHT`); face **48** + 1.5 rim |
| Field affordance well | width **42** |
| Field input pad | `layout.fieldInputPaddingHorizontal` = 10 |

Bleed lists (`LedgerDaySectionList` `bleedHorizontal`) use **negative** 12px so transaction cards go edge-to-edge. Empty chrome on those lists **must** wrap in `LedgerDaySectionListEmpty` so the empty card sits back on the 12px inset.

---

## 5. Shell & navigation

### 5.1 `Screen`

- Full-bleed canvas gradient + safe area.  
- `scroll` → `KeyboardAwareScroll` (library).  
- Default edges include bottom; forms often omit bottom so `FormFooter` owns safe area.  
- `removeClippedSubviews` forced **false** on app scrolls (Fabric safety).

### 5.2 Tab bar (`FloatingTabBar`)

**Visible tabs:** Home · Transactions · Analysis · Cards · Settings.

- Floating near-black pills (`#0b0d12` — tab-bar local, not a token) with a thin light rim; active = filled icon + brighter rim.  
- Labels `fontSize.xs` (10). Icons **20**.  
- Scroll padding: `useTabBarScrollPadding()` on tab root lists.  
- Do **not** show Accounts as a tab (Settings → Masters → Accounts).  
- Do **not** add a sixth tab without product lock.

### 5.3 Stack / overlays

- Modals via `CenteredOverlay` → `OverlayPortal` → app-root `OverlayHost` (never nest under KASV).  
- `AmountCalculator`, link search, filter sheet, master editor, PIN lock, SMS / catch-up dialogs — same portal family.  
- Pressables: prefer `AppPressable` over raw `Pressable` for consistent press opacity.  
- Android: `softwareKeyboardLayoutMode: "resize"`.  
- App stays portrait except the Analysis cash-flow calendar wide view (see §12).

---

## 6. Buttons & form footers

### 6.1 `Button` variants

**One chip** for every `Button` (the Create-backup **Cancel** look): navy `surface` + 1.5 border + hue label. **Never a solid fill.** Colour still matches the action (`confirmPaint`). Popup and screen use the same chip.

| Variant | Border / label | As-built use |
|---------|----------------|----------------|
| `secondary` | Blue ring + muted label | Page **Cancel** / Back / Change PIN / Edit |
| `primary` | Same blue ring + brighter blue label | Main CTA / popup stay (Choose file, Done, Try again, Keep editing, OK, Turn on PIN) |
| `success` | Green ring + green label | **Go** — Create & share, Export & share, Backup & share, Confirm import, Save, Accept, Grant, Relearn, Soft refresh |
| `warning` | Amber ring + amber label | SMS **Dismiss**, Open settings, sheet Cancel, catch-up row Cancel |
| `danger` | Rose ring + rose label | **Destroy** — Replace all data, Turn off PIN, Clear, Delete, Discard, Cancel all, Hard refresh |
| `ghost` / `light` | Transparent / white | Date **Today** (`light`) |

Stay / dismiss on a popup is `primary`. Settings page **Cancel** is `secondary`. SMS **Dismiss** stays `warning` (reversible).

**Not the `Button` pill (do not restyle into a second kit):**

- `SmsHelperAction` — 2-line Soft / Hard tiles; same surface chip + success / danger rings.
- `HeaderIconButton` — circular rings. Excel **Download template** stays the labeled header chip.
- `EmptyState` / `LoadErrorState` CTAs — `primary` chip.

Height always **48** except `Button` `compact` (SMS inbox + catch-up rows) and `SmsHelperAction` (Soft/Hard). Never size a colored pill with bare `flex:1` on Pressable (Android Yoga collapse).

### 6.2 Full-screen form footer (`FormFooter` / `formFooterStyles`)

Three `Button` chips: **Cancel** (`secondary`) · **Delete** (`danger`, edit only) · **Save** (`success`). Same navy chip + hue ring as Settings / dialogs. Equal width on View slots — never `flex: 1` on Button.

Used by `AccountForm`, `TransactionForm`, recurring template form, account notes, Budget editor. Prefer this over a second footer kit on create/edit stacks.

Footer **Cancel** uses the same leave guard as Back (`UnsavedChangesDialog`).

### 6.3 Stack header action (hub pattern)

Circular header actions: `HeaderIconButton` (40px ring, press 0.88, optional badge). Add is always the **outline** plus (`add-outline`) — Home, Transactions, ledger, Recurring, and Settings manage toolbar. Never solid `add` on a header ring.

SMS / catch-up / notes / card reminder / search use that ring — do not copy a second one. Months-hub Recent is a dashed **Recent Transactions** field under the FY period bar, not a header ring.

- Cards **card detail** (all statements) uses the same notes ring as the ledger (`AccountNotesIconButton`).  
- SMS inbox search is the same icon + **Search…** well as Settings masters (`ManageListSearchField`).  
- Compact labeled header chip (Excel only): soft primary well + official action-blue label. Do not invent a second labeled header CTA.

---

## 7. Form fields (shared chrome)

All share `fieldStyles.shell` / `shellAffordance`:

- minHeight **52**, radius **14**, bg `rgba(0,8,20,0.45)`, border **1.5** × `fieldBorder`  
- Label via `FieldLabel` (14) — gap label→control = FieldLabel margin only (`space[3]`)  
- Optional gear → Settings manage deep-link; Back returns to the same draft. If Manage was opened from an **open** sheet, that sheet reopens (`useReopenSheetAfterManageGear`).

| Component | Behavior |
|-----------|----------|
| `TextField` | Typed text (incl. large multiline Remarks) |
| `AmountField` | Tap → full-screen `AmountCalculator` (not system keyboard) |
| `AmountCalculator` | Digits, ops, ±, ✓ commit / ✕ discard; ÷0 blocks confirm |
| `DateField` | Type in display format **or** calendar sheet (`react-native-ui-datepicker`); ISO storage; optional weekday |
| `TimeField` | Side clock well; sheet type box + fling wheels (hours/minutes loop past 00/59; AM/PM does not) |
| `SelectField` | Bottom sheet; optional None; search when many; badges (e.g. CC); optional type **section headers** when Group accounts by type is on |
| `DisplayFormatPicker` | Settings format pickers (date/amount) |
| `Toggle` | Soft blue on-track (tokenized; §2.7) |
| `EmojiIconField` | One grapheme; quick picks; red × |
| `MultiSelectPillRow` | Tags: +Choose + chips; order = `sort_order`. **Transaction + Recurring** — do not fork a second tag picker |
| `ClosedAffordanceField` / `FieldAffordanceWell` | Side icon wells (calendar / clock / calc / tags) |
| `TransactionLinkField` | Link picker entry on form/detail. Chip sign matches the ledger: spend **−**, refund **+** |

**Date sheet:** Cancel · Select date · Today — Today jumps month only; **day tap commits + closes**.  
**Time sheet:** Cancel · Now · type box · hour / minute wheels (smooth fling, wrap around) · Clear · Done. AM/PM is a short two-row wheel.

---

## 8. Dialogs & empty states

| Primitive | Use |
|-----------|-----|
| `WarningDialog` on `CenteredOverlay` | **confirm** (Cancel+Confirm) for quantified deletes; **notice** (OK) for friendly / validation / save fail. Actions **stack full-width**. Same Cancel chip as Settings: stay **primary**, go **success**, destroy **danger** — no solid fill. |
| `useNoticeDialog` | Prefer over `Alert.alert`. `showNotice` = amber card; `showError` = red card (`noticeDialogTone`). OK is always **primary** (dismiss). |
| `UnsavedChangesDialog` | Leave-guard on dirty forms (transaction, account, notes, masters, recurring template). Footer Cancel and Back share it. Keep editing = **primary** chip; Discard = **danger** chip. Same paint as every other popup. |
| `EmptyState` | Lists with no rows (Home / Recurring / Accounts / Settings masters via `ManageListEmpty` + **Add …**; SMS inbox Scan inbox / Open settings; card statement / ledger empty) |
| `LedgerDaySectionListEmpty` | **Required** wrapper when `bleedHorizontal` is set — restores Screen 12px so the empty card is not edge-to-edge |
| `LoadErrorState` | Load failure + **Try again** (wraps `EmptyState`). Not-found = `EmptyState` + Back (no Try again) |
| `LoadingSpinner` | First-load wait — large brand blue. Not inside Button / footer / photo / load more |
| Feature dialogs | SMS permission / Full Rescan / Dismiss all; catch-up Accept all / Cancel all (`CatchUpBatchConfirmDialog`); row Cancel = Skip this date |

Tone bar: warning amber (friendly / validation / discard) / danger rose (real failures + deletes) from tokens.

Search miss on a manage list or SMS inbox is the quiet **No matches** line — not an empty card with Add.

---

## 9. Settings IA

### 9.1 Structure (shipped)

Root = **groups + tiles** only. Edit happens **inside** tile screens — no expanded pickers on root.

| Group | Accent | Tiles (as-built) |
|-------|--------|------------------|
| **Data** | blue | Storage mode (display-only; picker hidden — Offline auto), Backup & Restore |
| **Display** | orange | Currency, Date & time format, Amount format, Financial year |
| **Masters** | green | Master scope, Accounts, Account types, Categories, Payment modes, Tags, Payees, Cashback rates |
| **Intelligence** | purple | **Recurring**; **SMS Helper** (Android only — hide on iOS) |
| **Security** | pink (`soon` token) | **App PIN** |

Master rows may show Global / Account-wise scope pills via `SettingsRow` `scope`.

### 9.2 Row chrome (`SettingsList`)

```
[icon well]  Title (+ optional Global/Account-wise pill)     value  ›
             detail text                              detailValue
```

- Group label color = accent solid.  
- Group card = `GradientSurface` `surface` + accent border + soft accent wash.  
- Icon well tinted with accent soft/solid.  
- Optional `valueColor` for attention (e.g. SMS permission `!`).

Hubs under Backup & Restore **reuse the same** Settings list chrome (Data blue accent).

### 9.3 Soft tip / offline note

Amber well under hubs (Backup & Restore): `btnWarningBg`-class background + `btnWarningLabel` text — see `app/settings/backup-restore.tsx` `softNote`. Reuse for offline tips; do not invent a green info box.

### 9.4 Nested hubs

| Hub | Path | Pattern |
|-----|------|---------|
| Backup & Restore | `/settings/backup-restore` | SettingsGroup + rows (Excel Export and Import, Full Backup and Restore, Attachments) + soft note. After Create & share of a `.embackup`, if receipt files exist, a WarningDialog offers the attachments zip (Not now / Share attachments zip). After Restore **success**, the result screen uses the income (green) `moneyFlow` wash + green title. After Restore **commit fail**, the expense (red) wash + red title (“Restore failed” / ledger unchanged / Try again). If the backup has attachment records, a WarningDialog offers zip restore (Not now / Choose attachments zip). |
| Excel | `/settings/excel` | Intro copy + **action cards** (`GradientSurface` custom) + headerRight template. Import success = green wash; validation errors + commit fail = red wash. |
| Recurring | `/settings/recurring` | Manage-list style + Intelligence accent + **All / Active / Paused** `FilterChipStrip`. Weekly (multiple days) weekday pills = `WeekdayMaskPills` (one equal-width row, Mon–Sun). Not a master — no type-to-find search. |
| SMS Helper | `/settings/sms-helper` | Keyword sections / chips (`ui/sms/*`). Expense/income chips use `moneyFlow` + money polarity. Grant (success) / Open (warning) / Relearn (success) / Clear (danger) = 48px `Button` chips. Soft (success) / Hard (danger) stay compact `SmsHelperAction` chips. Inbox empty uses shared `EmptyState` (**Scan inbox** / **Open settings**). |
| Account types | `/settings/account-types` | Manage list + **Group accounts by type** toggle. Android header **bell** = card payment reminder. |
| App PIN | `/settings/app-pin` | Create / change / turn off / Forgot wipe. Lock is a full-screen overlay, not a Settings tile body. |

**Excel action cards:** large icon well, title, detail, meta line (primary blue or export green), card radius `radii.card`, border ~1.5. Well icon is `iconSize.empty` (28); › is `iconSize.chevron` (18). Interiors use `radii.sm`. File X is `iconSize.close`. Type uses `fontSize` keys only. Outer `View` owns vertical spacing (not margin on Pressable).

---

## 10. Manage lists

**Shared:** `ManageListToolbar` (Sort A→Z / Z→A rings + search icon + outline **+**), `ManageListSearchField` (same **Search…** well as pickers), `ManageSortableList`, `MasterEditorModal`, `useManageSortableList`, `ManageListEmpty`, `WarningDialog`.

| Rule | Detail |
|------|--------|
| Row chrome | `GradientSurface` custom vs system; card border ~1.5; **› ☰** top-right |
| A→Z / Z→A | One-shot: domain plan → **paint immediately** → dense `reorder` (same SQL as drag) |
| Search | Header-style search icon opens the picker **Search…** box. Close X inside the box (same `close-circle` as transaction search). Drag list **unmounts when the box opens** (not on the first letter). Query is not in the URL. |
| Empty | True empty = `EmptyState` + **Add …**. Search miss = quiet **No matches** (no Add). |
| Drag | `react-native-sortables` |
| Simple masters | `SimpleMasterManageScreen` + config (tags / payees / modes / cashback) |
| Subcategories | Embedded groups by parent; search is one flat list |
| Editor name box | Same `TextField` chrome as Add transaction (16px `input`, `fieldBorder`). Emoji can sit in the value row. Do **not** pass `listRowPreview` here — that 15px recipe is Account form name only. |

When a screen needs **many** sort modes (name / size / extension / id), prefer a **`SelectField` dropdown** — not a long chip strip (All attachments product rule).

---

## 11. Transaction & account forms (layout cues)

- **Type chips sit above the hero** (`Expense / Income / Transfer`). They tint the screen via `moneyFlow.*.screenTint`; layout in `transactionFormLayoutStyles`.  
- Hero: Amount · Date\|Time · Account (+ To on transfer).  
- Category·Sub or From·To in **one shared box** with embedded SelectFields. Expense + investment category → compact **Inv** pill on the closed field.  
- `FormFooter` Cancel · Delete · Save as Button chips (same kit as Settings).  
- **SMS attachment:** block **below Remarks** with `FieldLabel` “SMS”, body text, **Remove SMS** on new + edit when attached.  
- **File attachments:** form end Attach + strip (up to 5); shared fullscreen (`@likashefqet/react-native-image-zoom`; Share; Delete on form only). Trash on **Edit** only hides a saved file until **Save**. Cancel / Discard puts it back. A photo added this session is dropped immediately. Missing bytes (books-only restore) **grey + warning mark** + “File not on this phone”. Product: `PRD/PRD.md` §30.  
- All attachments index: **Full file names** toggle + three `CountSplitCard`s + sort dropdown; tap **T-12** / **Account notes · …** opens that parent; filename opens fullscreen.  
- Read-only mirror: `TransactionDetailView` (same field order/chrome, disabled controls).  
- View-only banner: `ViewOnlyHintStrip` (“View only page · Tap Edit…”) on transaction detail, recurring template detail, **and** account notes read. Do not fork.  
- Prefer existing `TransactionForm` / `AccountForm` — do not fork a second form system.

Tap a posted row → **view-only** first. Delete lives on the **Edit** footer only (owner choice).

---

## 12. Lists, money, ledger, search, Cards, Analysis

| Surface | Pattern |
|---------|---------|
| Account cards (Home) | `AccountCard` + `GradientSurface` custom; signed `+/−` via `accountBalanceDisplayMinor`; Last txn title = `LastTxnMetricTitle` (purple `RelativeDayHint` + tick); Last txn date = profile format + weekday; period flow is one line `amt (n)` at Last-txn date size. When group-by-type is on, **Accounts:** + type chips share one row (`FilterChipStrip`). |
| Settings → Accounts | Manage cards: same last-txn title (no tick). Opening / Current signed. |
| Account ledger header | `AccountBalanceStack`: **Bal on {date}** in `accentPurple` + signed amount in `MoneyPolarityPill`. Same chrome on months hub, month list, Recent, **card statement**. |
| Ledger rows | `TransactionLedgerCard` / day sections; expense red / income green / investment orange kind; optional **source icon** (SMS / recurring / excel). Running balance uses `textStyles.runningBalance` (purple). |
| Day headers | `LedgerDaySectionHeader` + signed Net (`ledgerDayHeaderNetDisplay`). Type-counts density on Excel import preview + catch-up: **Exp / Inv / Inc / Trf** (zeros omitted). |
| Bleed + empty | `LedgerDaySectionList` `bleedHorizontal` for txn cards. Empty = `LedgerDaySectionListEmpty` + `EmptyState`. |
| Archive / Load more / View all / months-hub Recent | `DashedFieldButton` / `CollapsedArchiveSection` / `LedgerLoadNextButton` — one dashed field. Months hub: FY bar full width, then **Recent Transactions**. Do not fork. |
| Filter chips | `FilterChipStrip` — Home / Accounts type chips, Cards hub, Recurring All/Active/Paused, some Analysis breakdowns. Outline idle, solid selected. |
| Money text | `MoneyText` / `formatMoneyMinor` + profile amount format |
| Date ranges | Everyday ranges use `formatIsoRangeForDisplay` with glue **`to`** (no weekday). Analysis period `range` + window navigator use the same word **to**. Compact period labels may stay `1 Aug–3 Aug`. Relative-day units are lowercase (**3 days ago**). |
| Period control | `HomePeriodControl` — field shell + steppers (hidden on All time) |
| Search / filters | Shared `/transactions/search` + `TransactionFilterSheet` (Home, Transactions tab, ledger, link picker). Caption **N transactions** / **N matches** above the list. Filter **Category** + **Subcategory** chips group under Expense · Investment · Income subsections. Home Search is **unscoped** (all history — owner choice). Transactions tab has **no** filter chips and **no** SMS icon (owner choice). Cancel · Apply are the overlay sticky footer. |
| SMS inbox | `/sms-inbox` — `ui/sms/*`; Home/account header `SmsHeaderIconButton`. Actions: **Add transaction** / **Dismiss** (not Cancel). Search = masters `ManageListSearchField`. Parse-quality chips under the header (`FilterChipStrip` cycling + count on the right) — Account / Date / Time / Amount. |
| Recurring catch-up | Full-screen `/recurring-catch-up`; cleared list = shared `EmptyState` |
| Cards hub | Viz-only. Outstanding signed minus. Last statement box first, then Current. Last title centered in leftover space before the status pill. Status pills `Due in N` / `Overdue N` / `Paid`. Empty hub has **no Add**. No bill-only search. Archive collapsed. |
| Cards card detail | Cycle list (open blue, unpaid red, paid green). Header notes ring only — no + / SMS / Open ledger. |
| Card statement | Same ledger list as an account month. **Paid** / **Cycle charges** titles include a signed `MoneyPolarityPill` (green paid / red charges). Empty card uses `LedgerDaySectionListEmpty`. No Add on the statement. |
| Analysis | Hub + report gallery (`ui/analysis/*`). Flow chips **All · Expense · Investment · Income · Transfer** (All-accounts / All-type borders = official `28, 108, 255`). Period field uses Home icon sizes; custom-range **Cancel · Apply** sit in the overlay footer. Period ranges say **to**. Accounts mini-bars **Inc / Exp / Inv / Trf**. Cash-flow gallery tile: Type vs Cash flow. Calendar: Type vs Cash flow; 12px inset (no Monday/Sunday bleed); Type KPI is a **locked matrix**; month-arrow wells **36×36**; sheets page 40 + **Load next 40**. Wide view locks landscape (`ui/orientation/screenOrientation.ts` — never `import`/`require('expo-screen-orientation')`). Do not merge Home vs Analysis period engines. No PDF / print. |

---

## 13. Libraries (UI-related — locked preference)

| Need | Prefer |
|------|--------|
| Drag reorder | `react-native-sortables` |
| Date calendar | `react-native-ui-datepicker` |
| Keyboard forms | `react-native-keyboard-aware-scroll-view` |
| Gradients | `expo-linear-gradient` via `GradientSurface` |
| Gestures / animation | `react-native-gesture-handler`, `react-native-reanimated` |
| Icons (chrome) | Ionicons via Expo vector; **masters/accounts = emoji** |
| Screen rotate | `ui/orientation/screenOrientation.ts` via `requireOptionalNativeModule`. `app.json` orientation is `default`. Metro reload never adds the native module. |
| Document / share | `expo-document-picker`, `expo-sharing`, `expo-file-system` |
| Image zoom | `@likashefqet/react-native-image-zoom` |
| Zip | JSZip via `importExport` |
| Tray notifications | `expo-notifications` + `ui/notifications/androidTray.ts` |
| Dates (domain) | `date-fns` only, through `domain/dates` |
| Validation | Zod |
| Excel | ExcelJS via `importExport/excel` |

---

## 14. Do / don’t

**Do**

- Match nearest shipped screen (Settings row, Excel card, form field, ledger card, Cards cycle).  
- Use tokens + shared components.  
- Soft semantic footers and Settings group accents.  
- Keep Fabric overlay rules (portal Modals).  
- Hide platform-impossible chrome (SMS Helper / card reminder on iOS).  
- Wrap bleed-list empties in `LedgerDaySectionListEmpty`.  
- Use **Dismiss** on SMS, **Skip** on catch-up row cancel, **Keep editing** / **Discard** on dirty leave.

**Don’t**

- Invent new palettes, fonts, or neon footer fills.  
- Invent a second action blue or restore switch thumb `#9aacbf`.  
- Add a sixth tab without product lock.  
- Nest `Modal` under keyboard-aware scroll.  
- Restyle from HTML prototypes.  
- Put money / master / attachment / SMS-parse **business rules** in UI components (use `domain/*`).  
- Invent a second paint cache or empty-card primitive.  
- Put raw `EmptyState` on a `bleedHorizontal` list.  
- Drive-by refactor unrelated screens “while here.”  
- “Fix” owner choices: Home Search unscoped; Transactions tab without SMS or filter chips; Cards without Add / bill search; view-then-Edit-then-Delete.

---

## 15. Quick file map

| Concern | File / folder |
|---------|----------------|
| Colors, type, space, accents, switch, gradients | `ui/theme/tokens.ts` |
| Field chrome | `ui/components/fieldStyles.ts` |
| Buttons | `ui/components/Button.tsx`, `AppPressable.tsx`, `dialogActionPaint.ts` |
| Form footer dock | `ui/components/formFooterStyles.tsx` |
| Settings rows | `ui/components/SettingsList.tsx` |
| Screen shell | `ui/components/Screen.tsx` |
| Tab bar | `ui/components/FloatingTabBar.tsx`, `tabBarLayout.ts` |
| Header rings | `ui/components/AppHeader.tsx` |
| Dialogs | `WarningDialog.tsx`, `UnsavedChangesDialog.tsx`, `CenteredOverlay.tsx` |
| Empty / error / wait | `EmptyState.tsx`, `LoadErrorState.tsx`, `LoadingSpinner.tsx` |
| Bleed empty inset | `LedgerDaySectionList.tsx` → `LedgerDaySectionListEmpty` |
| Filter chips / dashed fields | `FilterChipStrip.tsx`, `DashedFieldButton.tsx`, `LedgerLoadNextButton.tsx`, `CollapsedArchiveSection.tsx` |
| Transaction form / detail | `TransactionForm.tsx`, `TransactionDetailView.tsx`, `transactionFormLayoutStyles.ts` |
| View-only banner | `ViewOnlyHintStrip.tsx` (transaction + recurring + notes) |
| Ledger | `TransactionLedgerCard.tsx`, `GlobalTransactionLedgerCard.tsx`, `LedgerDaySectionList.tsx`, `transactionSourceIcon.ts` |
| Filters / search | `TransactionFilterSheet.tsx`, `TransactionSearchActiveChipStrip.tsx` |
| Account chrome | `ui/accounts/*` (`AccountBalanceStack`, notes button, type grouping) |
| Cards | `ui/cards/*` (`cardsStatusChrome.ts`, hub / cycle / reminder) |
| Analysis | `ui/analysis/*` |
| SMS UI | `ui/sms/*` |
| Recurring UI | `ui/recurring/*` |
| Attachments UI | `ui/attachments/*` |
| Excel hub | `app/settings/excel.tsx`, `ui/excel/*` |
| Backup hub | `app/settings/backup-restore.tsx` |
| Brand name | `domain/branding.ts` (re-export `ui/branding.ts`) |
| Screen inventory | `docs/IMPLEMENTATION.md` |
| Attachments product | `PRD/PRD.md` §30 |
| Owner-facing tour | `docs/Expense-Manager-User-Feature-Guide.docx` |
