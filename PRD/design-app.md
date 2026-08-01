---
version: alpha-plus-phase-a
name: "Copilot Money Dark Finance"
description: "Marketing-extract inspiration for Copilot Money dark finance. Phase A app implementation does NOT use Jokker/Matter or 112px heroes — see PRD §28 and the Phase A implementation section at the bottom of this file. Canvas #000814 and action blue #1c6cff remain."
colors:
  action-blue: "#1c6cff"
  accent-green: "#00cc4b"
  accent-orange: "#f68002"
  accent-pink: "#ff33aa"
  accent-red: "#ff4433"
  background-deep-navy: "#000814"
  surface-overlay: "#081b36"
  dark-navy-text: "#11263b"
  mid-blue-text: "#5e85ba"
  muted-blue-text: "#597caa"
  slate-text: "#7f8ba4"
  text-primary-white: "#ffffff"
  text-white-muted: "#ffffff"
  border-subtle: "#000000"
typography:
  display-hero:
    fontFamily: "Jokker Semibold"
    fontSize: "112px"
    fontWeight: "600"
    lineHeight: "100.8px"
    letterSpacing: "-2.24px"
  heading-large:
    fontFamily: "Jokker Medium"
    fontSize: "48px"
    fontWeight: "500"
    lineHeight: "57.6px"
  heading-medium:
    fontFamily: "Jokker Semibold"
    fontSize: "48px"
    fontWeight: "600"
    lineHeight: "50.4px"
  heading-small:
    fontFamily: "Jokker Semibold"
    fontSize: "24px"
    fontWeight: "600"
    lineHeight: "28.8px"
  body-large:
    fontFamily: "Jokker Medium"
    fontSize: "18px"
    fontWeight: "500"
    lineHeight: "28.8px"
    letterSpacing: "-0.18px"
  body-default:
    fontFamily: "Matter Variable Thin"
    fontSize: "16px"
    fontWeight: "100"
    lineHeight: "22.4px"
  body-small:
    fontFamily: "Matter Variable Thin"
    fontSize: "15px"
    fontWeight: "100"
    lineHeight: "18px"
    letterSpacing: "0.15px"
  label-medium:
    fontFamily: "Jokker Medium"
    fontSize: "16px"
    fontWeight: "500"
    lineHeight: "22.4px"
  label-small:
    fontFamily: "Matter Variable Thin"
    fontSize: "13px"
    fontWeight: "100"
    lineHeight: "15.6px"
    letterSpacing: "0.13px"
  overline:
    fontFamily: "Matter-TRIAL SemiBold"
    fontSize: "28px"
    fontWeight: "670"
    lineHeight: "28px"
    letterSpacing: "1.12px"
rounded:
  radius-sm: "8px"
  radius-md: "12px"
  radius-lg: "16px"
  radius-xl: "20px"
  radius-2xl: "24px"
  radius-pill: "40px"
  radius-full: "120px"
spacing:
  space-1: "4px"
  space-2: "8px"
  space-3: "12px"
  space-4: "16px"
  space-5: "20px"
  space-6: "24px"
  space-8: "32px"
  space-10: "40px"
  space-12: "48px"
  space-14: "56px"
  space-20: "80px"
---

## Overview

