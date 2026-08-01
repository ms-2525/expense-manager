import { StyleSheet } from 'react-native';

import { colors, fonts, fontSize, space } from '@/ui/theme/tokens';

/** Form owns layout.screenHorizontalPadding L/R inset. */
export const transactionScreenStyles = StyleSheet.create({
  screenFlush: {
    paddingHorizontal: 0,
  },
  /**
   * Enter-transition shell for sheet screens — solid fill only.
   * Avoid Screen + LinearGradient while slide_from_bottom is running.
   */
  enterShell: {
    flex: 1,
    backgroundColor: colors.background,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: space[24],
  },
  error: {
    fontFamily: fonts.medium,
    fontSize: fontSize.base,
    color: colors.moneyNegative,
    textAlign: 'center',
  },
  /** Stack headerRight: Copy + Edit (and similar multi-action rows). */
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[8],
  },
});
