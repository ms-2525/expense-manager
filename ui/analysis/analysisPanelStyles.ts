/**
 * Shared Analysis report chrome — matches Home wells / hub list cards.
 * Flat surface + strokeStrong border (not gradient flash).
 * Numbers / layout logic stay in each report component.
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

export const analysisPanelStyles = StyleSheet.create({
  /** Outer body for a report screen section. */
  reportBody: {
    paddingTop: space[4],
    gap: space[8],
  },
  sectionTitle: {
    ...textStyles.titleAboveSubtext,
  },
  sectionSub: {
    marginTop: -space[2],
  },
  empty: {
    paddingVertical: space[12],
  },
  /** Flat panel — same language as hub category list / Home widget wells. */
  panel: {
    backgroundColor: colors.surface,
    borderRadius: radii.md,
    borderWidth: 1.5,
    borderColor: colors.strokeStrong,
    overflow: 'hidden',
  },
  panelTitle: {
    ...textStyles.titleAboveSubtext,
    fontFamily: fonts.bold,
  },
  panelSub: {
    marginTop: space[2],
  },
  legend: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: space[10],
    marginTop: space[6],
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[4],
  },
  swatch: {
    width: 8,
    height: 8,
    borderRadius: 2,
  },
  legendLabel: {
    fontFamily: fonts.medium,
    fontSize: fontSize.xs,
    color: colors.textMuted,
  },
});
