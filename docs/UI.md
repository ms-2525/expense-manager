# Expense Manager — UI / UX style guide (as-built)

**Purpose:** Describe how the **shipped app** looks and behaves so implementers match existing chrome.  
**Authority:** If this file, PRD §28, or a prototype disagree with code → **code wins**.  
**Canonical tokens:** `ui/theme/tokens.ts` (mirrored in Tailwind).  
**Canonical components:** `ui/components/*`, `ui/masters/*`.  
**Inventory of screens:** `docs/IMPLEMENTATION.md` (what exists; not a second design system).  
**Last synced from code:** 2026-08-01

---

## 0. How to implement UI in this repo

1. Open a **sibling shipped screen** and copy structure (Settings row, manage list, form, ledger card).  
2. Import colors / type / space / radii from `@/ui/theme/tokens` — do **not** invent hex values.  
3. Reuse primitives below — do **not** create parallel buttons, fields, dialogs, or Settings rows.  
4. Prototypes (`prototype/**`) = product flow and content only — **not** a license to restyle.  
5. Marketing extract `PRD/design-app.md` = inspiration; Phase A does **not** use Jokker/Matter or 112px heroes.

---

## 1. Brand & product chrome

| Item | Value / rule |
|------|----------------|
| App name | `Expense Manager` (`ui/branding.ts` → `APP_NAME`) |
| Tab headers | `AppHeader`: **eyebrow** = `APP_NAME`, **title** = screen name (e.g. Overview, Settings) |
| Stack screens | Native stack title = screen name; system back |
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
| `primary` | `#1c6cff` | Primary CTA fill, links |
| `primaryBright` | `#3d82ff` | Brighter blue accents |
| `primarySoft` / `primaryGlow` | rgba blues | Soft wells / glow |
| `stroke` | `rgba(255,255,255,0.07)` | Hairlines |
| `strokeStrong` | `rgba(255,255,255,0.12)` | Stronger edges |
| `fieldBorder` | `rgba(255,255,255,0.26)` | Form field outlines (brighter than stroke) |

### 2.4 Money polarity (one scheme app-wide)

| Token | Hex | Meaning |
|-------|-----|---------|
| `moneyPositive` | `#3dde7a` | + amounts, income |
| `moneyNegative` | `#ff7a8a` | − amounts, expense |
| `moneyNeutral` | `#f0f4fa` | Neutral amounts |

**Transaction type washes** (`moneyFlow`) tint the form canvas:

| Kind | Solid | Soft / border | Screen tint |
|------|-------|---------------|-------------|
| Income | green | success soft | `rgba(61,222,122,0.18)` |
| Expense | soft red | danger soft | `rgba(255,122,138,0.22)` (stronger) |
| Transfer | muted slate | grey soft | `rgba(127,139,164,0.16)` |

### 2.5 Soft semantic footer / button wells

**Never** neon solid Cancel/Save/Delete fills on the dark canvas.

| Role | Bg | Border | Label |
|------|-----|--------|-------|
| Save / success | `btnSuccessBg` | `btnSuccessBorder` | `#6bcf8e` |
| Cancel / warning | `btnWarningBg` | `btnWarningBorder` | `#c9ad55` |
| Delete / danger | `btnDangerBg` | `btnDangerBorder` | `#e88996` |

Dialog: `dialogBackdrop` `rgba(0,8,20,0.72)`; accent bars warning/danger.

### 2.6 Copilot section accents (Settings groups)

| Group | Solid | Soft | Typical |
|-------|-------|------|---------|
| Data | `#1c6cff` | blue soft | Storage, Backup |
| Display | `#f68002` | orange soft | Currency, formats, FY |
| Masters | `#00cc4b` | green soft | Accounts, categories, … |
| Intelligence | `#c084fc` | purple soft | Recurring / SMS Helper (**token ready**; add tiles when shipping) |
| Coming soon | `#ff33aa` | pink soft | App PIN |

Also: `accentRed` `#ff4433` for rare accents.

### 2.7 Switch

