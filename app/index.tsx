import { Redirect } from 'expo-router';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { useDataMode } from '@/storage/mode/DataModeContext';
import { colors } from '@/ui/theme/tokens';

/**
 * First route: send new users to Offline/Online onboarding,
 * returning users straight into the shell.
 */
export default function Index() {
  const { mode, isLoading } = useDataMode();

  if (isLoading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  if (mode === null) {
    return <Redirect href="/onboarding" />;
  }

  return <Redirect href="/(tabs)" />;
}

const styles = StyleSheet.create({
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.background,
  },
});
