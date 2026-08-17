# Expense Manager — UI / UX style guide (as-built)

**Purpose:** Describe how the **shipped app** looks and behaves so implementers match existing chrome.  
**Authority:** If this file, PRD §28, or a prototype disagree with code → **code wins**.  
**Canonical tokens:** `ui/theme/tokens.ts` (mirrored in Tailwind).  
**Canonical components:** `ui/components/*`, `ui/masters/*`, plus feature folders `ui/sms/*`, `ui/recurring/*`.  
**Inventory of screens / behaviour:** `docs/IMPLEMENTATION.md` (what exists; not a second design system).  
**Last synced from code:** **2026-08-02**

---

## 0. How to implement UI in this repo

1. Open a **sibling shipped screen** and copy structure (Settings row, manage list, form, ledger card, Excel hub card).  
2. Import colors / type / space / radii / `iconSize` from `@/ui/theme/tokens` — do **not** invent hex values or magic glyph sizes.  
3. Reuse primitives below — do **not** create parallel buttons, fields, dialogs, or Settings rows.  
4. Prototypes (`prototype/**`) = **product flow and content only** — **not** a license to restyle. Match tokens + shipped components.  
5. Marketing extract `PRD/design-app.md` = inspiration; Phase A does **not** use Jokker/Matter or 112px heroes.  
6. Prefer **libraries** for gestures, pickers, calendars, zip/image/PDF (see §13) — do not hand-roll engines when a maintained package fits.  
7. Change **only what the feature needs**. Do not drive-by restyle unrelated screens.

---

## 1. Brand & product chrome

| Item | Value / rule |
|------|----------------|
| App name | `Where'd my money go (WM$G)` (`APP_NAME`). Short mark **WM$G** (`APP_SHORT_NAME`) for SMS permission copy and Excel creator / template title. `ui/branding` re-exports `domain/branding`. |
| Tab headers | `AppHeader`: **eyebrow** = `APP_NAME`, **title** = screen name (e.g. Overview, Settings) |
| Stack screens | Native stack title = screen name; system back; optional **headerRight** action (Excel “Download template” pattern) |
| Mood | Dark finance · deep navy canvas · calm soft wells · blue action |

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
| `screenCanvasGradient` | `#041028` → `#000814` → `#00050d` | Full-screen wash on `Screen` (vertical, subtle) |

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
| `primaryBright` | `#1c6cff` | Same hex as `primary` — do not invent a second lighter blue on everyday chrome |
| `primarySoft` / `primaryGlow` | rgba of `#1c6cff` | Soft wells / glow |
| `stroke` | `rgba(255,255,255,0.07)` | Hairlines |
| `strokeStrong` | `rgba(255,255,255,0.12)` | Stronger edges |
| `fieldBorder` | `rgba(255,255,255,0.26)` | Form field outlines (brighter than stroke) |

### 2.4 Money polarity (one scheme app-wide)

| Token | Hex | Meaning |
|-------|-----|---------|
| `moneyPositive` | `#3dde7a` | + amounts, income |
| `moneyNegative` | `#ff7a8a` | − amounts, expense |
| `moneyNeutral` | `#f0f4fa` | Neutral amounts |

**Transaction type washes** (`moneyFlow`) tint the form / detail canvas (footer stays solid navy):

| Kind | Solid | Soft / border | Screen tint |
|------|-------|---------------|-------------|
| Income | green | success soft | `rgba(61,222,122,0.18)` |
| Expense | soft red | danger soft | `rgba(255,122,138,0.22)` (stronger) |
| Transfer | muted slate | grey soft | `rgba(127,139,164,0.16)` |

### 2.5 Soft semantic footer / button wells

**Never** neon solid Cancel/Save/Delete fills on the dark canvas.

| Role | Bg | Border | Label |
|------|-----|--------|-------|
| Save / success | `btnSuccessBg` | `btnSuccessBorder` | `#6bcf8e` (`btnSuccessLabel`) |
| Cancel / warning | `btnWarningBg` | `btnWarningBorder` | `#c9ad55` (`btnWarningLabel`) |
| Delete / danger | `btnDangerBg` | `btnDangerBorder` | `#e88996` (`btnDangerLabel`) |

Dialog: `dialogBackdrop` `rgba(0,8,20,0.72)`; accent bars `dialogAccentWarning` / `dialogAccentDanger`.

### 2.6 Copilot section accents (Settings groups)

