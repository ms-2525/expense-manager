# Color Usage Audit — Expense Manager

> **Do not use this file as live truth.** It is a dated audit snapshot. The ledger already marks this file **stale**.
>
> Live map: [`AI_LEDGER.md`](../AI_LEDGER.md) + [`AGENTS.md`](../AGENTS.md) + [`docs/IMPLEMENTATION.md`](IMPLEMENTATION.md).
> Remaining-opens tracker: [`AUDIT_PROGRESS.md`](../AUDIT_PROGRESS.md).
> Findings: [`docs/COMPREHENSIVE-AUDIT-REPORT.md`](COMPREHENSIVE-AUDIT-REPORT.md).
>
> Unused leftover helpers in near-duplicate §4.3 were deleted 2026-08-28.

**Date:** 2026-08-26 · **Type:** read-only analysis (no code changed) · **Purpose:** baseline before a color-scheme redesign

**Scope:** 1,090 code files (`*.ts`, `*.tsx`, `*.js`, `*.jsx`, `*.css` in `app/`, `application/`, `capture/`, `domain/`, `features/`, `importExport/`, `plugins/`, `prototype/`, `scripts/`, `storage/`, `ui/`, plus root configs). `node_modules`, `.expo`, native `android/` build output excluded; `android/.../res/values/colors.xml` inspected manually.

**Patterns scanned:** hex codes (`#fff`, `#FFFFFF`, `#1a2b3c`, 8-digit), `rgb()/rgba()`, quoted named CSS colors, inline `style={{ ... }}` hex usage, and centralized theme/token files.

> Companion artifact: **`docs/COLOR-SCHEME-REPORT-CARD.html`** — visual swatch card of the current palette (open in a browser).

---

## 1. Central theme files — YES, a strong one

| File | Role | Contents |
|---|---|---|
| `ui/theme/tokens.ts` | **Single source of truth** (~408 lines) | 32 hex + 47 rgba values in a fully commented `colors` object, plus `moneyFlow`, `settingsSectionAccents`, `cardGradients`, `screenCanvasGradient`. Every token documents *where it may be used*. |
| `tailwind.config.js` | NativeWind mirror of the 9 core colors | `background #000814`, `surface #0a1f3d`, `surface-alt #081b36`, `primary #1c6cff`, `text-primary #f0f4fa`, `text-muted #7f8ba4`, `text-secondary #6d82a0`, `money.positive #3dde7a`, `money.negative #ff7a8a` |
| `global.css` | Tailwind directives only | No colors |
| `app.json` + `android/app/src/main/res/values/colors.xml` | Native OS chrome (splash, notification tray) | `#000814`, `#00B4FF`, `#023c69` — intentionally separate from JS tokens |

### Current scheme summary (from `tokens.ts`)

- **Canvas/surfaces:** deep-navy dark theme — `#000814` background, `#041028` elevated, `#0a1f3d` / `#081b36` / `#0f2a52` surfaces, `#00050d` canvas-gradient end.
- **Primary:** single action blue `#1c6cff` (CTAs, links, glows; `primaryGlow` rgba(28,108,255,.35); `btnPrimaryBorder` rgba(28,108,255,.45)).
- **Text:** `#f0f4fa` primary · `#c5d0e0` soft · `#7f8ba4` muted · `#6d82a0` secondary.
- **Money polarity:** income green `#3dde7a`, expense soft-red `#ff7a8a`, neutral `#f0f4fa`, reconciled `#157a3d`; transfers use slate `#7f8ba4`.
- **Accents (Settings sections / tab pills):** green `#00cc4b`, orange `#f68002`, pink `#ff33aa`, red `#ff4433`, purple `#c084fc`, deep purple `#a56ae8` (+ soft rgba companions).
- **Buttons:** Border + Label on `surface` (never solid fills) — success `#6bcf8e` label, warning `#c9ad55` label, danger `#e88996` label with muted rgba wells.
- **Overlays:** `dialogBackdrop` rgba(0,8,20,.72); strokes white .07 / .12 / field .26.
- **Switch:** track `#1c2a42` off / `#4a8ae8` on; thumbs `#dce3ed` / `#ffffff`; glyphs `#5c6d86` / `#1c6cff`.
- **Native tray:** notification accent `#00B4FF` (note: *different hue* from in-app primary `#1c6cff`), Android `colorPrimary #023c69`.

