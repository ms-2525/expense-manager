import { Redirect, type Href } from 'expo-router';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { useDataMode } from '@/storage/mode/DataModeContext';
import { SHOW_DATA_MODE_ONBOARDING } from '@/storage/mode/dataModeFlags';
import { colors } from '@/ui/theme/tokens';

/**
 * First route: when the mode picker is enabled, new users go to Offline/Online
 * onboarding; otherwise first launch auto-selects Offline in DataModeProvider
 * and everyone lands on **Home**.
 *
 * Use `/(tabs)` (not a bare nested path). Tab layout forces `initialRouteName:
 * 'index'` so Home is the default tab — never Settings masters.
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

  if (mode === null && SHOW_DATA_MODE_ONBOARDING) {
    return <Redirect href="/onboarding" />;
  }

  // Picker hidden: mode should already be offline from bootstrap; still avoid
  // bouncing to /onboarding if storage failed mid-boot.
  if (mode === null) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  return <Redirect href={'/(tabs)' as Href} />;
}

const styles = StyleSheet.create({
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.background,
  },
});