| Group | Token key | Solid | Soft | Shipped tiles |
|-------|-----------|-------|------|----------------|
| Data | `settingsSectionAccents.data` | `#1c6cff` | blue soft | Storage mode, Backup & Restore |
| Display | `display` | `#f68002` | orange soft | Currency, Date & time, Amount format, FY |
| Masters | `masters` | `#00cc4b` | green soft | Scope, Accounts, types, categories, modes, tags, payees, cashback |
| Intelligence | `intelligence` | `#c084fc` | purple soft | **Recurring** (all platforms); **SMS Helper** (Android only) |
| Coming soon | `soon` | `#ff33aa` | pink soft | App PIN |

Also: `accentRed` `#ff4433` for rare accents.

### 2.7 Switch (`Toggle`)

Use token keys — do not hardcode old hex from memory:

| State | Track | Border | Thumb |
|-------|-------|--------|-------|
| Off | `switchTrackOff` `#1c2a42` | `switchTrackBorderOff` | `switchThumbOff` `#9aacbf` |
| On | `switchTrackOn` `#4a8ae8` | `switchTrackBorderOn` | `switchThumbOn` `#ffffff` (+ soft glow) |

Animated via Reanimated in `ui/components/Toggle.tsx` (track ~50×30, thumb 24).

### 2.8 Card gradients (`GradientSurface` + `expo-linear-gradient`)

| Variant | Use |
|---------|-----|
| `custom` | User masters, accounts, Excel action cards, default rows |
| `system` | System rows (Others, system types) |
| `surface` | Settings group shells |

Direction ≈ top-left → bottom-right (`cardGradients` in tokens).

---

## 3. Typography

**Font family:** Manrope only (`fonts.regular` … `extrabold` = 400–800).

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
| `title` | 17 | Empty-state titles |
| `xl` | 18 | Section / nav |
| `2xl` | 20 | Emphasis titles / Excel counts |
| `3xl` | 22 | Large money (`MoneyText` lg) / Excel success title |
| `4xl` | 24 | Form amount on Add transaction |
| `5xl` | 28 | Onboarding hero / calculator result / Excel ✓ |
| `emoji` | 24 | All emoji glyphs (lists, wells, picks, Excel drop) |

### 3.2 Icon glyph sizes (`iconSize`)

| Key | px | Use |
|-----|-----|-----|
| `header` | 22 | Header rings (Add / Search / Back) + period steppers |
| `chevron` | 18 | › / ▼ on cards, settings, Excel, forms |
| `empty` | 28 | Empty-state + Excel / backup action wells |
| `close` | 18 | Search / filter / Excel file / chip / field-clear X |
| `calendar` / `fieldAffordance` | 24 | Date/Time wells |
| `calculator` | 22 | Amount affordance |
| `tags` | 22 | Tags well |

Ledger **source** markers (SMS / recurring / excel_import): `TRANSACTION_SOURCE_ICON_SIZE` **15** (`transactionSourceIcon.ts`).

### 3.3 Shared text recipes

| Recipe | Spec |
|--------|------|
| `textStyles.subtext` | regular · 12 · `textSoft` |
| `textStyles.titleAboveSubtext` | semibold · 15 · `textPrimary` (always subtext **+ 3**) |

Use `<Subtext>` / `<TitleAboveSubtext>` or these tokens — do not invent a third pair.

### 3.4 Form value type

`fieldValueTypography`: Manrope **Medium** · `fontSize.input` (16) · `textPrimary`.  
Muted / adornment variants in `ui/components/fieldStyles.ts`.  
Add-transaction amount hero is `fontSize['4xl']` (24). Calculator result is `fontSize['5xl']` (28) — same as Settings format preview. Do not invent 25 / 40.

---

## 4. Spacing, radius, layout

| System | Rule |
|--------|------|
| `space` | 4px grid (2,3,4,6,8,10,12,14,16,20,22,24,32,36,40,44,48,52,72) |
| `radii.card` | 18 (cards, form footer dock, Excel heroes) |
| `radii.md` | 14 (fields) |
| `radii.sm` | 12 (compact wells, Excel interiors, SMS keyword + / reset) |
| `radii.pill` | 9999 (circles / chips) |
| Horizontal inset | `layout.screenHorizontalPadding` = **12** (all screens) |
| Extra bottom | `layout.extraBottomPadding` = **5** above gesture (plus safe area math in tab bar / form footer) |
| Field height | **52** (`space[52]`) |
| Button height | **48** (`BUTTON_HEIGHT`) |
| Form footer dock | **58** (`FORM_FOOTER_DOCK_HEIGHT`) |
| Floating tab bar | **50** face (`FLOATING_TAB_BAR_HEIGHT`) |
| Field affordance well | width **42** |

