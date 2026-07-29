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
  primary: '#1c6cff',
  primaryBright: '#3d82ff',
  primaryGlow: 'rgba(28, 108, 255, 0.35)',
  textPrimary: '#f0f4fa',
  textSoft: '#c5d0e0',
  textMuted: '#7f8ba4',
  textSecondary: '#6d82a0',
  moneyPositive: '#3dde7a',
  moneyNegative: '#ff7a8a',
  moneyNeutral: '#f0f4fa',
  stroke: 'rgba(255, 255, 255, 0.07)',
  strokeStrong: 'rgba(255, 255, 255, 0.12)',
  dangerSoft: 'rgba(255, 122, 138, 0.12)',
  successSoft: 'rgba(61, 222, 122, 0.12)',
  primarySoft: 'rgba(28, 108, 255, 0.18)',
  /**
   * Semantic footer buttons (Cancel / Save / Delete) — soft wells + calm labels.
   * Avoid neon solid fills on the dark canvas; keep hue for meaning only.
   */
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
   * Copilot Money accents (design-app extract) — section chips / Settings groups.
   * Keep soft companions for wells so the dark navy canvas stays readable.
   */
  accentBlue: '#1c6cff',
  accentGreen: '#00cc4b',
  accentOrange: '#f68002',
  accentPink: '#ff33aa',
  accentRed: '#ff4433',
  accentBlueSoft: 'rgba(28, 108, 255, 0.18)',
  accentGreenSoft: 'rgba(0, 204, 75, 0.14)',
  accentOrangeSoft: 'rgba(246, 128, 2, 0.16)',
  accentPinkSoft: 'rgba(255, 51, 170, 0.14)',
  accentRedSoft: 'rgba(255, 68, 51, 0.14)',
  /**
   * Switch — on/off must read as different states at a glance.
   * Off: dark well + muted thumb (inactive).
   * On: clear blue track + white thumb (active), softer than primary.
   */
  switchTrackOff: '#243044',
  switchTrackOn: '#5b8fd4',
  switchThumbOff: '#8b97ab',
  switchThumbOn: '#ffffff',
} as const;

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
 * Type scale (px). Prefer semantic keys over raw fontSize numbers.
 *
 * | key        | size | Typical use              |
 * |------------|------|--------------------------|
 * | xs         | 10   | Tab bar labels           |
 * | '2xs'      | 11   | Micro labels             |
 * | sm         | 12   | Captions, uppercase meta |
 * | md         | 13   | Field labels, hints      |
 * | base       | 14   | Secondary body           |
 * | body       | 15   | Primary body / subtitles |
 * | lg         | 16   | Strong body, inputs, CTA |
 * | title      | 17   | Empty-state titles       |
 * | xl         | 18   | Section / nav headers    |
 * | '2xl'      | 20   | Emphasis title           |
 * | '3xl'      | 22   | Large money              |
 * | '4xl'      | 24   | Screen titles            |
 * | '5xl'      | 28   | Onboarding hero          |
 */
export const fontSize = {
  xs: 10,
  '2xs': 11,
  sm: 12,
  md: 13,
  base: 14,
  body: 15,
  lg: 16,
  title: 17,
  xl: 18,
  '2xl': 20,
  '3xl': 22,
  '4xl': 24,
  '5xl': 28,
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
  4: 4,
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
 * Extra bottom breathing room above Android gesture pill / home indicator.
 * Medium (~10px) — on top of system safe-area insets.
 */
export const layout = {
  extraBottomPadding: space[10],
} as const;