| State | Track | Thumb |
|-------|-------|-------|
| Off | `#243044` | `#8b97ab` |
| On | `#5b8fd4` | `#ffffff` |

### 2.8 Card gradients (`GradientSurface` + `expo-linear-gradient`)

| Variant | Colors (approx) | Border | Use |
|---------|-----------------|--------|-----|
| `custom` | navy diagonal | blue edge | User masters, accounts, default rows |
| `system` | cooler slate | muted | System rows (Others, system types) |
| `surface` | navy panel | strokeStrong | Settings group shells |

Direction ≈ top-left → bottom-right (`145deg` equivalent).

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
| `2xl`–`5xl` | 20–28 | Emphasis / money / heroes |
| `emoji` | 24 | All emoji glyphs (lists, wells, picks) |

### 3.2 Shared text recipes

| Recipe | Spec |
|--------|------|
| `textStyles.subtext` | regular · 12 · `textSoft` |
| `textStyles.titleAboveSubtext` | semibold · 15 · `textPrimary` (always subtext **+ 3**) |

Use `<Subtext>` / `<TitleAboveSubtext>` or these tokens — do not invent a third pair.

### 3.3 Form value type

`fieldValueTypography`: Manrope **Medium** · `fontSize.input` (16) · `textPrimary`.  
Muted / adornment variants in `ui/components/fieldStyles.ts`.

---

## 4. Spacing, radius, layout

| System | Rule |
|--------|------|
| `space` | 4px grid (2,3,4,6,8,10,12,14,16,20,22,24,32,36,40,44,48,52,72) |
| `radii.card` | 18 |
| `radii.md` | 14 (fields) |
| `radii.sm` | 12 |
| `radii.pill` | 9999 |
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
- `AmountCalculator` same portal.  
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
Used by `AccountForm`, `TransactionForm`. Prefer this over three loose buttons on create/edit stacks.

---

## 7. Form fields (shared chrome)

All share `fieldStyles.shell` / `shellAffordance`:

- minHeight **52**, radius **14**, bg `rgba(0,8,20,0.45)`, border **1.5** × `fieldBorder`  
- Label via `FieldLabel` (14) — gap label→control = FieldLabel margin only (`space[3]`)  
- Optional gear → Settings manage deep-link  

| Component | Behavior |
|-----------|----------|
| `TextField` | Typed text |
| `AmountField` | Tap → full-screen `AmountCalculator` (not system keyboard) |
| `AmountCalculator` | Digits, ops, ✓ commit / ✕ discard; ÷0 blocks confirm |
| `DateField` | Type in display format **or** calendar sheet (`react-native-ui-datepicker`); ISO storage; optional weekday |
| `TimeField` | Side clock well |
| `SelectField` | Bottom sheet; optional None; search when many; badges (e.g. CC) |
| `Toggle` | Soft blue on-track |
| `EmojiIconField` | One grapheme; quick picks; red × |
| `MultiSelectPillRow` | Tags: +Choose + chips; order = `sort_order` |
| `ClosedAffordanceField` / `FieldAffordanceWell` | Side icon wells (calendar / clock / calc / tags) |

**Date sheet:** Cancel · Select date · Today — Today jumps month only; **day tap commits + closes**.

---

## 8. Dialogs & empty states

| Primitive | Use |
|-----------|-----|
| `WarningDialog` on `CenteredOverlay` | **confirm** (Cancel+Confirm) for quantified deletes; **notice** (OK) for validation |
| `useNoticeDialog` | Prefer over `Alert.alert` for in-app chrome |
| `UnsavedChangesDialog` | Leave-guard on dirty forms |
| `EmptyState` | Lists with no rows |

Tone bar: warning amber / danger rose accents from tokens.

---

## 9. Settings IA

### 9.1 Structure (shipped)

Root = **groups + tiles** only. Edit happens **inside** tile screens — no expanded pickers on root.

