import { Redirect, Tabs } from 'expo-router';
import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { useDataMode } from '@/storage/mode/DataModeContext';
import {
  FloatingTabBar,
  type FloatingTabBarProps,
} from '@/ui/components/FloatingTabBar';
import { useCardsTabPendingCount } from '@/ui/cards/useCardsTabPendingCount';
import { LoadingSpinner } from '@/ui/components/LoadingSpinner';
import { tabMotion } from '@/ui/motion';
import { warmSettingsScreenCache } from '@/ui/screens/settingsScreenSnapshot';
import { colors } from '@/ui/theme/tokens';

/** Default tab is Home (`index`). */
export const unstable_settings = {
  initialRouteName: 'index',
};

export default function TabsLayout() {
  const { mode, isLoading, userId } = useDataMode();
  const cardsPendingCount = useCardsTabPendingCount();

  // Warm Settings prefs/counts while the user is on Home so the first Settings
  // visit paints the real profile instead of format defaults.
  useEffect(() => {
    if (!userId) return;
    void warmSettingsScreenCache(userId);
  }, [userId]);

  if (isLoading) {
    return (
      <View style={styles.centered}>
        <LoadingSpinner />
      </View>
    );
  }

  if (mode === null) {
    return <Redirect href="/onboarding" />;
  }

  return (
    // (tabs) is one native-stack screen. Fabric can drop the app-root GH
    // wrap, so Try again / other GH Pressables on tabs need a local root.
    <GestureHandlerRootView style={styles.root}>
      <Tabs
        initialRouteName="index"
        // Keep tab scenes mounted so fade swaps settled UI (avoids remount →
        // spinner → dense layout races that feel like intermittent jitter).
        detachInactiveScreens={false}
        tabBar={(props) => (
          <FloatingTabBar
            {...(props as unknown as FloatingTabBarProps)}
            cardsPendingCount={cardsPendingCount}
          />
        )}
        screenOptions={{
          // One title only — in-screen AppHeader owns the chrome (no double headers).
          headerShown: false,
          // Same-depth tab swap — fade (screens stay mounted via detachInactiveScreens).
          animation: tabMotion.scene,
          transitionSpec: {
            animation: 'timing',
            config: { duration: tabMotion.duration },
          },
          // Freeze inactive tab trees so background SQLite / provider updates
          // do not re-render off-screen scenes mid-gesture.
          freezeOnBlur: true,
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
          name="budget"
          options={{
            title: 'Budget',
            tabBarLabel: 'Budget',
          }}
        />
        <Tabs.Screen
          name="analysis"
          options={{
            title: 'Analysis',
            tabBarLabel: 'Analysis',
          }}
        />
        <Tabs.Screen
          name="cards"
          options={{
            title: 'Cards',
            tabBarLabel: 'Cards',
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
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.background,
  },
});
