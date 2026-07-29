import { type ReactNode } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { colors } from '@/ui/theme/tokens';

type ScreenProps = {
  children: ReactNode;
  scroll?: boolean;
  /** Use in tab screens under a header — skip top inset. */
  edges?: ('top' | 'right' | 'bottom' | 'left')[];
};

/**
 * Full-screen dark shell (PRD §28).
 * Uses StyleSheet for layout so Expo Go always gets flex/background correctly
 * (NativeWind className on third-party SafeAreaView is unreliable).
 */
export function Screen({
  children,
  scroll = false,
  edges = ['top', 'right', 'bottom', 'left'],
}: ScreenProps) {
  if (scroll) {
    return (
      <SafeAreaView style={styles.root} edges={edges}>
        <ScrollView
          style={styles.flex}
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
        >
          {children}
        </ScrollView>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.root} edges={edges}>
      <View style={styles.body}>{children}</View>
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
    paddingHorizontal: 20,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 20,
    paddingBottom: 32,
  },
});
