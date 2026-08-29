/**
 * First-load / full-screen wait. Always large + brand blue.
 * Do not use inside Button, FormFooter, photo decode, or list “load more”.
 */

import { ActivityIndicator, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { colors } from '@/ui/theme/tokens';

export function LoadingSpinner({ style }: { style?: StyleProp<ViewStyle> }) {
  return (
    <ActivityIndicator
      size="large"
      color={colors.primaryInk}
      style={style}
      accessibilityRole="progressbar"
    />
  );
}

/** Remaining-space center for a route or gate that is only a spinner. */
export function LoadingCenter({ style }: { style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[styles.center, style]}>
      <LoadingSpinner />
    </View>
  );
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
