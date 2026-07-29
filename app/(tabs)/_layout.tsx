import { Redirect, Tabs } from 'expo-router';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { useDataMode } from '@/storage/mode/DataModeContext';
import {
  FLOATING_TAB_BAR_HEIGHT,
  FloatingTabBar,
  type FloatingTabBarProps,
} from '@/ui/components/FloatingTabBar';
import { colors, layout, space } from '@/ui/theme/tokens';

export default function TabsLayout() {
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

  // Reserve space so list content isn’t hidden under the floating pill.
  const contentBottomPad =
    FLOATING_TAB_BAR_HEIGHT + layout.extraBottomPadding + space[16];

  return (
    <Tabs
      tabBar={(props) => (
        <FloatingTabBar {...(props as unknown as FloatingTabBarProps)} />
      )}
      screenOptions={{
        // One title only — in-screen AppHeader owns the chrome (no double headers).
        headerShown: false,
        sceneStyle: {
          backgroundColor: colors.background,
          paddingBottom: contentBottomPad,
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Home',
          tabBarLabel: 'Home',
        }}
      />
      <Tabs.Screen
        name="accounts"
        options={{
          title: 'Accounts',
          tabBarLabel: 'Accounts',
        }}
      />
      <Tabs.Screen
        name="settings"
        options={{
          title: 'Settings',
          tabBarLabel: 'Settings',
        }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.background,
  },
});