---

## 5. Shell & navigation

### 5.1 `Screen`

- Full-bleed canvas gradient + safe area.  
- `scroll` → `KeyboardAwareScroll` (library).  
- Default edges include bottom; forms often omit bottom so `FormFooter` owns safe area.  
- `removeClippedSubviews` forced **false** on app scrolls (Fabric safety).

### 5.2 Tab bar (`FloatingTabBar`)

**Visible tabs:** Home · **Transactions** · Settings (CC Tracker later, not coded).  
- Floating black pills with thin light rim; active = filled icon + brighter rim.  
- Scroll padding: `useTabBarScrollPadding()` on tab root lists.  
- Do **not** show Accounts as a tab (Settings → Masters → Accounts).

### 5.3 Stack / overlays

- Modals via `CenteredOverlay` → `OverlayPortal` → app-root host (never nest under KASV).  
- `AmountCalculator`, link search, filter sheet, catch-up, SMS dialogs — same portal family.  
- Pressables: prefer `AppPressable` over raw `Pressable` for consistent press opacity.  
- Android: `softwareKeyboardLayoutMode: "resize"`.

---

## 6. Buttons & form footers

### 6.1 `Button` variants

| Variant | Look |
|---------|------|
| `primary` | Solid `#1c6cff` + white label |
| `success` | Soft green well + green label |
| `warning` | Soft amber well + amber label |
| `danger` | Soft rose well + rose label |
| `secondary` / `ghost` / `light` | Outline / transparent / white label |

Height always **48**. Never size colored pill with bare `flex:1` on Pressable (Android Yoga collapse).

### 6.2 Full-screen form footer (`FormFooter` / `formFooterStyles`)

Segmented dock: **Cancel · Delete (optional) · Save** — icon + label stacked per cell, soft tint wells (amber / rose / green).  
Dock corners are `radii.card` (same 18 as cards). Used by `AccountForm`, `TransactionForm`, recurring template form. Prefer this over three loose buttons on create/edit stacks.

### 6.3 Stack header action (hub pattern)

Circular header actions: `HeaderIconButton` (40px ring, press 0.88, optional badge). Add is always the **outline** plus (`add-outline`) — Home, Transactions, ledger, Recurring, and Settings manage toolbar. Never solid `add` on a header ring. SMS / catch-up / notes / card reminder / search filters / ledger Recent use that ring — do not copy a second one. Cards **card detail** (all statements) uses the same notes ring as the ledger (`AccountNotesIconButton`). SMS inbox search is the same icon + **Search…** well as Settings masters (`ManageListSearchField`).  
Compact labeled header chip (Excel only): soft primary well + border + official action-blue label/icon — see `/settings/excel` `headerRight`. Do not invent a second labeled header CTA.

---

## 7. Form fields (shared chrome)

All share `fieldStyles.shell` / `shellAffordance`:

- minHeight **52**, radius **14**, bg `rgba(0,8,20,0.45)`, border **1.5** × `fieldBorder`  
- Label via `FieldLabel` (14) — gap label→control = FieldLabel margin only (`space[3]`)  
- Optional gear → Settings manage deep-link  

| Component | Behavior |
|-----------|----------|
| `TextField` | Typed text (incl. large multiline Remarks) |
| `AmountField` | Tap → full-screen `AmountCalculator` (not system keyboard) |
| `AmountCalculator` | Digits, ops, ✓ commit / ✕ discard; ÷0 blocks confirm |
| `DateField` | Type in display format **or** calendar sheet (`react-native-ui-datepicker`); ISO storage; optional weekday |
| `TimeField` | Side clock well; sheet type box + fling wheels (hours/minutes loop past 00/59; AM/PM does not) |
| `SelectField` | Bottom sheet; optional None; search when many; badges (e.g. CC) — **use for single-select “dropdown” sorts** |
| `DisplayFormatPicker` | Settings format pickers (date/amount/time) |
| `Toggle` | Soft blue on-track (tokenized; §2.7) |
| `EmojiIconField` | One grapheme; quick picks; red × |
| `MultiSelectPillRow` | Tags: +Choose + chips; order = `sort_order` |
| `ClosedAffordanceField` / `FieldAffordanceWell` | Side icon wells (calendar / clock / calc / tags) |
| `TransactionLinkField` | Link picker entry on form/detail |

