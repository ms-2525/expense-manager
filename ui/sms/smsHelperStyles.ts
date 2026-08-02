/**
 * SMS Helper settings type scale — one hierarchy for the whole screen.
 *
 * | Level | Use                         | Token / recipe              |
 * |-------|-----------------------------|-----------------------------|
 * | title | Section / account names     | textStyles.titleAboveSubtext (15 semibold) |
 * | meta  | Count in title “(10)”       | body 15 · muted · semibold  |
 * | body  | Hints, details, footnotes   | textStyles.subtext (12 regular soft) |
 * | chip  | Keyword / date chips        | sm 12 · semibold            |
 * | badge | Status pill, group labels   | xs 10 · extrabold uppercase |
 * | action| Grant / Open / Rescan labels| md 13 · bold                |
 *
 * Prefer these over one-off fontSize picks so the screen stays consistent.
 */

import { StyleSheet } from 'react-native';

import {
  colors,
  fonts,
  fontSize,
  radii,
  space,
  textStyles,
} from '@/ui/theme/tokens';

export const smsHelperText = StyleSheet.create({
  /** Expense keywords, account name, permission label. */
  title: {
    ...textStyles.titleAboveSubtext,
  },
  /** “(10)” after a title — same size, muted. */
  titleMeta: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.body,
    color: colors.textMuted,
  },
  /** Section detail, page hint, empty copy, footnotes. */
  body: {
    ...textStyles.subtext,
    lineHeight: 18,
  },
  bodyStrong: {
    fontFamily: fonts.semibold,
    color: colors.textSoft,
  },
  /** Chip / date-example label. */
  chip: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.sm,
    lineHeight: fontSize.sm + 3,
  },
  /** Status badge + micro group headers (DAY FIRST). */
  badge: {
    fontFamily: fonts.extrabold,
    fontSize: fontSize.xs,
    letterSpacing: 0.4,
    textTransform: 'uppercase',
  },
  /** Group micro-label above a chip well (date subgroups). */
  groupLabel: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.xs,
    letterSpacing: 0.4,
    textTransform: 'uppercase',
    color: colors.textMuted,
  },
  /** Screen section (ACCOUNT KEYWORDS) — same as Settings group labels. */
  sectionLabel: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.sm,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  /** Button / CTA labels on this screen only (not global Button). */
  action: {
    fontFamily: fonts.bold,
    fontSize: fontSize.md,
    letterSpacing: -0.1,
    color: colors.primaryBright,
    includeFontPadding: false,
    textAlign: 'center',
  },
});

/** Shared chrome used by permission actions + full rescan. */
export const smsHelperChrome = StyleSheet.create({
  actionRow: {
    flexDirection: 'row',
    alignItems: 'stretch',
    gap: space[10],
  },
  actionHit: {
    flex: 1,
    minWidth: 0,
  },
  actionPill: {
    minHeight: 40,
    paddingVertical: space[10],
    paddingHorizontal: space[12],
    borderRadius: radii.sm,
    borderWidth: 1.5,
    borderColor: 'rgba(28, 108, 255, 0.45)',
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionPillPressed: {
    opacity: 0.88,
  },
  actionPillDisabled: {
    opacity: 0.45,
  },
});
