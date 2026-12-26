import { LinearGradient } from 'expo-linear-gradient';
import { type ReactNode } from 'react';
import { StyleSheet, View, type ViewStyle } from 'react-native';
import {
  SafeAreaView,
  useSafeAreaInsets,
} from 'react-native-safe-area-context';

import { hasNativeLinearGradient } from '@/ui/components/hasNativeLinearGradient';
import { KeyboardAwareScroll } from '@/ui/components/KeyboardAwareScroll';
import { resolvedTopSafeInset } from '@/ui/components/tabBarLayout';
import { SwapFadeView } from '@/ui/motion';
import {
  colors,
  layout,
  screenCanvasGradient,
} from '@/ui/theme/tokens';

type ScreenEdge = 'top' | 'right' | 'bottom' | 'left';

type ScreenProps = {
  children: ReactNode;
  scroll?: boolean;
  /** Use in tab screens under a header — skip top inset. */
  edges?: ScreenEdge[];
  /** Extra style on the padded content container. */
  contentStyle?: ViewStyle;
  /**
   * Soft wash over the navy canvas (e.g. `outcomeWash('success')`).
   * Pair with `useOutcomeHeaderWash` so the stack header matches.
   */
  canvasTint?: string;
};

/**
 * Full-screen dark shell (PRD §28).
 * Canvas uses a subtle vertical gradient (`screenCanvasGradient`) over `#000814`.
 * `scroll` uses keyboard-aware scrolling so focused fields stay above the soft keyboard.
 * Horizontal inset is always `layout.screenHorizontalPadding` (override via contentStyle).
 *
 * Top inset is applied with a floor (`resolvedTopSafeInset`) so tab scenes do not
 * paint under the status bar for a frame and then jump down when insets settle.
 */
export function Screen({
  children,
  scroll = false,
  edges = ['top', 'right', 'bottom', 'left'],
  contentStyle,
  canvasTint,
}: ScreenProps) {
  const insets = useSafeAreaInsets();
  const wantsTop = edges.includes('top');
  // Manual top pad — SafeAreaView alone can start at 0 then expand (layout jump).
  const safeEdges = wantsTop
    ? (edges.filter((e) => e !== 'top') as ScreenEdge[])
    : edges;
  const paddingTop = wantsTop ? resolvedTopSafeInset(insets.top) : undefined;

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
  const tint = (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <SwapFadeView swapKey={canvasTint ?? ''} style={StyleSheet.absoluteFill}>
        {canvasTint ? (
          <View
            style={[StyleSheet.absoluteFill, { backgroundColor: canvasTint }]}
          />
        ) : null}
      </SwapFadeView>
    </View>
  );

  if (scroll) {
    return (
      <SafeAreaView
        style={[styles.root, paddingTop != null && { paddingTop }]}
        edges={safeEdges}
      >
        {canvas}
        {tint}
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
    <SafeAreaView
      style={[styles.root, paddingTop != null && { paddingTop }]}
      edges={safeEdges}
    >
      {canvas}
      {tint}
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
    paddingBottom: layout.screenBottomPadding,
  },
});
