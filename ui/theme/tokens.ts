/**
 * Phase A UI theme tokens — canonical source: PRD §28.1
 * Tailwind colors in tailwind.config.js mirror these values.
 */
export const colors = {
  background: '#000814',
  surface: '#0a1f3d',
  surfaceAlt: '#081b36',
  primary: '#1c6cff',
  textPrimary: '#f0f4fa',
  textMuted: '#7f8ba4',
  textSecondary: '#6d82a0',
  moneyPositive: '#3dde7a',
  moneyNegative: '#ff7a8a',
} as const;

export const radii = {
  card: 14,
  pill: 9999,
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
  extraBottomPadding: 10,
} as const;
