/**
 * Branded root crash shell. Expo Router remounts via `retry`.
 * Do not export a second ErrorBoundary from (tabs) or Settings.
 */

import { StyleSheet, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';

import { LoadErrorState } from '@/ui/components/LoadErrorState';
import { colors, layout } from '@/ui/theme/tokens';

export type RootErrorBoundaryProps = {
  error: Error;
  retry: () => void;
};

export function RootErrorBoundary({ error, retry }: RootErrorBoundaryProps) {
  const body =
    error.message?.trim() ||
    'The last screen crashed. Your books are still on this phone.';
  return (
    // Expo Router's Try renders this *instead of* RootLayout, so the
    // app-root GestureHandlerRootView is gone. Try again is a Button
    // (GH Pressable) and throws without a local root.
    <GestureHandlerRootView style={styles.root}>
      <SafeAreaProvider>
        <SafeAreaView style={styles.root}>
          <View style={styles.center}>
            <LoadErrorState
              title="Something went wrong"
              body={body}
              onRetry={retry}
            />
          </View>
        </SafeAreaView>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

/** Expo Router contract — keep this name on the root layout. */
export function ErrorBoundary(props: RootErrorBoundaryProps) {
  return <RootErrorBoundary {...props} />;
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.background,
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: layout.screenHorizontalPadding,
  },
});