**Date sheet:** Cancel · Select date · Today — Today jumps month only; **day tap commits + closes**.  
**Time sheet:** Cancel · Now · type box · hour / minute wheels (smooth fling, wrap around) · Clear · Done. AM/PM is a short two-row wheel.

---

## 8. Dialogs & empty states

| Primitive | Use |
|-----------|-----|
| `WarningDialog` on `CenteredOverlay` | **confirm** (Cancel+Confirm) for quantified deletes; **notice** (OK) for friendly / validation / save fail |
| `useNoticeDialog` | Prefer over `Alert.alert`. `showNotice` = amber; `showError` = red (`noticeDialogTone`) |
| `UnsavedChangesDialog` | Leave-guard on dirty forms (transaction, account, notes, masters, recurring template). Footer Cancel and Back share it. Keep editing = primary; Discard = danger. |
| `EmptyState` | Lists with no rows (Home / Recurring / Accounts / Settings masters via `ManageListEmpty` + **Add …**) |
| `LoadErrorState` | Load failure + **Try again** (wraps `EmptyState`) |
| `LoadingSpinner` | First-load wait — large brand blue. Not inside Button / footer / load more |
| Feature dialogs | SMS permission / Full Rescan / Dismiss all; catch-up Accept all / Cancel all confirm (`CatchUpBatchConfirmDialog`); recurring catch-up host — same overlay system |

Tone bar: warning amber (friendly / validation / discard) / danger rose (real failures + deletes) from tokens.

---

## 9. Settings IA

### 9.1 Structure (shipped)

Root = **groups + tiles** only. Edit happens **inside** tile screens — no expanded pickers on root.

| Group | Accent | Tiles (as-built) |
|-------|--------|------------------|
| **Data** | blue | Storage mode (display-only), Backup & Restore |
| **Display** | orange | Currency, Date & time format, Amount format, Financial year |
| **Masters** | green | Master scope, Accounts, Account types, Categories, Payment modes, Tags, Payees, Cashback rates |
| **Intelligence** | purple | **Recurring**; **SMS Helper** (Android only — hide on iOS) |
| **Coming soon** | pink | App PIN |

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
| Backup & Restore | `/settings/backup-restore` | SettingsGroup + rows (Excel Export and Import, Full Backup and Restore, Attachments) + soft note. After Create & share of a `.embackup`, if receipt files exist, a WarningDialog offers the attachments zip (Not now / Share attachments zip). After Restore **success**, the result screen uses the income (green) `moneyFlow` wash + green title so it reads at a glance; copy/buttons stay the same. After Restore **commit fail**, the result screen uses the expense (red) wash + red title (“Restore failed” / ledger unchanged / Try again). If the backup has attachment records, a WarningDialog offers zip restore (Not now / Choose attachments zip). Do not route to the Attachments screens for those offers. |
| Excel | `/settings/excel` | Intro copy + **action cards** (`GradientSurface` custom) + headerRight template. Import transactions / masters: success uses the same green `outcomeWash` as restore; validation errors + commit fail use the red wash. |
| Recurring | `/settings/recurring` | Manage-list style + Intelligence accent. Weekly (multiple days) weekday pills = `WeekdayMaskPills` (one equal-width row, Mon–Sun). |
| SMS Helper | `/settings/sms-helper` | Keyword sections / chips (`ui/sms/*`). Expense/income chips use `moneyFlow` + money polarity (not pastel). Grant / Open / Relearn / Clear = 48px `Button`. Soft/Hard refresh stay compact (`SmsHelperAction`) because the labels wrap. Inbox empty uses shared `EmptyState` (**Scan inbox** / **Open settings**), not the settings permission strip. |

**Excel action cards:** large icon well, title, detail, meta line (primary blue or export green), card radius `radii.card`, border ~1.5. Well icon is `iconSize.empty` (28); › is `iconSize.chevron` (18). Interiors (filename box, count cells, file X, emoji well) use `radii.sm`. File X is `iconSize.close`. Success check circle uses `radii.pill`. Type uses `fontSize` keys only (`xs` labels, `2xl` counts, `emoji` drop/file glyphs, `5xl` ✓). Outer `View` owns vertical spacing (not margin on Pressable). Copy this for similar “two big actions” hubs — still Settings chrome for multi-row lists.

---

## 10. Manage lists