---

## 2. Hardcoded colors OUTSIDE the central files

- **114 files** of 1,090 (~10%) contain at least one color literal → **111 files** outside the 3 central files.
- Raw totals: **79 hex** (42 of which live inside tokens/tailwind themselves), **265 rgba**, **147 quoted "named colors"**.
- **Named-color caveat:** almost all `'red'`/`'green'`/`'blue'`/`'grey'` hits are **semantic status/tone labels**, not rendered CSS colors (e.g. `color: 'red' | 'green'` on credit-card cycles in `domain/creditCardStatus`, budget tones, card tones — later mapped to tokens). The only true render keyword in use is `'transparent'` (~25×).
- **Hex outside the theme: only ~37 occurrences in 19 files** — mostly `#ffffff` labels/shadows (`Button`, `DateField`, `FilterChipStrip`, `FloatingTabBar`, `Toggle`) and `#000`/`#000000` shadow colors.
- `storage/` and `application/`: **0 color files** (clean layers).


### 2.1 Files with color literals, grouped by folder (occurrences = hex + rgba + named)

**`app/` — 14 files, all small (rgba-only or tone labels):**
`settings/excel-export.tsx` (8) · `excel-import.tsx`, `excel-import-masters.tsx`, `full-backup.tsx` (3 ea) · `accounts.tsx`, `backup-restore.tsx`, `categories.tsx`, `excel.tsx`, `subcategories.tsx`, `recurring.tsx` (tones) (2 ea) · `attachments.tsx`, `full-backup-create.tsx`, `full-backup-restore.tsx`, `sms-helper.tsx` (1 ea)

**`domain/` — 7 files, semantic tones only (no render colors):**
`creditCardStatus/statusPresentation.ts` (6), `types.ts` (3), `buildCreditCardStatus.ts` (2), `paymentReminder.ts` (1) + 3 test files (18)

**`features/` — 18 files, mostly tone labels + tests:**
`budget/ui/budgetGrainChipTone.ts` (6) · `BudgetCard.tsx`, `BudgetGrainSection.tsx`, `budgetFlowChips.ts`, `budgetTone.ts` (2 ea) · `BudgetLinkedSheet.tsx`, `budgetCategoryFilter.ts`, `BudgetPeriodStepper.tsx` (1 ea) · 4 budget tests (17) · `billTracker/domain/detailCycles.ts` (3), `ui/sourceCyclePaint.ts` (2), `ui/hubPaint.ts` (1), 3 billTracker tests (7) · `smsAutofill/ui/SmsAutofillSettingsSection.tsx` (1)

**`prototype/` — 7 files, explicitly non-production (exclude from redesign effort):**
`transaction-screens/prototypeFooters.tsx` (8) · `OptionA.tsx`, `shared.tsx` (5 ea) · `OptionE.tsx` (3) · `OptionC.tsx` (2) · `OptionB.tsx`, `OptionD.tsx` (1 ea)

**`plugins/` + `scripts/` — 2 files, notification icon `#00B4FF` by design:**
`withAndroidSmsPermissions.js` (2) · `generate-notification-icon.js` (2)

**`ui/` — ~63 files (the real surface area). Highest counts:**

