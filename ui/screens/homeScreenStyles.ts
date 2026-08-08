import { StyleSheet } from 'react-native';

import {
  colors,
  fonts,
  fontSize,
  radii,
  space,
} from '@/ui/theme/tokens';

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
  error: {
    fontFamily: fonts.medium,
    fontSize: fontSize.body,
    color: colors.moneyNegative,
    textAlign: 'center',
    marginBottom: space[12],
  },
  retry: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.body,
    color: colors.primaryBright,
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
   * Summary card: 3 cols for balances (Balance | Outstanding | Net);
   * period-flow uses 2×2 (Expense · Investment / Income · Transfer) via wrap.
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
    minHeight: space[72],
    overflow: 'hidden',
  },
  widgetStat: {
    flexGrow: 1,
    flexBasis: '30%',
    minWidth: 0,
    alignItems: 'center',
  },
  /** Half-width cells for period-flow 2×2. */
  widgetStatHalf: {
    flexBasis: '46%',
    flexGrow: 1,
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
  sectionTitle: {
    fontFamily: fonts.bold,
    fontSize: fontSize.lg,
    color: colors.textPrimary,
    textAlign: 'center',
  },
  stack: {
    gap: space[6],
  },
});
