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
} as const;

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