| File | hex | rgba | named | Total | What it is |
|---|---|---|---|---|---|
| `components/FilterChipStrip.tsx` | 8 | 18 | 10 | **36** | Chip tone palette — biggest outlier, own mini-palette |
| `cards/CardsCycleCard.tsx` | 0 | 5 | 14 | 19 | Tone mapping |
| `cards/cardsStatusChrome.ts` | 0 | 14 | 0 | 14 | Status chrome helper |
| `sms/SmsKeywordChips.tsx` | 0 | 12 | 0 | 12 | Chip styles |
| `excel/excelImportWizardShared.tsx` | 0 | 11 | 1 | 12 | Wizard chrome |
| `components/FloatingTabBar.tsx` | 5 | 4 | 1 | 10 | Rim-light whites + shadows |
| `components/SelectField.tsx` | 0 | 6 | 4 | 10 | |
| `components/hubActionCardTone.ts` | 0 | 9 | 0 | 9 | Tone helper |
| `components/ManageSortableList.tsx` | 1 | 8 | 0 | 9 | |
| `components/TransactionLedgerCard.tsx` | 1 | 8 | 0 | 9 | |
| `analysis/AnalysisChrome.tsx` | 0 | 6 | 0 | 6 | |
| `cards/DaysPill.tsx` | 0 | 4 | 2 | 6 | |

Plus ~45 `ui/` files with 1–5 hits each: `Button`, `DateField`, `Toggle`, `Screen`, `AccountCard`, `CountCell`, `LedgerPeriodTotalsRow`, `LedgerDaySectionHeader`, `LedgerDaySectionList`, `AnalysisMatrix`, `calendarChrome`, `AttachmentFullscreen`, `accountNotesPadStyles`, `tabBarPaint`, `notifications/androidTray`, `sms/*` editors/banners, `pin/PinKeypad`, `recurring/RecurringTemplateForm`, `accounts/*`, `analysis/*`, `attachments/*`, `components/*` shared style modules.

**Theme-system files themselves (for the record):** `ui/theme/tokens.ts` (32 hex / 47 rgba), `tailwind.config.js` (9 hex), `ui/theme/__tests__/tokens.test.ts` (1 hex — assertion).

---

## 3. Top 20 most-repeated color values (whole codebase)

| # | Value | × | Where it lives |
|---|---|---|---|
| 1 | `#ffffff` | 19 | Button / DateField / FilterChipStrip / FloatingTabBar / Toggle labels + shadows, tokens |
| 2 | `rgba(28,108,255,0.45)` | 11 | **= `tokens.btnPrimaryBorder`, re-typed in 7 files** (AnalysisChrome, AnalysisCompare, AnalysisInvestmentsReport, hubActionCardTone, LedgerScrollToTop, excelImportWizardShared, SmsKeywordChips) |
| 3 | `rgba(255,255,255,0.03)` | 11 | Subtle row tint (sms screens, settings, autofill) — **not a token** |
| 4 | `rgba(0,8,20,0.45)` | 10 | **Lighter backdrop duplicated in 8 files** (tokens only define `.72`) |
| 5 | `rgba(28,108,255,0.35)` | 9 | primaryGlow value reused |
| 6 | `rgba(246,128,2,0.45)` | 9 | Orange chip borders |
| 7 | `rgba(255,255,255,0.06)` | 8 | Hover/pressed tints |
| 8 | `rgba(255,255,255,0.22)` | 7 | Borders, count-badge bg |
| 9 | `rgba(0,8,20,0.35)` | 6 | Dim backdrop variant |
| 10 | `#1c6cff` | 6 | tokens + tailwind + refs |
| 11 | `rgba(200,160,50,0.35)` | 5 | Warning/gold borders |
| 12 | `#00B4FF` | 4 | Notification tray (native + app.json + androidTray) |
| 13 | `rgba(61,222,122,0.4)` | 4 | Green chip borders |
| 14 | `rgba(192,132,252,0.35)` | 4 | Purple borders |
| 15 | `rgba(28,108,255,0.4)` | 4 | Blue chip borders |
| 16 | `rgba(61,222,122,0.35)` | 4 | Green borders variant |
| 17 | `rgba(160,120,30,0.22)` | 4 | = `tokens.btnWarningBg` re-typed |
| 18 | `#06140c` | 3 | Prototype only (checkmark on green) |
| 19 | `#000` / `#000000` | 6 | Shadow colors, attachment fullscreen bg |
| 20 | `#000814` | 3 | tokens + tailwind + app.json/splash |

**Pattern:** repeats are almost entirely **rgba micro-variants of palette hues re-typed per component** instead of importing tokens — the standout being `rgba(28,108,255,0.45)`, which *is* a token (`btnPrimaryBorder`) yet gets re-typed.