**Shared:** `ManageListToolbar` (Sort A→Z / Z→A rings + search icon + outline **+**), `ManageListSearchField` (same **Search…** well as pickers), `ManageSortableList`, `MasterEditorModal`, `useManageSortableList`, `WarningDialog`.

| Rule | Detail |
|------|--------|
| Row chrome | `GradientSurface` custom vs system; card border ~1.5; **› ☰** top-right |
| A→Z / Z→A | One-shot: domain plan → **paint immediately** → dense `reorder` (same SQL as drag) |
| Search | Header-style search icon opens the picker **Search…** box. Close X inside the box (same `close-circle` as transaction search). |
| Drag | `react-native-sortables` (off while a search query is typed) |
| Simple masters | `SimpleMasterManageScreen` + config (tags / payees / modes / cashback) |
| Subcategories | Embedded groups by parent category |
| Editor name box | Same `TextField` chrome as Add transaction (16px `input`, `fieldBorder`). Emoji can sit in the value row. Do **not** pass `listRowPreview` here — that 15px recipe is Account form name only. |

When a screen needs **many** sort modes (name / size / extension / id), prefer a **`SelectField` dropdown** — not a long chip strip (attachments All list product rule).

---

## 11. Transaction & account forms (layout cues)

- **Type chips** tint the screen via `moneyFlow.*.screenTint`; layout in `transactionFormLayoutStyles`.  
- Account above type where product requires; Category·Sub or From·To in **one shared box** with embedded SelectFields.  
- Soft `FormFooter` Cancel · Delete · Save.  
- **SMS attachment (shipped):** block **below Remarks** with `FieldLabel` “SMS”, body text, **Remove SMS** on new + edit when attached.  
- **File attachments (A01–A07 shipped):** form end Attach + strip; shared fullscreen (pinch zoom library; Share; Delete on form only); detail strip; missing files (books-only restore) **grey + warning mark** on the strip and All attachments, plus “File not on this phone”; tap still opens the File not found hint. Backup & Restore **Attachments** card (Backup / Restore / All); All attachments **Full file names** toggle (this page only) + three full-width `CountSplitCard`s (Transactions \| Files; Found \| Transactions \| Total size; Not found \| Transactions — tap a card to filter; Found number green, Not found number amber) + sort dropdown; filename stem + extension pill at the end; load fail uses `showError` + `LoadErrorState` Try again; empty uses shared `EmptyState`; tap **T-12** / **Account notes · …** opens that parent (filename still opens fullscreen). Product: `PRD/PRD-attachments.md`. `.embackup` metadata = ticket **15**.  
- Read-only mirror: `TransactionDetailView` (same field order/chrome, disabled controls).  
- View-only banner: `ViewOnlyHintStrip` on transaction detail **and** recurring template detail (do not fork).  
- Prefer existing `TransactionForm` / `AccountForm` — do not fork a second form system.

---

## 12. Lists, money, ledger, search

| Surface | Pattern |
|---------|---------|
| Account cards (Home) | `AccountCard` + `GradientSurface` custom; balance via `accountBalanceDisplayMinor` + money tokens (card debt = − / red); Last txn title = `LastTxnMetricTitle` (purple `RelativeDayHint` + tick); Last txn date = profile format + weekday, smaller type; period 2×2 is one line `amt (n)` at Last-txn date size (`ledgerPeriodFlowLineDisplay`), shrinks to fit; both wells centered. When group-by-type is on, **Accounts:** + type chips share one row (chips scroll). |
| Settings → Accounts | Manage cards: Last txn title uses the same `LastTxnMetricTitle` (no tick on this list) |
| Account ledger header | `AccountBalanceStack`: muted **Bal on** + last-txn date in `accentPurple` + signed `+/−` amount in `MoneyPolarityPill`. Same chrome on months hub, month list, Recent, card statement. |
| Ledger rows | `TransactionLedgerCard` / day sections; expense red / income green; optional **source icon** (SMS / recurring / excel) |
| Money text | `MoneyText` / `formatMoneyMinor` + profile amount format |
| Period control | `HomePeriodControl` — field shell + steppers |
| Day headers | `LedgerDaySectionHeader` + signed Net pill (`ledgerDayHeaderNetDisplay`, `+/−` same as month-hub Net). Type-counts density on Excel import preview + catch-up: **Exp / Inv / Inc / Trf** (zeros omitted; `ledgerDayTypeCountSegments`). |
| Search / filters | Shared transaction search + `TransactionFilterSheet` (Home, ledger, link picker). Cancel · Apply are the overlay sticky footer (not inside the scroll). |
| SMS inbox | `/sms-inbox` — cards/actions in `ui/sms/*`; Home/account header `SmsHeaderIconButton` |
| Recurring catch-up | Full-screen route `/recurring-catch-up`; cleared list = shared `EmptyState` |
| Cash-flow calendar | Same 12px screen inset as the rest of the page (no edge bleed — Monday/Sunday amounts stay on-screen); no shared Analysis period bar (month nav only); Type / Cash flow pills; Type view is a KPI **matrix** (Inflow / Outflow / Net × Income / Expense / Investment) with amount + `(count)` at regular type; Cash flow view stays chips; tap a type column (or cash-flow chip) to open the month transaction sheet; tapping a sheet row then Back returns to that sheet; landscape overlay 25% chrome / 75% grid (Type fold stays chips on the rail); tap a day/chip stays landscape and shows the same transaction list in the 75% pane; rail Back closes the list first; landscape day cells keep a min height so 3 Type lines stay inside the cell (grid scrolls on 6-week months) |

