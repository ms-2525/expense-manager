/**
 * Phase A UI theme tokens — canonical source: PRD §28.1
 * Tailwind values in tailwind.config.js mirror these.
 *
 * Use these in StyleSheets instead of raw magic numbers for color,
 * type, weight, spacing, and radius.
 */

export const colors = {
  background: '#000814',
  /** Slightly lifted navy for gradients / phone chrome */
  backgroundElevated: '#041028',
  surface: '#0a1f3d',
  surfaceAlt: '#081b36',
  surfaceHighlight: '#0f2a52',
  /**
   * Official action blue — CTA fill, links, AND glow/ring accents.
   * `primaryBright` is the same hex. Do not reintroduce a lighter second
   * blue on everyday chrome (audit #20), including Analysis chips.
   */
  primary: '#1c6cff',
  primaryBright: '#1c6cff',
  primaryGlow: 'rgba(28, 108, 255, 0.35)',
  textPrimary: '#f0f4fa',
  textSoft: '#c5d0e0',
  textMuted: '#7f8ba4',
  textSecondary: '#6d82a0',
  /**
   * Amount polarity + income/expense — one scheme app-wide.
   * Positive amounts and income → green; negative amounts and expense → soft red.
   * Transaction screens should wash the canvas with the matching soft/tint tokens
   * (`moneyFlow` below), not a separate palette.
   */
  moneyPositive: '#3dde7a',
  moneyNegative: '#ff7a8a',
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
  dangerSoft: 'rgba(255, 122, 138, 0.12)',
  successSoft: 'rgba(61, 222, 122, 0.12)',
  primarySoft: 'rgba(28, 108, 255, 0.18)',
  /**
   * Semantic action hues. `Button` chips (and FormFooter, which is three
   * Buttons) use Border + Label on `surface` — never Bg as a solid fill.
   * Caution strips still use the Bg wells.
   * Do not invent gold, Material yellow, pastel chip text, or a second red.
   */
  btnPrimaryBorder: 'rgba(28, 108, 255, 0.45)',
  btnSuccessBg: 'rgba(26, 120, 70, 0.28)',
  btnSuccessBorder: 'rgba(61, 180, 110, 0.38)',
  btnSuccessLabel: '#6bcf8e',
  btnWarningBg: 'rgba(160, 120, 30, 0.22)',
  btnWarningBorder: 'rgba(200, 160, 50, 0.36)',
  btnWarningLabel: '#c9ad55',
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
  accentBlue: '#1c6cff',
  accentGreen: '#00cc4b',
  accentOrange: '#f68002',
  accentPink: '#ff33aa',
  accentRed: '#ff4433',
  accentPurple: '#c084fc',
  /**
   * Same hue as `accentPurple`, one step darker. Transactions tab pill only.
   * Ledger dates / Intelligence groups stay `accentPurple`.
   */
  accentPurpleDeep: '#a56ae8',
  accentBlueSoft: 'rgba(28, 108, 255, 0.18)',
  accentGreenSoft: 'rgba(0, 204, 75, 0.14)',
  accentOrangeSoft: 'rgba(246, 128, 2, 0.16)',
  accentPinkSoft: 'rgba(255, 51, 170, 0.14)',
  accentRedSoft: 'rgba(255, 68, 51, 0.14)',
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
  switchGlyphOn: '#1c6cff',
} as const;

/**
 * Income / expense chrome built from the same green/red as signed amounts.
 * Use for kind chips, labels, and transaction screen/card washes.
 */
export const moneyFlow = {
  income: {
    solid: colors.moneyPositive,
    soft: colors.successSoft,
    border: 'rgba(61, 222, 122, 0.40)',
    /**
     * Full-screen wash for income transaction UI (~2× prior 0.08).
     * Shared app-wide so all type washes stay coherent (ticket 05a).
     */
    screenTint: 'rgba(61, 222, 122, 0.18)',
  },
  expense: {
    solid: colors.moneyNegative,
    soft: colors.dangerSoft,
    border: 'rgba(255, 122, 138, 0.40)',
    /**
     * Full-screen wash for expense transaction UI (~2.5–3× prior 0.08).
     * Stronger than income/transfer so expense reads clearly redder.
     */
    screenTint: 'rgba(255, 122, 138, 0.22)',
  },
  transfer: {
    /** Slate grey — neutral vs income green / expense red (not primary blue). */
    solid: colors.textMuted,
    soft: 'rgba(127, 139, 164, 0.18)',
    border: 'rgba(127, 139, 164, 0.40)',
    /** Full-screen wash for transfer transaction UI. */
    screenTint: 'rgba(127, 139, 164, 0.16)',
  },
} as const;

export type MoneyFlowKind = keyof typeof moneyFlow;

/** Settings section accents — Copilot category-chip palette. */
export const settingsSectionAccents = {
  data: {
    solid: colors.accentBlue,
    soft: colors.accentBlueSoft,
    border: 'rgba(28, 108, 255, 0.35)',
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
  /** Tags well icon on MultiSelectPillRow. */
  tags: 22,
  /** Header ring glyphs (Add / Search / Back / SMS) + period steppers. */
  header: 22,
  /** › / ▼ on cards, settings, Excel, forms. */
  chevron: 18,
  /** Empty-state + Excel / backup action wells. */
  empty: 28,
  /** Close X (search, filter, Excel file, chips, field clear). */
  close: 18,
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