---

## 4. Inline styles (`style={{ color: '#…' }}`) — ZERO found

No single-line inline-style hex usage exists anywhere in the app. All styling lives in `StyleSheet.create` modules or shared style files — the easiest possible shape for re-theming. React Native color props (`placeholderTextColor`, etc.) correctly use `colors.textMuted`.

### Genuinely non-palette "stray" hexes (decision list for the redesign)

| Value | Where | Note |
|---|---|---|
| `#00B4FF` | `app.json`, `android/.../colors.xml`, `ui/notifications/androidTray.ts` + test, `plugins/withAndroidSmsPermissions.js`, `scripts/generate-notification-icon.js` | Notification tray accent — **different hue from in-app primary `#1c6cff`**; consider deliberate unification |
| `#c9ad55` | `app/settings/excel-export.tsx` | Literal duplicate of `tokens.btnWarningLabel` — should import the token |
| `#071526` | `ui/accounts/accountNotesPadStyles.ts` | Notes-pad background navy variant |
| `#0b0d12` | `ui/components/tabBarPaint.ts` (`TAB_BAR_PILL_BLACK`) | Tab-bar pill black |
| `#7ec4ff` | `ui/components/ManageSortableList.tsx` | Custom-origin chip light blue |
| `#b6c0d4` | `ui/components/TransactionLedgerCard.tsx` | Grey-blue text variant |
| `#06140c` | `prototype/transaction-screens/prototypeFooters.tsx` | Checkmark on green CTA — prototype only |
| `#023c69` | `android/.../colors.xml` (`colorPrimary`) | Native primary |
| `#000000` / `#000` / `#ffffff` | Button, DateField, FloatingTabBar, Toggle, LedgerScrollToTop, AttachmentFullscreen | Shadows and on-tint labels — token candidates (`shadow`, `onPrimaryLabel`) |

---

## 5. Verdict — SMALL EDIT, with one consolidation caveat

**Small edit (palette redesign).** The architecture is centralized: one canonical `ui/theme/tokens.ts`, a documented mirror in `tailwind.config.js`, **zero inline styles**, no rogue hexes, no parallel theme systems, and clean `storage/`/`application/` layers. Changing the palette means editing **tokens.ts + tailwind.config.js (2 files)**, plus ~6 stray-hex files and the native `#00B4FF` spots for full consistency — well under a 20-file threshold.

**Caveat — consolidate rgba micro-variants first (recommended).** ~70–80 files re-type rgba literals (e.g. `rgba(28,108,255,0.45)` ×11, `rgba(0,8,20,0.45)` ×10) instead of importing tokens, and `FilterChipStrip.tsx` keeps its own 36-value mini-palette. Because rgba literals encode the hue in their RGB channels, a hue-changing redesign would otherwise touch all of them. Efficient path:

1. **Step 1 (mechanical, no behavior change):** promote the repeated rgba literals into named tokens and replace ~70 files' literals with token references.
2. **Step 2 (the actual redesign):** edit `tokens.ts` (+ `tailwind.config.js` mirror) — a true 2–3-file change — plus the stray/native list in §4.

---

## 6. Appendix

- **Machine-generated detail:** per-file counts, full hex/rgba frequency tables, named-color hits, and inline-style hits were produced by a one-off PowerShell scan (kept outside the repo during the audit). Re-run the same regexes after the consolidation step to refresh this audit.
- **Related docs:** `docs/UI.md` (visual rules), `ui/theme/tokens.ts` (token definitions + usage comments), `tailwind.config.js` (NativeWind mirror), `AGENTS.md` §3 rule 4 (colors must come from tokens).
- **Visual card:** `docs/COLOR-SCHEME-REPORT-CARD.html` — open in a browser for swatches of every token group.

---

## 7. Consolidation pass — EXECUTED 2026-08-26 (same day, follow-up change)

The refactor recommended in §5 step 1 has been completed. **No color value changed** — every replacement is byte-identical to what shipped before, so all screens render pixel-identically.

