/**
 * Shared blue / red / green washes for Cards hub + cycle shells.
 */

import type { ViewStyle } from 'react-native';

import type { CycleShellColor } from '@/domain/creditCardStatus';
import { colors } from '@/ui/theme/tokens';

/** Outer card wash + border by cycle status. */
export const CARD_SHELL: Record<CycleShellColor, ViewStyle> = {
  blue: {
    borderColor: colors.primaryA55,
    backgroundColor: colors.primaryA08,
  },
  red: {
    borderColor: colors.dangerA50,
    backgroundColor: colors.dangerA08,
  },
  green: {
    borderColor: colors.successA45,
    backgroundColor: colors.successA07,
  },
};

/** Inner panels — same hue, slightly stronger fill. */
export const BOX_SHELL: Record<CycleShellColor, ViewStyle> = {
  blue: {
    backgroundColor: colors.primaryA14,
    borderColor: colors.primaryA42,
  },
  red: {
    backgroundColor: colors.dangerA14,
    borderColor: colors.dangerA42,
  },
  green: {
    backgroundColor: colors.successSoft,
    borderColor: colors.successA40,
  },
};

/** Neutral inner panel (e.g. credit limit). */
export const BOX_NEUTRAL: ViewStyle = {
  backgroundColor: colors.whiteA06,
  borderColor: colors.whiteA22,
};