Copilot Money uses a deep navy/near-black dark canvas (#000814) as the primary background, overlaid with a bold, oversized display headline in Jokker Semibold at 112px. The hero is animated with colorful 3D pill-shaped budget category chips (green, orange, purple, red, pink) that float around the headline, each using a full-pill border-radius (~40px) and a rich multi-layer inset glass shadow. Navigation is minimal and light-on-dark. The CTA button is a vivid blue (#1c6cff) pill. Typography pairs Jokker (display/headings) with Matter Variable (body/UI). The overall aesthetic is playful-premium: dark, spacious, and visually dynamic.

**Signature traits:**
- Dual typeface system: Pairs Jokker Semibold and Jokker Medium across the type hierarchy.
- Soft, rounded geometry: Generous corner rounding up to 120px.

## Colors

The palette uses 14 validated color tokens across 1 theme profile. Semantic roles stay attached to observed usage so generation agents can choose accents without inventing new color meaning.

**Semantic naming:**
- **surface-background** maps to `background-deep-navy`: Role "background" is grounded by usage context "Primary page background — deep near-black navy used across the hero and main canvas".
- **action-text** maps to `text-primary-white`: Role "text" is grounded by usage context "Primary text on dark backgrounds — headings, nav links, body copy".
- **action-primary** maps to `action-blue`: Role "primary" is grounded by usage context "Primary CTA button fill — 'Get started' button and key interactive elements".
- **content-text** maps to `muted-blue-text`: Role "text" is grounded by usage context "Subdued blue-toned text used in footer and secondary UI labels".

### Primary Brand
- **Action Blue** (#1c6cff): Primary CTA button fill — 'Get started' button and key interactive elements. Role: primary.
- **Accent Green** (#00cc4b): Category chip accent — used for budget category pills like 'Podcasts'. Role: accent.
- **Accent Orange** (#f68002): Category chip accent — used for 'Home' budget pill. Role: accent.
- **Accent Pink** (#ff33aa): Category chip accent — used for 'Baby' budget pill. Role: accent.
- **Accent Red** (#ff4433): Category chip accent — used for 'Groceries' budget pill. Role: accent.

### Text Scale
- **Dark Navy Text** (#11263b): Dark navy used for text on light surfaces or inverted sections. Role: text.
- **Mid Blue Text** (#5e85ba): Mid-tone blue text for secondary labels and footer content. Role: text.
- **Muted Blue Text** (#597caa): Subdued blue-toned text used in footer and secondary UI labels. Role: text.
- **Slate Text** (#7f8ba4): Muted slate-blue for tertiary text, captions, and metadata. Role: text.
- **Text Primary White** (#ffffff): Primary text on dark backgrounds — headings, nav links, body copy. Role: text.
- **Text White Muted** (#ffffff): Slightly transparent white for secondary text and link states. Role: text. {authored: #ffffffe6, alpha: 0.902}

### Interactive
- **Border Subtle** (#000000): Subtle transparent black used for dividers and hairline borders. Role: border. {authored: #0000001a, alpha: 0.102}

### Surface & Shadows
- **Background Deep Navy** (#000814): Primary page background — deep near-black navy used across the hero and main canvas. Role: background.
- **Surface Overlay** (#081b36): Secondary surface overlay, used for header/nav area tinting. Role: background.

## Typography

Typography uses Jokker Semibold, Jokker Medium, Matter Variable Thin, Matter-TRIAL SemiBold across extracted hierarchy roles. Keep hierarchy mapped to these token rows before adding decorative type styles.

Mixes Jokker Semibold and Jokker Medium and Matter Variable Thin and Matter-TRIAL SemiBold for visual contrast. Weight range spans semi-bold, medium, light, bold. Sizes range from 13px to 112px.

### Type Scale Evidence
| Role | Font | Size | Weight | Line Height | Letter Spacing | Stack / Features | Notes |
|------|------|------|--------|-------------|----------------|------------------|-------|
| Hero headline — 'Your money, beautifully organized.' — largest display text | Jokker Semibold | 112px | 600 | 100.8px | -2.24px | Jokker Semibold, Jokker Semibold Placeholder, sans-serif | Extracted token |
| Section headings and large feature titles | Jokker Medium | 48px | 500 | 57.6px | normal | Jokker Medium, Jokker Medium Placeholder, sans-serif; features: "blwf", "cv03", "cv04", "cv09", "cv11" | Extracted token |
| Alternate section headings with semibold weight | Jokker Semibold | 48px | 600 | 50.4px | normal | Jokker Semibold, Jokker Semibold Placeholder, sans-serif | Extracted token |
| Card titles and subsection headings | Jokker Semibold | 24px | 600 | 28.8px | normal | Jokker Semibold, Jokker Semibold Placeholder, sans-serif | Extracted token |
| Navigation links and prominent body text | Jokker Medium | 18px | 500 | 28.8px | -0.18px | Jokker Medium, Jokker Medium Placeholder, sans-serif; features: "blwf", "cv03", "cv04", "cv09", "cv11" | Extracted token |
| Standard body copy and UI text | Matter Variable Thin | 16px | 100 | 22.4px | normal | Matter Variable Thin, sans-serif; features: "ss07" | Extracted token |
| Secondary body text, captions, and supporting copy | Matter Variable Thin | 15px | 100 | 18px | 0.15px | Matter Variable Thin, sans-serif; features: "ss07" | Extracted token |
| UI labels, button text, and category chip labels | Jokker Medium | 16px | 500 | 22.4px | normal | Jokker Medium, Jokker Medium Placeholder, sans-serif; features: "blwf", "cv03", "cv04", "cv09", "cv11" | Extracted token |
| Small labels, metadata, and fine print | Matter Variable Thin | 13px | 100 | 15.6px | 0.13px | Matter Variable Thin, sans-serif; features: "ss07" | Extracted token |
| Overline/eyebrow text with tracked uppercase styling | Matter-TRIAL SemiBold | 28px | 670 | 28px | 1.12px | Matter-TRIAL SemiBold, sans-serif | Extracted token |

## Layout

Responsive system uses 3 breakpoint tier(s): mobile, tablet, desktop.

This system uses a 4px base grid with scale values 4, 8, 12, 16, 20, 24, 32, 40, 48, 56, 80.

### Responsive Strategy
- **mobile (<= 809.98px)**: Constrain layout for small viewports and prioritize vertical stacking.
- **tablet (810-1439.98px)**: Increase spacing and column structure for medium-width viewports.
- **desktop (Unknown)**: Expand layout density and horizontal composition for wide viewports.

### Spacing System
| Token | Value | Px | Notes |
|------|-------|----|-------|
| space-1 | 4px | 4 | Extracted spacing token |
| space-2 | 8px | 8 | Extracted spacing token |
| space-3 | 12px | 12 | Extracted spacing token |
| space-4 | 16px | 16 | Extracted spacing token |
| space-5 | 20px | 20 | Extracted spacing token |
| space-6 | 24px | 24 | Extracted spacing token |
| space-8 | 32px | 32 | Extracted spacing token |
| space-10 | 40px | 40 | Extracted spacing token |
| space-12 | 48px | 48 | Extracted spacing token |
| space-14 | 56px | 56 | Extracted spacing token |
| space-20 | 80px | 80 | Extracted spacing token |

## Elevation & Depth

Keep depth flat unless validated shadow or interaction evidence appears in the extraction payload. Do not invent shadows beyond this evidence boundary.

### Shadow Evidence
| Shadow Token | Layers | Details |
|--------------|--------|---------|
| n/a | 0 | No validated shadow payload |

### Interaction Signals
| Theme | Signal | Evidence |
|-------|--------|----------|
| Light | backdrop-filter | blur(6px) ; blur(12px) ; blur(0px) |
| Light | outline-color | rgb(0, 0, 0) ; rgba(255, 255, 255, 0.9) ; rgb(89, 124, 170) |
| Light | outline-width | 3px |
| Light | outline-offset | 0px |
| Light | transform | matrix(1, 0, 0, 1, 0, -22) ; matrix(-1, 0, 0, -1, 0, 0) ; matrix(0.965926, -0.258819, 0.258819, 0.965926, 0, 0) |

## Shapes

Shape language maps directly to rounded tokens. Keep component corners consistent with the role mapping below before introducing bespoke geometry.

### Radius Roles
| Token | Value | Px | Role Mapping |
|------|-------|----|--------------|
| radius-sm | 8px | 8 | Control corner |
| radius-md | 12px | 12 | Control corner |
| radius-lg | 16px | 16 | Card corner |
| radius-xl | 20px | 20 | Card corner |
| radius-2xl | 24px | 24 | Large surface corner |
| radius-pill | 40px | 40 | Large surface corner |
| radius-full | 120px | 120 | Large surface corner |

### Geometry Evidence
| Radius Token | Shape | Units |
|--------------|-------|-------|
| radius-sm | 8px | px |
| radius-md | 12px | px |
| radius-lg | 16px | px |
| radius-xl | 20px | px |
| radius-2xl | 24px | px |
| radius-pill | 40px | px |
| radius-full | 120px | px |

## Components

(none detected)

## Do's and Don'ts

Guardrails protect Dual typeface system, Soft, rounded geometry without adding unsupported visual claims.

| Do | Don't |
|----|---------|
| Do maintain consistent spacing using the base grid | Don't make unsupported claims about absent visual features |
| Do maintain WCAG AA contrast ratios (4.5:1 for normal text) | Don't mix rounded and sharp corners in the same view |
| Do use the primary color only for the single most important action per screen |  |
| Do verify evidence before writing new design-system guidance |  |

## Responsive Evidence

### Breakpoints
| Name | Width | Key Changes |
|------|-------|-------------|
| Breakpoint 1 | <= 809px | (max-width: 809px) and (min-width: 0) |
| Breakpoint 2 | <= 809.98px | (max-width: 809.98px) |
| Tablet | 810-1199px | (max-width: 1199px) and (min-width: 810px) |
| Tablet | 810-1439px | (max-width: 1439px) and (min-width: 810px) |
| Tablet | 810-1439.98px | (min-width: 810px) and (max-width: 1439.98px) |
| Breakpoint 6 | Unknown | (prefers-color-scheme: dark) |

## Agent Prompt Guide

### Example Component Prompts
- Create button component using validated primary color role and spacing tokens.
- Create card component with mapped radius role and evidence-backed elevation.
- Create form input component using inferred typography hierarchy and border roles.

### Iteration Guide
1. Start with extracted palette and typography roles only.
2. Map spacing and radius directly from token tables before visual polish.
3. Apply component patterns one section at a time and compare against source intent.
4. Keep elevation claims tied to explicit evidence in output.
5. Iterate with smallest diffs and re-check section hierarchy after each change.

---

## Phase A app implementation (canonical overrides)

> **This section is the living design contract for the Expo app.**  
> The YAML + marketing extract above is **inspiration only**. When anything conflicts, **`PRD/PRD.md` §28** and this section win.  
> Code tokens: `ui/theme/tokens.ts`.

### What we keep from the extract

| Keep | Value / note |
|------|----------------|
| Deep canvas | `#000814` |
| Action blue | `#1c6cff` (+ brighter variants for focus/pressed) |
| Soft rounded geometry | Cards ~14–18px; full pills for CTAs |
| Dark, spacious, light-on-dark | No light mode in Phase A |

### What we do **not** implement from the extract

- Jokker / Matter / dual marketing fonts → **Manrope 400–800 only**  
- 112px hero / floating 3D category chips  
- Apple/Google login chrome  
- Light theme marketing sections  

### Implemented app tokens (summary)

| Role | App token | Approx value |
|------|-----------|--------------|
| Background | `colors.background` | `#000814` |
| Surface | `colors.surface` | `#0a1f3d` |
| Primary | `colors.primary` | `#1c6cff` |
| Primary soft (wells) | `colors.primarySoft` | `rgba(28, 108, 255, 0.18)` |
| Text primary | `colors.textPrimary` | `#f0f4fa` |
| Text muted | `colors.textMuted` | `#7f8ba4` |
| Money + | `colors.moneyPositive` | `#3dde7a` (display) |
| Money − | `colors.moneyNegative` | `#ff7a8a` (display) |
| **Save** (`success`) | soft green well + green label | `btnSuccessBg` / `Border` / `Label` |
| **Cancel** (`warning`) | soft amber well + amber label | `btnWarningBg` / `Border` / `Label` |
| **Delete** (`danger`) | soft rose well + rose label | `btnDangerBg` / `Border` / `Label` |
| Dialog backdrop / accents | dim navy + warning/danger bar | `dialogBackdrop`, `dialogAccent*` |
| Field height | `space[52]` | 52 |
| Compact footer pill | `space[36]` | 36 min height |
| Copilot accents | `accentBlue/Green/Orange/Pink/Red` + soft | Settings section chips |
| Settings section map | `settingsSectionAccents` | Data=blue, Display=orange, Masters=green, Intelligence=purple, Soon=pink |
| App name | `APP_NAME` in `ui/branding.ts` | `Expense Manager` (placeholder) |

**Do not** use neon solid green/yellow/red footer fills on the dark canvas — soft wells + hue labels only (§28.4).

### Design contract (do not re-specify per screen)

**Canonical detail:** `PRD/PRD.md` **§28.0–28.7**.  
Screens only document **deltas** (layout order, special fields). Implementers reuse:

1. **AppHeader** — app name eyebrow + title (shared height on all tabs).  
2. **Tab bar** — Home · Settings only (CC Tracker later; never Accounts).  
3. **Buttons / fields / SelectField / Toggle / side-wells** — §28.4–28.5 (soft semantic footers).  
4. **Manage-list rows** — one chrome for Accounts, Account types, and master lists (toolbar rings, card border, › ☰ top-right, sortables).  
5. **Settings root** — groups + tiles + section accents.  
6. **WarningDialog** — quantified destructive / caution confirms (not one-off `Alert` UIs).  

### Library-first (owner preference)

**Do not reinvent the wheel.** Prefer **existing maintained libraries** for calendars, drag reorder, Excel, validation, etc. (PRD §5.8, §19.1).

- For a given use case there may be **several** suitable libraries — shortlist, try against Android + Expo + §28 theme, and **pick the best fit**.  
- Examples in Phase A: **`react-native-sortables`** (manage-list drag), **`react-native-ui-datepicker`** (DateField calendar sheet), **`react-native-keyboard-aware-scroll-view`** (forms).  
- Replace a library when product UX outgrows it; do not paper over with fragile custom hacks.

### Form field patterns (accounts + reusable)

1. **Labels** — `FieldLabel`: `FIELD NAME (helper in brackets)` one line.  
2. **No redundant section titles.**  
3. **Side-well** Date + Icon: height 52; well + **right** primary accent; calendar 24.  
4. **AmountField** — live grouping today; full calculator screen per §9.2c before txn forms ship.  
5. **DateField** — ISO storage; display + optional ` · weekday` **in** the field; sheet title **Select date**; toolbar **Cancel** · **Today** (bordered pills; border on inner View); **Today** jumps month only; **tap day** commits + closes; library: `react-native-ui-datepicker`.  
6. **Type** — **SelectField** sheet (+ CC badge); not overflow pills on account form.  
7. **Icon** — shared **`EmojiIconField`**: one grapheme, red × clear, 30 quick picks; used on **accounts + masters** (categories, subs, modes, payees).  
8. **Toggle** — animated; distinct on/off.  
9. **Footer** — one row: Cancel (soft amber) · Delete (soft rose, edit/CRUD) · Save (soft green); Delete uses **WarningDialog**.  
10. **List order** — A→Z / Z→A + drag; flat lists for global order; **subcategories grouped by parent** (drag within parent only). A→Z is plan → paint → same dense reorder as drag (not a separate sort mode).  
11. **Settings** — Masters holds Accounts, Account types, Categories, Payment modes, Tags, Payees; edit only on detail screens.  
12. **Subcategories** — category-specific (§12.7); manage screen = category boxes, not a flat root tile.

### Component map (code)

| UI concern | Module |
|------------|--------|
| Tokens / accents / soft buttons / `moneyFlow` | `ui/theme/tokens.ts` |
| App name | `ui/branding.ts` |
| Header | `AppHeader`, `HeaderIconButton` |
| Buttons / shell | `Button`, `Screen`, `EmptyState`, `FloatingTabBar` |
| Overlay shell | `CenteredOverlay` |
| Confirm / notice | `WarningDialog`, `useNoticeDialog` |
| Manage lists | `ManageListToolbar`, `ManageSortableList`, `useManageSortableList`, `MasterEditorModal` |
| Fields | `FieldLabel`, `TextField`, `AmountField`, `DateField`, `SelectField`, `Toggle`, `EmojiIconField` |
| Account form / card | `AccountForm`, `AccountCard`, `EmojiIcon`, `buildAccountInput` |
| Emoji normalize | `ui/emoji/masterEmoji.ts` |
| Money display / pills | `MoneyText`, `OverflowPillRow` |
| Domain | `domain/money`, `domain/dates`, `domain/listOrder`, `domain/masters` |
| Storage | `storage/local` (accounts, types, masters, seeds, dense sort, dbWrite) |
| Mode | `storage/mode` |

### Architecture (depth)

Prefer **deep modules** behind small interfaces (PRD **§6.3–§6.4**): pure `domain/*`, cascade-owning `storage/local`, thin `app/**` screens. No fake repository ports until Online needs a second adapter.

### Design file roles

| File | Role |
|------|------|
| `PRD/PRD.md` §28 | **Canonical** product UI rules (global + per-screen) |
| `PRD/PRD.md` §6.4 | Module depth map / seams |
| `PRD/design-app.md` (this file) | Marketing extract + **Phase A overrides** |
| `PRD/design-auth.md` | Onboarding / auth mood only (no Apple/Google chrome in Phase A) |
| `prototype/ui-screens/UI_DECISIONS.md` | Short working mirror of §28 |
| `docs/IMPLEMENTATION.md` | As-built inventory (must stay current) |

*Last aligned with PRD **v4.18** — masters shipped, unified emoji icons, grouped subcategories, deep-module map, CenteredOverlay / ManageSortableList, A→Z = plan → paint → dense reorder, schema v6+.*