### Rules applied

- Literal exactly equals an existing token → replaced with that token (`btnPrimaryBorder` ×10 sites, `primaryGlow` ×7, `btnWarningBg` ×3, `btnWarningLabel` ×1, `successSoft` ×1).
- Everything else → new named token in `ui/theme/tokens.ts`; literals replaced with `colors.*` references.
- **Skipped by design:** `prototype/` (non-production), notification-tray `#00B4FF` (app.json, android `colors.xml`, `ui/notifications/androidTray.ts`+test, `plugins/withAndroidSmsPermissions.js`, `scripts/generate-notification-icon.js`), semantic tone labels (`'red'`/`'green'`/`'grey'` status ids), and the 5 **dynamic alpha builders** in `ui/analysis/AnalysisMatrix.tsx` (`` `rgba(61, 222, 122, ${alpha})` `` — parameterized, not literals).
- Documented aliases (chosen for semantic clarity; same-value token noted in token comments): `whiteA14` = `switchTrackBorderOff` value; `successA40` = `moneyFlow.income.border`; `dangerA40` = `moneyFlow.expense.border`; `slateA18/A40` = `moneyFlow.transfer` soft/border; Toggle thumb `'#ffffff'` → `switchThumbOn`; `'#000'` → `shadow` (`#000` ≡ `#000000` in RN); FloatingTabBar's white glow `shadowColor` → `onPrimaryLabel`.
- `FilterChipStrip.tsx`'s 36-value mini-palette extracted to **`filterChipPaint`** export in tokens.ts (5 tones × 10 fields, built from the ladder tokens); component now types it as `TONES`.
- `tailwind.config.js` untouched: new tokens are component-level alphas, not NativeWind utilities.

### Verification

- Re-scan after the pass: **0 hardcoded hex/rgba literals remain** outside tokens/tailwind/tests/`prototype`/tray files (only the 5 AnalysisMatrix dynamic templates, intentionally kept).
- `npm run typecheck` — clean. `npm test` — **328 suites / 2085 tests, all passing.**
- Screenshots: not captured — no Android device/emulator available in the audit environment (`adb` absent). Given every swap is value-identical, visual delta is nil; spot-check on device when convenient.

### 7.1 Follow-up — `primaryBright` merge (2026-08-26)

The duplicate-value audit (§7 "exact-value duplicates") found that `primaryBright` was a pure-redundant alias: its own comment already said *"primaryBright is the same hex"* and it carried no role semantics distinct from `primary`. Removed it — every reference (`colors.primaryBright` → `colors.primary`) across **54 production files (103 occurrences)** + 4 prototype files (6 occurrences). The `filterChipPaint.blue` block in tokens.ts and the `tokens.test.ts` action-blue assertion were updated in the same change.

- **Net token count:** 148 → 147 named color tokens. Distinct values unchanged (140 — this was a naming cleanup, not a palette trim).
- `accentBlue` / `accentBlueSoft` were **kept** — despite sharing `primary`'s value, they name a *role* (the Home-tab accent, the Settings "Data" section accent) and sit in the symmetric `accent*` family used by `tabBarPaint` / `settingsSectionAccents`. Removing them would break naming coherence at ~6 sites for no palette gain.
- Docs updated: `AI_LEDGER.md` (map row + 2026-08-17 entry), `docs/AI-LEDGER-SYNC-AUDIT.md`, `docs/IMPLEMENTATION.md`, `docs/UI.md`, `PRD/PRD.md`, `docs/COLOR-USAGE-AUDIT.md` (this section).
- Verification: `npm run typecheck` clean; `npm test` — **328 suites / 2085 tests, all passing** (re-run after the `primaryBright` merge confirmed green).
- **Committed and pushed** as `7a56422` to `origin/main`.

### 7.2 Follow-up — alpha-ladder collapse (Option B, 2026-08-26)

