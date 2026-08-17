import { StyleSheet } from 'react-native';

import {
  colors,
  fonts,
  fontSize,
  radii,
  space,
} from '@/ui/theme/tokens';

/**
 * Fixed home widget card height — derived from widget 1 anatomy (label + amount + sub).
 * Both swipe pages MUST use this so the pager does not jump.
 *
 *   paddingTop 10 + label row 20 + value gap 4 + amount 16
 *   + sub gap 2 + sub 12 + paddingBottom 10 + line buffer 4 = 78
 */
export const HOME_WIDGET_CARD_HEIGHT =
  space[10] * 2 +
  space[20] +
  space[4] +
  fontSize.lg +
  space[2] +
  fontSize.sm +
  space[4];

export const homeScreenStyles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: {
    opacity: 0.88,
  },
  /**
   * Widget pager + dots. Keep vertical footprint tight so Accounts sits
   * directly under the page indicator (no flex-grown empty band).
   */
  widgetBlock: {
    marginBottom: space[2],
  },
  /** Horizontal pager — flexGrow 0 so it wraps card height only. */
  widgetPager: {
    flexGrow: 0,
  },
  /** Full viewport width; one card fills the page. */
  widgetPage: {
    paddingHorizontal: 0,
  },
  /**
   * Summary card: 3 cols for balances (Balance | Outstanding | Net).
   * Period flow reuses this shell — 2×2 single-line `EXP: amt (n)` cells.
   */
  widgetCard: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'stretch',
    gap: space[6],
    borderRadius: radii.md,
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.strokeStrong,
    paddingVertical: space[10],
    paddingHorizontal: space[8],
    height: HOME_WIDGET_CARD_HEIGHT,
    overflow: 'hidden',
  },
  widgetStat: {
    flexGrow: 1,
    flexBasis: '30%',
    minWidth: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  /** Widget 2 — fills card inner box; two equal rows × two equal columns. */
  widgetFlowGrid: {
    flexBasis: '100%',
    flexGrow: 1,
    flexDirection: 'column',
    gap: space[6],
    minHeight: 0,
  },
  widgetFlowRow: {
    flex: 1,
    flexDirection: 'row',
    gap: space[6],
    minHeight: 0,
  },
  widgetFlowCell: {
    flex: 1,
    minWidth: 0,
    borderRadius: radii.sm,
    borderWidth: 1.5,
    paddingHorizontal: space[4],
    alignItems: 'center',
    justifyContent: 'center',
  },
  widgetFlowLine: {
    width: '100%',
    textAlign: 'center',
  },
  widgetFlowLabel: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.sm,
    letterSpacing: 0.3,
  },
  widgetFlowAmount: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.sm,
    fontVariant: ['tabular-nums'],
  },
  widgetTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space[4],
    minWidth: 0,
    width: '100%',
    minHeight: space[20],
  },
  widgetLabel: {
    flexShrink: 1,
    minWidth: 0,
    fontFamily: fonts.semibold,
    fontSize: fontSize.sm,
    color: colors.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.4,
    textAlign: 'center',
  },
  widgetValue: {
    marginTop: space[4],
    fontFamily: fonts.extrabold,
    fontSize: fontSize.lg,
    letterSpacing: -0.3,
    textAlign: 'center',
    width: '100%',
  },
  /** Account / txn count under amount (xs 10 + 2px → sm 12). */
  widgetTxnCount: {
    marginTop: space[2],
    fontFamily: fonts.medium,
    fontSize: fontSize.sm,
    color: colors.textSecondary,
    textAlign: 'center',
  },

  dots: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: space[4],
    marginTop: space[4],
    marginBottom: 0,
    /** Compact row — dots only, no tall empty band. */
    height: space[10],
  },
  dot: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
    backgroundColor: colors.strokeStrong,
  },
  dotActive: {
    width: 12,
    backgroundColor: colors.primaryBright,
  },
  sectionHead: {
    alignItems: 'center',
    marginTop: 0,
    marginBottom: space[6],
  },
  /** Group-by-type: **Accounts:** stays put; pills scroll in the leftover width. */
  sectionHeadWithChips: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[8],
    marginBottom: space[10],
  },
  sectionTitle: {
    fontFamily: fonts.bold,
    fontSize: fontSize.lg,
    color: colors.textPrimary,
    textAlign: 'center',
  },
  sectionTitleInline: {
    textAlign: 'left',
    flexShrink: 0,
  },
  stack: {
    gap: space[6],
  },
  archivedCard: {
    opacity: 0.78,
  },
});