| Group | Accent | Tiles (as-built) |
|-------|--------|------------------|
| **Data** | blue | Storage mode (display), Backup & Restore |
| **Display** | orange | Currency, Date & time format, Amount format, Financial year |
| **Masters** | green | Master scope, Accounts, Account types, Categories, Payment modes, Tags, Payees, Cashback rates |
| **Coming soon** | pink | App PIN |

**Intelligence** (purple) is in `settingsSectionAccents.intelligence` for Recurring + SMS Helper when those ship — same `SettingsGroup` / `SettingsRow` pattern.

### 9.2 Row chrome (`SettingsList`)

```
[icon well]  Title (+ optional Global/Account-wise pill)     value  ›
             detail text                              detailValue
```

- Group label color = accent solid.  
- Group card = `GradientSurface` `surface` + accent border + soft accent wash.  
- Icon well tinted with accent soft/solid.

Hubs (Backup & Restore, Excel) **reuse the same** Settings list chrome.

---

## 10. Manage lists

**Shared:** `ManageListToolbar` (Sort A→Z / Z→A rings + Add), `ManageSortableList`, `MasterEditorModal`, `useManageSortableList`, `WarningDialog`.

| Rule | Detail |
|------|--------|
| Row chrome | `GradientSurface` custom vs system; card border ~1.5; **› ☰** top-right |
| A→Z / Z→A | One-shot: domain plan → **paint immediately** → dense `reorder` (same SQL as drag) |
| Drag | `react-native-sortables` |
| Simple masters | `SimpleMasterManageScreen` + config (tags / payees / modes / cashback) |
| Subcategories | Embedded groups by parent category |

---

## 11. Transaction & account forms (layout cues)

- **Type chips** tint the screen via `moneyFlow.*.screenTint`.  
- Account above type where product requires; Category·Sub or From·To in **one shared box** with embedded SelectFields.  
- Soft `FormFooter` Cancel · Delete · Save.  
- SMS attachment (when SMS ships): **below Remarks**; Remove on new + edit when attached.  
- Prefer existing `TransactionForm` / `AccountForm` — do not fork a second form system.

---

## 12. Lists, money, ledger

| Surface | Pattern |
|---------|---------|
| Account cards (Home) | `AccountCard` + `GradientSurface` custom; balance via money tokens |
| Ledger rows | `TransactionLedgerCard` / day sections; expense red / income green |
| Money text | `MoneyText` / `formatMoneyMinor` + profile amount format |
| Period control | `HomePeriodControl` — field shell + steppers |

---

## 13. Libraries (UI-related — locked preference)

| Need | Prefer |
|------|--------|
| Drag reorder | `react-native-sortables` |
| Date calendar | `react-native-ui-datepicker` |
| Keyboard forms | `react-native-keyboard-aware-scroll-view` |
| Gradients | `expo-linear-gradient` via `GradientSurface` |
| Icons (chrome) | Ionicons via Expo vector; **masters/accounts = emoji** |
| Dates (domain) | `date-fns` only |
| Validation | Zod |

---

## 14. Do / don’t

**Do**

- Match nearest shipped screen.  
- Use tokens + shared components.  
- Soft semantic footers and Settings group accents.  
- Keep Fabric overlay rules (portal Modals).

**Don’t**

- Invent new palettes, fonts, or neon footer fills.  
- Add a fourth tab without product lock.  
- Nest `Modal` under keyboard-aware scroll.  
- Restyle from HTML prototypes.  
- Put money/master business rules in UI components.

---

## 15. Quick file map

| Concern | File |
|---------|------|
| Colors, type, space, accents | `ui/theme/tokens.ts` |
| Field chrome | `ui/components/fieldStyles.ts` |
| Buttons | `ui/components/Button.tsx` |
| Form footer dock | `ui/components/formFooterStyles.tsx` |
| Settings rows | `ui/components/SettingsList.tsx` |
| Screen shell | `ui/components/Screen.tsx` |
| Tab bar | `ui/components/FloatingTabBar.tsx` |
| Dialogs | `ui/components/WarningDialog.tsx`, `CenteredOverlay.tsx` |
| Brand name | `ui/branding.ts` |