The over-segmented alpha ladders identified in §7 were trimmed. Twelve **generic alpha-rung** tokens — pure "white/blue/red/black at X%" with no role semantics — were merged into their nearest surviving neighbour. Adjacency rule: collapse rungs ≤0.04 apart at low alpha (<0.20) or ≤0.02–0.03 at mid alpha (0.20–0.60). **Role-named tokens were kept** (same keep-role rule as §7.1's `accentBlue` decision) so each named element can be re-themed independently later: `primarySoft`/`primaryGlow`/`btnPrimaryBorder`/`accentBlue`/`accentBlueSoft`, `stroke`/`strokeStrong`/`fieldBorder`, all `switch*`, `onPrimaryLabel`, `moneyNeutral`, `dangerSoft`/`successSoft`, all `btn*`, `dialog*`, `scrim*`/`surfaceVeil*`/`sheetDropdown*`, `calendar*Soft`, `dividerSoft`, `chip*FillOn`, `accent*Soft`, `warning*`, `originChip*`.

Merges (old → new):

| Removed | Kept | Shift | Sites |
|---|---|---|---|
| `primaryA10` (.10) | `primaryA08` (.08) | 0.02 | accountNotesPadStyles, TransactionLedgerCard |
| `primaryA16` (.16) | `primaryA14` (.14) | 0.02 | CardsCycleCard |
| `primaryA42` (.42) | `primaryA40` (.40) | 0.02 | cardsStatusChrome, TransactionLedgerCard, SmsCandidateCard |
| `whiteA03` (.03) | `whiteA05` (.05) | 0.02 | 12 subtle row/card fills (settings, smsAutofill, CountCell, FullBackupSummaryTables, SmsKeywordChips, SmsAccountKeywordEditor) |
| `whiteA04` (.04) | `whiteA05` (.05) | 0.01 | LedgerPeriodTotalsRow, TransactionLedgerCard, SmsPermissionCallout |
| `whiteA06` (.06) | `whiteA05` (.05) | 0.01 | AccountTypeGroupingChrome, cardsStatusChrome, CountCell, TransactionLedgerCard, SmsAccountKeywordEditor, SmsKeywordChips, SmsParseCautionStrip |
| `whiteA10` (.10) | `whiteA08` (.08) | 0.02 | Button, SelectField |
| `whiteA38` (.38) | `whiteA40` (.40) | 0.02 | accountLedgerChrome |
| `dangerA18` (.18) | `dangerA14` (.14) | 0.04 | excelImportWizardShared |
| `dangerA42` (.42) | `dangerA40` (.40) | 0.02 | cardsStatusChrome |
| `veilA15` (.15) | `veilA18` (.18) | 0.03 | excelImportWizardShared (×2) |
| `veilA20` (.20) | `veilA18` (.18) | 0.02 | SmsAccountKeywordEditor |

- **Net token count:** 148 → 136 unique color key names; **distinct color values:** 147 → 135 (whole `tokens.ts` — `colors` + nested paint objects — measured via Node regex against git `7a56422` vs `1f91bf3`). These are real palette trims (pixels shift by ≤0.04 alpha on subtle fills/borders), not naming cleanups like §7.1.
- Files changed: **24 production files** (no prototype/test references existed for these rungs); the 12 definitions removed from `ui/theme/tokens.ts`. The §7 ladder listings above were updated to drop the removed rungs.
- Verification: `npm run typecheck` clean; `npm test` all passing.
- On-device spot-check recommended for the lowest-alpha white fills (0.03/0.04 → 0.05) on Settings cards and the 0.06 → 0.05 chip/pill fills, since those are the most-touched surfaces.

### Files changed (63)

`ui/theme/tokens.ts` (token definitions + `filterChipPaint`) · **app/:** settings/accounts, attachments, backup-restore, categories, excel, excel-export, excel-import, excel-import-masters, full-backup, full-backup-create, full-backup-restore, sms-helper, subcategories · **features/:** budget/ui/BudgetPeriodStepper, smsAutofill/ui/SmsAutofillSettingsSection · **ui/accounts/:** accountLedgerChrome, accountNotesPadStyles, AccountTypeGroupingChrome · **ui/analysis/:** AnalysisChrome, AnalysisCompare, AnalysisInvestmentsReport, calendarChrome · **ui/attachments/:** AttachmentFullscreen, AttachmentsAllListRow · **ui/cards/:** CardsCycleCard, CardsHubCard, cardsStatusChrome (+colors import), DaysPill · **ui/components/:** AccountCard, AmountCalculator, Button, CountCell, DateField, fieldStyles, FilterChipStrip, FloatingTabBar, FullBackupSummaryTables, HomePeriodControl, HomePeriodFlowWidget, hubActionCardTone, LedgerCardActionFooter, LedgerDaySectionHeader, LedgerDaySectionList, LedgerPeriodTotalsRow, LedgerScrollToTop, ManageSortableList, MultiSelectPillRow, pickerSheetStyles, SelectField, selectSheetStyles, SettingsList, tabBarPaint, TextField, Toggle, transactionFormLayoutStyles, TransactionLedgerCard · **ui/excel/:** excelImportWizardShared · **ui/sms/:** SmsAccountKeywordEditor, SmsCandidateCard, SmsKeywordChips, SmsParseCautionStrip, SmsPermissionCallout, SmsSyncErrorBanner

### New tokens created (86) + every file consuming them

> Tokens marked *(paint)* are consumed inside `filterChipPaint` in tokens.ts (which `FilterChipStrip.tsx` reads as `TONES`); file lists verified by post-change grep.

**Core neutrals**
| Token | Value | Consumers |
|---|---|---|
| `shadow` | `#000000` | AttachmentFullscreen, FloatingTabBar, LedgerScrollToTop, Toggle |
| `onPrimaryLabel` | `#ffffff` | Button, DateField, FloatingTabBar · *(paint: all solid-chip labels)* |
| `notesPadCanvas` | `#071526` | accountNotesPadStyles |
| `tabBarPillBlack` | `#0b0d12` | tabBarPaint |
| `transferNeutralAmount` | `#b6c0d4` | TransactionLedgerCard |

**White alpha ladder** — `whiteA05` `.05` (subtle row/card fills — absorbs the merged `.03`/`.04`/`.06` sites: settings attachments/excel/full-backup×3/sms-helper, smsAutofill, CountCell, FullBackupSummaryTables, SmsAccountKeywordEditor, SmsKeywordChips, LedgerPeriodTotalsRow, TransactionLedgerCard, SmsPermissionCallout, AccountTypeGroupingChrome, cardsStatusChrome, SmsParseCautionStrip, excel-export) · `whiteA08` `.08` (excelImportWizardShared, SmsKeywordChips, Button, SelectField [merged `.10`]) · `whiteA14` `.14` (CountCell) · `whiteA22` `.22` (cardsStatusChrome, FloatingTabBar · *paint: chip count badges*) · `whiteA28` `.28` (FloatingTabBar, SmsKeywordChips) · `whiteA40` `.40` (accountLedgerChrome [merged `.38`], FloatingTabBar) · `whiteA45` `.45` (FloatingTabBar) · `whiteA55` `.55` (Button) · `whiteA72` `.72` (SmsKeywordChips)

**Black veil ladder** — `veilA18` `.18` (excel-export, excelImportWizardShared [merged `.15`], SmsAccountKeywordEditor [merged `.20`]) · `veilA22` (excel-export, SmsKeywordChips) · `veilA28` (SmsPermissionCallout)

**Scrims / surface veils** — `scrimSoft` rgba(0,8,20,.35) (accounts, AccountTypeGroupingChrome, AccountCard, LedgerPeriodTotalsRow, pickerSheetStyles) · `sheetScrim` rgba(0,8,20,.45) (BudgetPeriodStepper, AnalysisChrome, fieldStyles, HomePeriodControl, transactionFormLayoutStyles, SmsKeywordChips) · `surfaceVeil55`/`surfaceVeil72` (transactionFormLayoutStyles) · `surfaceHighlightVeil60` (excel-export, excel-import, excel-import-masters) · `sheetDropdownVeil`/`sheetDropdownBg` (SelectField)

**Hue alpha ladders** (same hue as the named base color; alpha suffix = percentage)
- **Primary blue** (28,108,255): `primaryA08` (cardsStatusChrome, excelImportWizardShared, accountNotesPadStyles, TransactionLedgerCard [merged `.10`]) · `primaryA14` (cardsStatusChrome, SmsKeywordChips · *paint: blue count bg*, CardsCycleCard [merged `.16`]) · `primaryA22` (LedgerDaySectionHeader) · `primaryA32` (MultiSelectPillRow, SelectField, selectSheetStyles) · `primaryA40` (CardsCycleCard, AmountCalculator, LedgerPeriodTotalsRow, SmsKeywordChips · *paint: blue border*, cardsStatusChrome/TransactionLedgerCard/SmsCandidateCard [merged `.42`]) · `primaryA50` (hubActionCardTone) · `primaryA55` (cardsStatusChrome, LedgerDaySectionHeader) · `primaryA92` *(paint: solid blue chip fill)*
- **Income green** (61,222,122): `successA07` (cardsStatusChrome) · `successA14` *(paint: green count bg)* · `successA35` (excel-import, DaysPill, AccountCard, hubActionCardTone) · `successA40` (CardsCycleCard, cardsStatusChrome, hubActionCardTone, ManageSortableList · *paint: green border*) · `successA45` (excel-import, cardsStatusChrome, hubActionCardTone) · `successA55` (categories, subcategories)
- **Expense red** (255,122,138): `dangerA08` (cardsStatusChrome) · `dangerA14` (cardsStatusChrome · *paint: red count bg*, excelImportWizardShared [merged `.18`]) · `dangerA35` (DaysPill, AccountCard, excelImportWizardShared) · `dangerA40` (CardsCycleCard, ManageSortableList, excelImportWizardShared, SmsSyncErrorBanner, cardsStatusChrome [merged `.42`]) · `dangerA45` *(paint: red border)* · `dangerA50` (cardsStatusChrome) · `dangerA55` (categories, subcategories, TextField)
- **Slate/transfer** (127,139,164): `slateA12` (SmsKeywordChips) · `slateA18` (DaysPill, ManageSortableList) · `slateA28` (DaysPill) · `slateA40` (ManageSortableList) · `slateA45` (accounts, ManageSortableList, SmsKeywordChips)
- **Orange** (246,128,2): `orangeA14` *(paint: amber count bg)* · `orangeA40` (CardsHubCard, SettingsList) · `orangeA45` (AnalysisChrome, CardsCycleCard, HomePeriodFlowWidget, LedgerPeriodTotalsRow, ManageSortableList, SelectField, TransactionLedgerCard · *paint: amber border*) · `orangeA55` (AnalysisChrome)
- **Purple** (192,132,252): `purpleA35` (transactionFormLayoutStyles, SmsParseCautionStrip) · `purpleA40` *(paint: purple border)* · `purpleA55` (AnalysisChrome)
- **Gold/warning** (200,160,50 & family): `goldA35` (backup-restore, excel-export, full-backup, FullBackupSummaryTables, hubActionCardTone) · `goldA40` (excel-import-masters, hubActionCardTone) · `goldA45` (hubActionCardTone) · `warningDeepA16` (excel-export) · `warningDeepA18` (AttachmentsAllListRow) · `warningLabelWash`/`warningLabelBorder` (TransactionLedgerCard)

**Feature-specific**
- `calendarInflowSoft`/`calendarOutflowSoft`/`calendarInvestSoft` — calendarChrome (re-exported as `CALENDAR_*_SOFT`)
- `dividerSoft` rgba(197,208,224,.28) — LedgerCardActionFooter, LedgerDaySectionHeader, LedgerDaySectionList
- `chipGreenFillOn`/`chipAmberFillOn`/`chipRedFillOn` — *(paint: solid selected-chip fills)*
- `originChipCustomText`/`originChipCustomFill`/`originChipCustomBorder` — ManageSortableList ("custom scope" chip)
- **`filterChipPaint`** export (replaces FilterChipStrip's 36-literal `TONES`) — consumed by `ui/components/FilterChipStrip.tsx`


