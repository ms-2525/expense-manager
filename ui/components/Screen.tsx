import { LinearGradient } from 'expo-linear-gradient';
import { type ReactNode } from 'react';
import { StyleSheet, View, type ViewStyle } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { hasNativeLinearGradient } from '@/ui/components/hasNativeLinearGradient';
import { KeyboardAwareScroll } from '@/ui/components/KeyboardAwareScroll';
import {
  colors,
  layout,
  screenCanvasGradient,
  space,
} from '@/ui/theme/tokens';

type ScreenProps = {
  children: ReactNode;
  scroll?: boolean;
  /** Use in tab screens under a header — skip top inset. */
  edges?: ('top' | 'right' | 'bottom' | 'left')[];
  /** Extra style on the padded content container. */
  contentStyle?: ViewStyle;
};

/**
 * Full-screen dark shell (PRD §28).
 * Canvas uses a subtle vertical gradient (`screenCanvasGradient`) over `#000814`.
 * `scroll` uses keyboard-aware scrolling so focused fields stay above the soft keyboard.
 * Horizontal inset is always `layout.screenHorizontalPadding` (override via contentStyle).
 */
export function Screen({
  children,
  scroll = false,
  edges = ['top', 'right', 'bottom', 'left'],
  contentStyle,
}: ScreenProps) {
  const canvas = hasNativeLinearGradient() ? (
    <LinearGradient
      pointerEvents="none"
      colors={[
        screenCanvasGradient.colors[0],
        screenCanvasGradient.colors[1],
        screenCanvasGradient.colors[2],
      ]}
      locations={[...screenCanvasGradient.locations]}
      start={screenCanvasGradient.start}
      end={screenCanvasGradient.end}
      style={StyleSheet.absoluteFill}
    />
  ) : null;

  if (scroll) {
    return (
      <SafeAreaView style={styles.root} edges={edges}>
        {canvas}
        <KeyboardAwareScroll
          style={styles.flex}
          contentContainerStyle={[styles.scrollContent, contentStyle]}
        >
          {children}
        </KeyboardAwareScroll>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.root} edges={edges}>
      {canvas}
      <View style={[styles.body, contentStyle]}>{children}</View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.background,
  },
  flex: {
    flex: 1,
  },
  body: {
    flex: 1,
    paddingHorizontal: layout.screenHorizontalPadding,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: layout.screenHorizontalPadding,
    paddingBottom: space[32],
  },
});