---

## 13. Libraries (UI-related — locked preference)

| Need | Prefer |
|------|--------|
| Drag reorder | `react-native-sortables` |
| Date calendar | `react-native-ui-datepicker` |
| Keyboard forms | `react-native-keyboard-aware-scroll-view` |
| Gradients | `expo-linear-gradient` via `GradientSurface` |
| Gestures / animation | `react-native-gesture-handler`, `react-native-reanimated` (already in app) |
| Icons (chrome) | Ionicons via Expo vector; **masters/accounts = emoji** |
| Screen rotate | `ui/orientation/screenOrientation.ts` — app stays portrait; cash-flow calendar wide view locks landscape. `app.json` orientation is `default`. |
| Document / share | `expo-document-picker`, `expo-sharing`, `expo-file-system` |
| Dates (domain) | `date-fns` only |
| Validation | Zod |
| Excel | ExcelJS |
| Image zoom / PDF / zip (attachments) | Maintained Expo-friendly packages — **vanilla**; pick at implement time per PRD |

---

## 14. Do / don’t

**Do**

- Match nearest shipped screen (Settings row, Excel card, form field, ledger card).  
- Use tokens + shared components.  
- Soft semantic footers and Settings group accents.  
- Keep Fabric overlay rules (portal Modals).  
- Hide platform-impossible chrome (SMS Helper on iOS).

**Don’t**

- Invent new palettes, fonts, or neon footer fills.  
- Add a fourth tab without product lock.  
- Nest `Modal` under keyboard-aware scroll.  
- Restyle from HTML prototypes.  
- Put money/master/attachment **business rules** in UI components (use `domain/*`).  
- Drive-by refactor unrelated screens “while here.”

---

## 15. Quick file map

| Concern | File / folder |
|---------|----------------|
| Colors, type, space, accents, switch, gradients | `ui/theme/tokens.ts` |
| Field chrome | `ui/components/fieldStyles.ts` |
| Buttons | `ui/components/Button.tsx`, `AppPressable.tsx` |
| Form footer dock | `ui/components/formFooterStyles.tsx` |
| Settings rows | `ui/components/SettingsList.tsx` |
| Screen shell | `ui/components/Screen.tsx` |
| Tab bar | `ui/components/FloatingTabBar.tsx` |
| Dialogs | `ui/components/WarningDialog.tsx`, `CenteredOverlay.tsx` |
| Transaction form / detail | `TransactionForm.tsx`, `TransactionDetailView.tsx`, `transactionFormLayoutStyles.ts` |
| View-only detail banner | `ViewOnlyHintStrip.tsx` (transaction + recurring template) |
| Ledger | `TransactionLedgerCard.tsx`, `LedgerDaySectionList.tsx`, `transactionSourceIcon.ts` |
| Filters / search | `TransactionFilterSheet.tsx`, presentation helpers |
| SMS UI | `ui/sms/*` |
| Recurring UI | `ui/recurring/*` |
| Excel hub | `app/settings/excel.tsx` |
| Backup hub | `app/settings/backup-restore.tsx` (Create backup may offer attachments zip via WarningDialog) |
| Brand name | `ui/branding.ts` |
| Screen inventory | `docs/IMPLEMENTATION.md` |
| Attachments product (not UI chrome) | `PRD/PRD-attachments.md`, `prototype/attachments/` |
