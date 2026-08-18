/**
 * Solid fill while a sheet (or other stack) enter is still running.
 * Pair with `useEnterTransitionReady`. Do not wrap in `Screen` on sheet
 * routes — the canvas gradient would paint mid-slide.
 */

import { StyleSheet, View } from 'react-native';

import { colors } from '@/ui/theme/tokens';

export function SheetEnterShell() {
  return <View style={styles.root} />;
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.background,
  },
});
