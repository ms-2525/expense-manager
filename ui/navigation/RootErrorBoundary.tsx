/**
 * Branded root crash shell. Expo Router remounts via `retry`.
 * Do not export a second ErrorBoundary from (tabs) or Settings.
 */

import { StyleSheet, View } from 'react-native';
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
