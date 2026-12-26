/**
 * Phase A UI theme tokens — canonical source: PRD §28.1
 * Tailwind values in tailwind.config.js mirror these.
 *
 * Use these in StyleSheets instead of raw magic numbers for color,
 * type, weight, spacing, and radius.
 *
 * Action blue is two roles (fill vs on-navy ink), then role aliases + rgba
 * ladders in this file. Do not add a colour library.
 */

/** Pixel-identical `#RRGGBB` → `rgba(r, g, b, a)` (spaces after commas). */
export function rgbaFromHex(
  hex: string,
  alpha: number,
  fractionDigits = 2,
): string {
  if (!/^#[0-9a-fA-F]{6}$/.test(hex)) {
    throw new Error(`rgbaFromHex expected #RRGGBB, got ${JSON.stringify(hex)}`);
  }
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha.toFixed(fractionDigits)})`;
}

const PRIMARY = '#1d4ed8';
const PRIMARY_INK = '#6bb6ff';
const MONEY_POSITIVE = '#3dde7a';
const MONEY_NEGATIVE = '#ff7a8a';
const TEXT_MUTED = '#7f8ba4';
const ACCENT_ORANGE = '#f68002';
const ACCENT_PINK_DEEP = '#c9288a';
/** Light pink ring + grain count label (pairs with `budgetOverPink` on bars). */
const BUDGET_OVER_PINK_LIGHT = '#e890c8';
/** Light red ring on over-cap grain counts (pairs with `accentRed` label). */
const BUDGET_EXCEEDED_LIGHT = '#ff9988';

export const colors = {
  background: '#000814',
  /** Slightly lifted navy for gradients / phone chrome */
  backgroundElevated: '#041028',
  surface: '#0a1f3d',
  surfaceAlt: '#081b36',
  surfaceHighlight: '#0f2a52',
  /**
   * Action fill — solid account pills, selected FilterChip, Home tab face.
   * On-navy labels, outline chips, and Button text use `primaryInk`.
   */
  primary: PRIMARY,
  /**
   * Action ink — labels, icons, dashed buttons, Analysis idle chips on navy.
   * Ice so small type stays readable; do not use as a solid chip fill.
   */
  primaryInk: PRIMARY_INK,
  primaryGlow: rgbaFromHex(PRIMARY_INK, 0.35),
  textPrimary: '#f0f4fa',
  textSoft: '#c5d0e0',
  textMuted: TEXT_MUTED,
  textSecondary: '#6d82a0',
  /**
   * Amount polarity + income/expense — one scheme app-wide.
   * Positive amounts and income → green; negative amounts and expense → soft red.
   * Transaction screens should wash the canvas with the matching soft/tint tokens
   * (`moneyFlow` below), not a separate palette.
   */
  moneyPositive: MONEY_POSITIVE,
  moneyNegative: MONEY_NEGATIVE,
  moneyNeutral: '#f0f4fa',
  /**
   * ReconciledCheckBadge fill (Home Last-txn + ledger kind row).
   */
  reconciledMark: '#157a3d',
  stroke: 'rgba(255, 255, 255, 0.07)',
  strokeStrong: 'rgba(255, 255, 255, 0.12)',
  /**
   * Form control outline (TextField, Amount, Date, Select, emoji icon).
   * Brighter than strokeStrong so fields read clearly on the navy canvas.
   */
  fieldBorder: 'rgba(255, 255, 255, 0.26)',
  dangerSoft: rgbaFromHex(MONEY_NEGATIVE, 0.12),
  successSoft: rgbaFromHex(MONEY_POSITIVE, 0.12),
  primarySoft: rgbaFromHex(PRIMARY_INK, 0.18),
  /**
   * Semantic action hues. `Button` chips (and FormFooter, which is three
   * Buttons) use Border + Label on `surface` — never Bg as a solid fill.
   * Caution strips still use the Bg wells.
   * Do not invent gold, Material yellow, pastel chip text, or a second red.
   */
  btnPrimaryBorder: rgbaFromHex(PRIMARY_INK, 0.45),
  btnSuccessBg: 'rgba(26, 120, 70, 0.28)',
  btnSuccessBorder: 'rgba(61, 180, 110, 0.38)',
  btnSuccessLabel: '#6bcf8e',
  btnWarningBg: 'rgba(160, 120, 30, 0.22)',
  btnWarningBorder: 'rgba(200, 160, 50, 0.36)',
  btnWarningLabel: '#c9ad55',
  /** Budget 91–100% count / % pills — paired like success / warning chrome. */
  btnBudgetOverPinkBg: 'rgba(100, 25, 70, 0.22)',
  btnBudgetOverPinkBorder: rgbaFromHex(BUDGET_OVER_PINK_LIGHT, 0.38),
  /** Budget over-cap count / % pills — paired like success / warning chrome. */
  btnBudgetExceededBg: 'rgba(140, 35, 25, 0.22)',
  btnBudgetExceededBorder: rgbaFromHex(BUDGET_EXCEEDED_LIGHT, 0.38),
  btnDangerBg: 'rgba(160, 50, 65, 0.26)',
  btnDangerBorder: 'rgba(220, 100, 115, 0.36)',
  btnDangerLabel: '#e88996',
  /** Warning / confirm dialog chrome */
  dialogBackdrop: 'rgba(0, 8, 20, 0.72)',
  dialogAccentWarning: 'rgba(200, 160, 50, 0.55)',
  dialogAccentDanger: 'rgba(220, 100, 115, 0.55)',
  /**
   * Copilot Money accents (design-app extract) — section chips / Settings groups
   * / floating tab pills (`tabBarItemPaint`). Keep soft companions for wells.
   * Violet = floating category chip purple (Refero Copilot tags / design-app “purple”).
   * Do not use `accentRed` on the tab bar (overspend / danger only).
   */
  accentBlue: PRIMARY,
  accentGreen: '#00cc4b',
  accentOrange: ACCENT_ORANGE,
  accentPink: '#ff33aa',
  accentRed: '#ff4433',
  accentPurple: '#c084fc',
  /**
   * Same hue as `accentPurple`, one step darker. Transactions tab pill only.
   * Ledger dates / Intelligence groups stay `accentPurple`.
   */
  accentPurpleDeep: '#a56ae8',
  accentBlueSoft: rgbaFromHex(PRIMARY_INK, 0.18),
  accentGreenSoft: 'rgba(0, 204, 75, 0.14)',
  accentOrangeSoft: 'rgba(246, 128, 2, 0.16)',
  accentPinkSoft: 'rgba(255, 51, 170, 0.14)',
  /** Budget 91–100% — dark pink (not expense red or over-cap accent red). */
  budgetOverPink: ACCENT_PINK_DEEP,
  budgetOverPinkLight: BUDGET_OVER_PINK_LIGHT,
  budgetExceededLight: BUDGET_EXCEEDED_LIGHT,
  budgetOverPinkSoft: rgbaFromHex(ACCENT_PINK_DEEP, 0.14),
  budgetOverPinkA45: rgbaFromHex(ACCENT_PINK_DEEP, 0.45),
  accentRedSoft: 'rgba(255, 68, 51, 0.14)',
  accentRedA45: rgbaFromHex('#ff4433', 0.45),
  accentPurpleSoft: 'rgba(192, 132, 252, 0.16)',
  /**
   * Switch — on/off must read as different states at a glance.
   * Off: inset well + muted thumb. On: soft blue track + white thumb + glow.
   * Keep on-track softer than `primary` (PRD §28).
   */
  switchTrackOff: '#1c2a42',
  switchTrackOn: '#4a8ae8',
  switchTrackBorderOff: 'rgba(255, 255, 255, 0.14)',
  switchTrackBorderOn: 'rgba(120, 175, 255, 0.55)',
  /** Light knob off-state so it reads on the dark track (not surface navy). */
  switchThumbOff: '#dce3ed',
  switchThumbOn: '#ffffff',
  switchThumbBorderOff: 'rgba(255, 255, 255, 0.35)',
  switchThumbBorderOn: 'rgba(255, 255, 255, 0.85)',
  switchGlyphOff: '#5c6d86',
  switchGlyphOn: PRIMARY,

  /* ---------------------------------------------------------------------
   * Consolidation block (2026-08-26 color audit): literals below were
   * previously re-typed across screens; values are byte-identical to what
   * shipped before, only the definition site moved here.
   * ------------------------------------------------------------------- */

  /** Pure black — icon/card shadows and the fullscreen attachment viewer canvas. */
  shadow: '#000000',
  /**
   * White painted ON a saturated fill: solid-chip/button labels and glyphs,
   * plus the floating tab bar's white glow shadow.
   */
  onPrimaryLabel: '#ffffff',

  /**
   * White alpha ladder — subtle row/well fills and light borders that were
   * copy-pasted across chrome. `whiteA14` intentionally shares the
   * `switchTrackBorderOff` value (general-fill alias, documented).
   */
  whiteA05: 'rgba(255, 255, 255, 0.05)',
  whiteA08: 'rgba(255, 255, 255, 0.08)',
  whiteA14: 'rgba(255, 255, 255, 0.14)',
  whiteA22: 'rgba(255, 255, 255, 0.22)',
  whiteA28: 'rgba(255, 255, 255, 0.28)',
  whiteA40: 'rgba(255, 255, 255, 0.40)',
  whiteA45: 'rgba(255, 255, 255, 0.45)',
  whiteA55: 'rgba(255, 255, 255, 0.55)',
  whiteA72: 'rgba(255, 255, 255, 0.72)',

  /** Black alpha ladder — inner-well shading on small wells/badges. */
  veilA18: 'rgba(0, 0, 0, 0.18)',
  veilA22: 'rgba(0, 0, 0, 0.22)',
  veilA28: 'rgba(0, 0, 0, 0.28)',

  /** Scrims & surface veils — dimmer companions of `dialogBackdrop`/surfaces. */
  scrimSoft: 'rgba(0, 8, 20, 0.35)',
  sheetScrim: 'rgba(0, 8, 20, 0.45)',
  /** `surface` (#0a1f3d) at reduced alpha — sticky form chrome. */
  surfaceVeil55: 'rgba(10, 31, 61, 0.55)',
  surfaceVeil72: 'rgba(10, 31, 61, 0.72)',
  /** `surfaceHighlight` (#0f2a52) veil — Excel/import table headers. */
  surfaceHighlightVeil60: 'rgba(15, 42, 82, 0.60)',
  /** SelectField dropdown canvas pair. */
  sheetDropdownVeil: 'rgba(20, 28, 42, 0.72)',
  sheetDropdownBg: 'rgba(28, 34, 48, 0.85)',

  /**
   * Fill-blue alpha ladder (same RGB as `PRIMARY`).
   * On-navy glow/well/button ring: `primarySoft` / `primaryGlow` /
   * `btnPrimaryBorder` derive from `PRIMARY_INK`.
   */
  primaryA08: rgbaFromHex(PRIMARY, 0.08),
  primaryA14: rgbaFromHex(PRIMARY, 0.14),
  primaryA22: rgbaFromHex(PRIMARY, 0.22),
  primaryA32: rgbaFromHex(PRIMARY, 0.32),
  primaryA40: rgbaFromHex(PRIMARY, 0.4),
  primaryA50: rgbaFromHex(PRIMARY, 0.5),
  primaryA55: rgbaFromHex(PRIMARY, 0.55),
  primaryA92: rgbaFromHex(PRIMARY, 0.92),

  /**
   * Income-green ladder (same 61,222,122 as `moneyPositive`).
   * Existing rungs: `successSoft` .12, `moneyFlow.income.border` .40,
   * `moneyFlow.income.screenTint` .18. `successA40` intentionally shares the
   * income-border value (neutral alias for status chips/cards).
   */
  successA07: rgbaFromHex(MONEY_POSITIVE, 0.07),
  successA14: rgbaFromHex(MONEY_POSITIVE, 0.14),
  successA35: rgbaFromHex(MONEY_POSITIVE, 0.35),
  successA40: rgbaFromHex(MONEY_POSITIVE, 0.4),
  successA45: rgbaFromHex(MONEY_POSITIVE, 0.45),
  successA55: rgbaFromHex(MONEY_POSITIVE, 0.55),

  /**
   * Expense-red ladder (same 255,122,138 as `moneyNegative`).
   * Existing rungs: `dangerSoft` .12, `moneyFlow.expense.border` .40,
   * `moneyFlow.expense.screenTint` .22. `dangerA40` intentionally shares the
   * expense-border value (neutral alias for status chips/cards).
   */
  dangerA08: rgbaFromHex(MONEY_NEGATIVE, 0.08),
  dangerA14: rgbaFromHex(MONEY_NEGATIVE, 0.14),
  dangerA35: rgbaFromHex(MONEY_NEGATIVE, 0.35),
  dangerA40: rgbaFromHex(MONEY_NEGATIVE, 0.4),
  dangerA45: rgbaFromHex(MONEY_NEGATIVE, 0.45),
  dangerA50: rgbaFromHex(MONEY_NEGATIVE, 0.5),
  dangerA55: rgbaFromHex(MONEY_NEGATIVE, 0.55),

  /**
   * Slate ladder (same 127,139,164 as `textMuted` / transfer flow).
   * `slateA18`/`slateA40` intentionally share `moneyFlow.transfer` values.
   */
  slateA12: rgbaFromHex(TEXT_MUTED, 0.12),
  slateA18: rgbaFromHex(TEXT_MUTED, 0.18),
  slateA28: rgbaFromHex(TEXT_MUTED, 0.28),
  slateA40: rgbaFromHex(TEXT_MUTED, 0.4),
  slateA45: rgbaFromHex(TEXT_MUTED, 0.45),

  /** Orange ladder (same 246,128,2 as `accentOrange`). */
  orangeA14: rgbaFromHex(ACCENT_ORANGE, 0.14),
  orangeA40: rgbaFromHex(ACCENT_ORANGE, 0.4),
  orangeA45: rgbaFromHex(ACCENT_ORANGE, 0.45),
  orangeA55: rgbaFromHex(ACCENT_ORANGE, 0.55),

  /** Purple ladder (same 192,132,252 as `accentPurple`). */
  purpleA35: 'rgba(192, 132, 252, 0.35)',
  purpleA40: 'rgba(192, 132, 252, 0.40)',
  purpleA55: 'rgba(192, 132, 252, 0.55)',

  /** Gold ladder (same 200,160,50 family as warning chrome). */
  goldA35: 'rgba(200, 160, 50, 0.35)',
  goldA40: 'rgba(200, 160, 50, 0.40)',
  goldA45: 'rgba(200, 160, 50, 0.45)',
  /** Deep warning well (same 160,120,30 as `btnWarningBg`). */
  warningDeepA16: 'rgba(160, 120, 30, 0.16)',
  warningDeepA18: 'rgba(160, 120, 30, 0.18)',
  /** `btnWarningLabel` hue (#c9ad55 = 201,173,85) as wash + border. */
  warningLabelWash: 'rgba(201, 173, 85, 0.14)',
  warningLabelBorder: 'rgba(201, 173, 85, 0.42)',

  /** Analysis calendar day-cell softs (inflow / outflow / investment). */
  calendarInflowSoft: rgbaFromHex(MONEY_POSITIVE, 0.26),
  calendarOutflowSoft: rgbaFromHex(MONEY_NEGATIVE, 0.28),
  calendarInvestSoft: rgbaFromHex(ACCENT_ORANGE, 0.3),

  /** Subtle divider line — `textSoft` hue at low alpha (ledger/grouping). */
  dividerSoft: 'rgba(197, 208, 224, 0.28)',

  /** Solid fill of a selected FilterChip (bgOn) — green/amber/red tones. */
  chipGreenFillOn: 'rgba(26, 150, 80, 0.95)',
  chipAmberFillOn: 'rgba(200, 100, 0, 0.95)',
  chipRedFillOn: 'rgba(200, 60, 75, 0.95)',
  chipHotRedFillOn: 'rgba(255, 68, 51, 0.95)',
  chipBudgetOverPinkFillOn: rgbaFromHex(ACCENT_PINK_DEEP, 0.95),

  /** Account-notes notepad canvas — darker navy than `surface` (prototype B). */
  notesPadCanvas: '#071526',
  /** Inactive floating-tab pill face — near-black, not `colors.background`. */
  tabBarPillBlack: '#0b0d12',
  /** Global-scope transfer amount: grey a step brighter than `textMuted`. */
  transferNeutralAmount: '#b6c0d4',
  /** Manage-lists "custom scope" origin chip (light-blue triplet). */
  originChipCustomText: '#7ec4ff',
  originChipCustomFill: 'rgba(77, 163, 255, 0.16)',
  originChipCustomBorder: 'rgba(77, 163, 255, 0.48)',
} as const;

/**
 * FilterChipStrip tone palette — extracted from `ui/components/FilterChipStrip.tsx`
 * during the 2026-08-26 color consolidation. Idle chips are outline-on-surface
 * (`bg: 'transparent'`); selected chips get a solid tone fill with white labels.
 * Keys mirror the component's `FilterChipTone` union.
 */
export const filterChipPaint = {
  blue: {
    border: colors.btnPrimaryBorder,
    bg: 'transparent',
    label: colors.primaryInk,
    countBg: colors.primarySoft,
    countText: colors.primaryInk,
    borderOn: colors.primary,
    bgOn: colors.primaryA92,
    labelOn: colors.onPrimaryLabel,
    countBgOn: colors.whiteA22,
    countTextOn: colors.onPrimaryLabel,
  },
  green: {
    border: colors.successA40,
    bg: 'transparent',
    label: colors.moneyPositive,
    countBg: colors.successA14,
    countText: colors.moneyPositive,
    borderOn: colors.moneyPositive,
    bgOn: colors.chipGreenFillOn,
    labelOn: colors.onPrimaryLabel,
    countBgOn: colors.whiteA22,
    countTextOn: colors.onPrimaryLabel,
  },
  amber: {
    border: colors.orangeA45,
    bg: 'transparent',
    label: colors.accentOrange,
    countBg: colors.orangeA14,
    countText: colors.accentOrange,
    borderOn: colors.accentOrange,
    bgOn: colors.chipAmberFillOn,
    labelOn: colors.onPrimaryLabel,
    countBgOn: colors.whiteA22,
    countTextOn: colors.onPrimaryLabel,
  },
  red: {
    border: colors.dangerA45,
    bg: 'transparent',
    label: colors.moneyNegative,
    countBg: colors.dangerA14,
    countText: colors.moneyNegative,
    borderOn: colors.moneyNegative,
    bgOn: colors.chipRedFillOn,
    labelOn: colors.onPrimaryLabel,
    countBgOn: colors.whiteA22,
    countTextOn: colors.onPrimaryLabel,
  },
  /** Budget 91–100% — dark pink (Cards overdue keeps `red`). */
  pink: {
    border: colors.btnBudgetOverPinkBorder,
    bg: 'transparent',
    label: colors.budgetOverPinkLight,
    countBg: colors.budgetOverPinkSoft,
    countText: colors.budgetOverPinkLight,
    borderOn: colors.budgetOverPinkLight,
    bgOn: colors.chipBudgetOverPinkFillOn,
    labelOn: colors.onPrimaryLabel,
    countBgOn: colors.whiteA22,
    countTextOn: colors.onPrimaryLabel,
  },
  /** Budget over-cap — light red ring like green `successA40`. */
  hotRed: {
    border: colors.btnBudgetExceededBorder,
    bg: 'transparent',
    label: colors.budgetExceededLight,
    countBg: colors.accentRedSoft,
    countText: colors.budgetExceededLight,
    borderOn: colors.budgetExceededLight,
    bgOn: colors.chipHotRedFillOn,
    labelOn: colors.onPrimaryLabel,
    countBgOn: colors.whiteA22,
    countTextOn: colors.onPrimaryLabel,
  },
  /** Intelligence — Cards Trackers cycle + other tracker chips. */
  purple: {
    border: colors.purpleA40,
    bg: 'transparent',
    label: colors.accentPurple,
    countBg: colors.accentPurpleSoft,
    countText: colors.accentPurple,
    borderOn: colors.accentPurple,
    bgOn: colors.accentPurple,
    labelOn: colors.background,
    countBgOn: colors.whiteA22,
    countTextOn: colors.background,
  },
} as const;

/**
 * Income / expense chrome built from the same green/red as signed amounts.
 * Use for kind chips, labels, and transaction screen/card washes.
 */
export const moneyFlow = {
  income: {
    solid: colors.moneyPositive,
    soft: colors.successSoft,
    border: colors.successA40,
    /**
     * Full-screen wash for income transaction UI (~2× prior 0.08).
     * Shared app-wide so all type washes stay coherent (ticket 05a).
     */
    screenTint: rgbaFromHex(MONEY_POSITIVE, 0.18),
  },
  expense: {
    solid: colors.moneyNegative,
    soft: colors.dangerSoft,
    border: colors.dangerA40,
    /**
     * Full-screen wash for expense transaction UI (~2.5–3× prior 0.08).
     * Stronger than income/transfer so expense reads clearly redder.
     */
    screenTint: rgbaFromHex(MONEY_NEGATIVE, 0.22),
  },
  transfer: {
    /** Slate grey — neutral vs income green / expense red (not primary blue). */
    solid: colors.textMuted,
    soft: colors.slateA18,
    border: colors.slateA40,
    /** Full-screen wash for transfer transaction UI. */
    screenTint: rgbaFromHex(TEXT_MUTED, 0.16),
  },
} as const;

export type MoneyFlowKind = keyof typeof moneyFlow;

/** Settings section accents — Copilot category-chip palette. */
export const settingsSectionAccents = {
  data: {
    solid: colors.primaryInk,
    soft: colors.accentBlueSoft,
    border: colors.primaryGlow,
  },
  display: {
    solid: colors.accentOrange,
    soft: colors.accentOrangeSoft,
    border: 'rgba(246, 128, 2, 0.35)',
  },
  masters: {
    solid: colors.accentGreen,
    soft: colors.accentGreenSoft,
    border: 'rgba(0, 204, 75, 0.32)',
  },
  /** Recurring + SMS Helper (prototype/sms-helper Intelligence group). */
  intelligence: {
    solid: colors.accentPurple,
    soft: colors.accentPurpleSoft,
    border: 'rgba(192, 132, 252, 0.32)',
  },
  soon: {
    solid: colors.accentPink,
    soft: colors.accentPinkSoft,
    border: 'rgba(255, 51, 170, 0.28)',
  },
} as const;

export type SettingsSectionAccent =
  (typeof settingsSectionAccents)[keyof typeof settingsSectionAccents];

export const radii = {
  card: 18,
  pill: 9999,
  /** Compact icon wells / chips / fields */
  sm: 12,
  md: 14,
} as const;

/**
 * Diagonal card fills (prototype master-scope / manage rows).
 * Use via `GradientSurface` + `expo-linear-gradient` — RN cannot paint CSS gradients on View.
 *
 * | variant | Use |
 * |---------|-----|
 * | custom  | User masters, account cards, default list chrome |
 * | system  | System rows (Others, system account types) — cooler slate, not navy-blue |
 * | surface | Generic elevated panels (Settings group shells) |
 *
 * Direction ≈ CSS `linear-gradient(145deg, …)` → top-left → bottom-right.
 */
export const cardGradients = {
  custom: {
    colors: ['rgba(20, 52, 95, 0.98)', 'rgba(8, 27, 54, 1)'] as const,
    borderColor: 'rgba(77, 163, 255, 0.38)',
    start: { x: 0, y: 0 } as const,
    end: { x: 1, y: 1 } as const,
  },
  /** Home account card whose last transaction is reconciled — green-tinted navy. */
  reconciled: {
    colors: ['rgba(14, 58, 38, 0.98)', 'rgba(8, 32, 26, 1)'] as const,
    borderColor: rgbaFromHex(MONEY_POSITIVE, 0.38),
    start: { x: 0, y: 0 } as const,
    end: { x: 1, y: 1 } as const,
  },
  system: {
    colors: ['rgba(72, 82, 100, 0.42)', 'rgba(36, 44, 58, 0.88)'] as const,
    borderColor: 'rgba(127, 139, 164, 0.42)',
    start: { x: 0, y: 0 } as const,
    end: { x: 1, y: 1 } as const,
  },
  surface: {
    colors: ['rgba(15, 42, 82, 0.96)', 'rgba(8, 27, 54, 0.99)'] as const,
    borderColor: colors.strokeStrong,
    start: { x: 0, y: 0 } as const,
    end: { x: 1, y: 1 } as const,
  },
} as const;

export type CardGradientVariant = keyof typeof cardGradients;

/**
 * Full-screen canvas wash (prototype phone shell).
 * Subtle vertical lift at top → deep navy — do not use strong radial page glow in-app.
 */
export const screenCanvasGradient = {
  colors: [colors.backgroundElevated, colors.background, '#00050d'] as const,
  locations: [0, 0.28, 1] as const,
  start: { x: 0.5, y: 0 } as const,
  end: { x: 0.5, y: 1 } as const,
} as const;

/**
 * Type scale (px). Prefer semantic keys over raw fontSize numbers.
 *
 * App-wide hard lock: system / OEM font scale is ignored so Samsung vs Vivo
 * "Standard" sizes match these tokens (see plugins/withLockFontScale.js +
 * patches/react-native+0.86.2.patch). Do not re-enable allowFontScaling
 * globally without product approval.
 *
 * | key        | size | Typical use              |
 * |------------|------|--------------------------|
 * | xs         | 10   | Tab bar labels           |
 * | '2xs'      | 11   | Micro labels             |
 * | sm         | 12   | Captions, bracket hints  |
 * | md         | 13   | Dense secondary UI       |
 * | base       | 14   | Secondary body           |
 * | fieldLabel | 14   | Form field titles only   |
 * | body       | 15   | Primary body / subtitles |
 * | input      | 16   | Form field values (only) |
 * | lg         | 16   | Strong body, CTA         |
 * | title      | 17   | Empty-state titles       |
 * | xl         | 18   | Section / nav headers    |
 * | '2xl'      | 20   | Emphasis title           |
 * | '3xl'      | 22   | Large money              |
 * | '4xl'      | 24   | Screen titles / form amount |
 * | emoji      | 24   | Master/account emoji     |
 * | '5xl'      | 28   | Onboarding / calculator result |
 *
 * Form fields (TextField, SelectField, AmountField, DateField, …):
 * - titles → `FieldLabel` / `fontSize.fieldLabel` (never hardcode)
 * - title → control gap → `FieldLabel` margin only (`space[3]`; never parent gap)
 * - values → `fontSize.input` + `fieldValueTypography` via `fieldStyles`
 * Change those keys once to restyle every form.
 *
 * Emoji glyphs (preview wells, list rows, cards, quick picks) use
 * `fontSize.emoji` only — never hardcode a glyph size.
 * Calendar outline icons use `iconSize.calendar`.
 */
export const fontSize = {
  xs: 10,
  '2xs': 11,
  sm: 12,
  md: 13,
  base: 14,
  /** Field name above inputs — single source via FieldLabel. */
  fieldLabel: 14,
  body: 15,
  /** Form control value text — single source of truth for all field components. */
  input: 16,
  lg: 16,
  title: 17,
  xl: 18,
  '2xl': 20,
  '3xl': 22,
  '4xl': 24,
  /** Single emoji glyph — wells, lists, ledger, picker (app-wide). */
  emoji: 24,
  '5xl': 28,
} as const;

/**
 * Vector icon glyph sizes (Ionicons, etc.). Prefer these over magic numbers.
 */
export const iconSize = {
  /** Calendar affordance on DateField + period pickers. */
  calendar: 24,
  /** Calendar/clock well on DateField + TimeField. */
  fieldAffordance: 24,
  /** Calculator affordance on AmountField. */
  calculator: 22,
  /** Digit-key icons on the amount keypad + Remarks suggestion tick. */
  calculatorKey: 26,
  /** Tags well icon on MultiSelectPillRow. */
  tags: 22,
  /** Header ring glyphs (Add / Search / Back / SMS) + period steppers. */
  header: 22,
  /**
   * Tab-bar glyphs + the same 20px family: credit-card badge, manage ☰.
   * Do not bump these to `header` 22.
   */
  tab: 20,
  /** › / ▼ on cards, settings, Excel, forms. */
  chevron: 18,
  /** Empty-state + Excel / backup action wells. */
  empty: 28,
  /** Close X (search, filter, Excel file, chips, field clear). */
  close: 18,
  /** Fullscreen missing-file hero (black canvas — not `empty` 28). */
  mediaHero: 40,
  /** Fullscreen PDF / other-file hero. */
  mediaHeroLg: 48,
} as const;

/**
 * Spacing scale (px). 4px grid with half-steps where UI needs them.
 * Use for padding, margin, gap — not for unrelated dimensions unless they match.
 *
 * Usage: `padding: space[16]`, `gap: space[12]`, `marginTop: space[8]`
 */
export const space = {
  0: 0,
  2: 2,
  3: 3,
  4: 4,
  5: 5,
  6: 6,
  8: 8,
  10: 10,
  12: 12,
  14: 14,
  16: 16,
  20: 20,
  22: 22,
  24: 24,
  32: 32,
  36: 36,
  40: 40,
  44: 44,
  48: 48,
  52: 52,
  72: 72,
} as const;

export const fonts = {
  regular: 'Manrope_400Regular',
  medium: 'Manrope_500Medium',
  semibold: 'Manrope_600SemiBold',
  bold: 'Manrope_700Bold',
  extrabold: 'Manrope_800ExtraBold',
} as const;

/**
 * Shared text recipes — secondary lines and the title that sits above them.
 *
 * **subtext** = category manage-list subtitle (canonical): regular · sm (12) · textSoft.
 * **titleAboveSubtext** = primary line over that subtext: always **subtext + 3px**
 *   (12 → 15 = `fontSize.body`), semibold, textPrimary.
 */
export const textStyles = {
  subtext: {
    fontFamily: fonts.regular,
    fontSize: fontSize.sm,
    color: colors.textSoft,
  },
  /** Title / field primary label when a subtext line sits under it (subtext size + 3). */
  titleAboveSubtext: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.body, // fontSize.sm + 3 → 15
    color: colors.textPrimary,
  },
  /**
   * Running balance after a line — account ledger cards + transaction detail.
   * Base sm; detail hero may bump +1 for density next to account names.
   */
  runningBalance: {
    fontFamily: fonts.medium,
    fontSize: fontSize.sm,
    color: colors.accentPurple,
    textAlign: 'right' as const,
  },
  /**
   * Account name on SMS inbox chip and posted txn list pills
   * (global tab, search, Analysis, catch-up, Excel preview).
   * Colour stays on the card (filled pill vs archived grey).
   */
  accountNamePill: {
    fontFamily: fonts.extrabold,
    fontSize: fontSize.md, // 13
  },
} as const;

/**
 * Extra bottom breathing room above Android gesture pill / home indicator.
 * On top of system safe-area insets.
 *
 * `screenHorizontalPadding` — single L/R inset from the phone edge for all
 * screens, forms, and full-bleed list chrome. Change once here.
 */
export const layout = {
  extraBottomPadding: 5,
  /**
   * Bottom breathing room inside every screen's scroll/list content, above the
   * safe area (and above the floating tab bar on tab roots). One value app-wide
   * so short and long pages end with the same gap.
   */
  screenBottomPadding: space[20],
  /** Left/right gap from the phone edge (Screen default, forms, ledger bleed). */
  screenHorizontalPadding: space[12],
  /**
   * Equal gap on both sides of a page title in the header bar:
   * back control → title, and title → trailing actions.
   * Title shrinks to fit inside the remaining middle width.
   * Applied via HeaderBackButton margin + headerRightContainerStyle.
   */
  headerTitleSideGap: space[5],
  /** Width of calendar/clock wells on DateField + TimeField. */
  fieldAffordanceWidth: 42,
  /** Horizontal padding inside form field value areas. */
  fieldInputPaddingHorizontal: space[10],
} as const;
