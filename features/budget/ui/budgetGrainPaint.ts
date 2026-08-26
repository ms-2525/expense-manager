/**
 * Time-box vs category cards — three elevations, tokens only.
 *
 * Home type-groups can sit on `surfaceAlt` because their children are
 * `GradientSurface` `custom` (lighter fill + blue edge). Budget children
 * are `groupCardBoxStyles` (`colors.surface`), which is almost the same
 * hex as `surfaceAlt`, so Groceries and Fuel melt into the bucket.
 *
 * Do not paint the open well `surfaceAlt`. Do not invent a Budget hex.
 */

import { StyleSheet } from 'react-native';

import { cardGradients, colors, radii, space } from '@/ui/theme/tokens';

/** Recessed well behind the cards (open body + panel fill). */
export const budgetGrainWellPaint = {
  backgroundColor: colors.backgroundElevated,
} as const;

/** Lifted header band (Week title + period field). */
export const budgetGrainHeadPaint = {
  backgroundColor: colors.surfaceAlt,
} as const;

/**
 * Card rim on that well — same edge as `GradientSurface` `custom`
 * (Home accounts / Settings master rows). Fill stays `groupCardBoxStyles`.
 */
export const budgetCardOnGrainWell = {
  borderColor: cardGradients.custom.borderColor,
} as const;

/** Gutter between category cards in the well. */
export const budgetGrainCardGap = space[12];

/**
 * Outer Home type-group panel — time boxes **and** category boards.
 * Header band vs recessed well stay the paints above. Do not restyle
 * one layout and leave the other.
 */
export const budgetGroupPanelStyles = {
  panel: {
    overflow: 'hidden' as const,
    borderRadius: radii.md,
    borderWidth: 1.5,
    borderColor: colors.strokeStrong,
    backgroundColor: budgetGrainWellPaint.backgroundColor,
  },
  panelOpen: {
    paddingBottom: space[12],
  },
  head: {
    width: '100%' as const,
    backgroundColor: budgetGrainHeadPaint.backgroundColor,
  },
  headOpen: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.strokeStrong,
    paddingBottom: space[8],
  },
  body: {
    gap: budgetGrainCardGap,
    marginHorizontal: space[12],
    marginTop: space[8],
  },
};
