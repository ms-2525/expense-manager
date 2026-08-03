/**
 * Shared blue / red / green washes for Cards hub + cycle shells.
 */

import type { ViewStyle } from 'react-native';

import type { CycleShellColor } from '@/domain/creditCardStatus';

/** Outer card wash + border by cycle status. */
export const CARD_SHELL: Record<CycleShellColor, ViewStyle> = {
  blue: {
    borderColor: 'rgba(61, 139, 255, 0.55)',
    backgroundColor: 'rgba(61, 139, 255, 0.08)',
  },
  red: {
    borderColor: 'rgba(255, 122, 138, 0.5)',
    backgroundColor: 'rgba(255, 122, 138, 0.08)',
  },
  green: {
    borderColor: 'rgba(61, 222, 122, 0.45)',
    backgroundColor: 'rgba(61, 222, 122, 0.07)',
  },
};

/** Inner panels — same hue, slightly stronger fill. */
export const BOX_SHELL: Record<CycleShellColor, ViewStyle> = {
  blue: {
    backgroundColor: 'rgba(61, 139, 255, 0.14)',
    borderColor: 'rgba(61, 139, 255, 0.42)',
  },
  red: {
    backgroundColor: 'rgba(255, 122, 138, 0.14)',
    borderColor: 'rgba(255, 122, 138, 0.42)',
  },
  green: {
    backgroundColor: 'rgba(61, 222, 122, 0.12)',
    borderColor: 'rgba(61, 222, 122, 0.4)',
  },
};

/** Neutral inner panel (e.g. credit limit). */
export const BOX_NEUTRAL: ViewStyle = {
  backgroundColor: 'rgba(255, 255, 255, 0.06)',
  borderColor: 'rgba(255, 255, 255, 0.22)',
};
