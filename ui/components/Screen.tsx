import { type ReactNode } from 'react';
import { ScrollView, StyleSheet, View, type ViewStyle } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { colors, space } from '@/ui/theme/tokens';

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
 * Uses StyleSheet for layout so Expo Go always gets flex/background correctly.
 */
export function Screen({
  children,
  scroll = false,
  edges = ['top', 'right', 'bottom', 'left'],
  contentStyle,
}: ScreenProps) {
  if (scroll) {
    return (
      <SafeAreaView style={styles.root} edges={edges}>
        <ScrollView
          style={styles.flex}
          contentContainerStyle={[styles.scrollContent, contentStyle]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {children}
        </ScrollView>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.root} edges={edges}>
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
    paddingHorizontal: space[16],
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: space[16],
    paddingBottom: space[32],
  },
});
