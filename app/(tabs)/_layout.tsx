import { Redirect, Tabs } from 'expo-router';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { useDataMode } from '@/storage/mode/DataModeContext';
import {
  FloatingTabBar,
  type FloatingTabBarProps,
} from '@/ui/components/FloatingTabBar';
import { tabMotion } from '@/ui/motion';
import { colors } from '@/ui/theme/tokens';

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

  return (
    <Tabs
      // Keep tab scenes mounted so fade swaps settled UI (avoids remount →
      // spinner → dense layout races that feel like intermittent jitter).
      detachInactiveScreens={false}
      tabBar={(props) => (
        <FloatingTabBar {...(props as unknown as FloatingTabBarProps)} />
      )}
      screenOptions={{
        // One title only — in-screen AppHeader owns the chrome (no double headers).
        headerShown: false,
        // Same-depth tab swap — fade, not horizontal push.
        animation: tabMotion.scene,
        // Full-height scenes: clearance is scroll padding on Home/Settings, not a fixed empty strip.
        sceneStyle: {
          backgroundColor: colors.background,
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
        name="transactions"
        options={{
          title: 'Transactions',
          tabBarLabel: 'Transactions',
        }}
      />
      <Tabs.Screen
        name="settings"
        options={{
          title: 'Settings',
          tabBarLabel: 'Settings',
        }}
      />
      {/*
        Accounts live under Settings → Masters. Keep route for redirects only —
        never show in the tab bar (future: CC Tracker).
      */}
      <Tabs.Screen
        name="accounts"
        options={{
          href: null,
          title: 'Accounts',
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
