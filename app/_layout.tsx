// Must be first — gesture-handler native setup (Expo Go / RNGH 2.x).
import 'react-native-gesture-handler';
// ExcelJS (ticket 09) needs global Buffer before any workbook I/O on Hermes.
import '@/importExport/excel/polyfill';

import {
  Manrope_400Regular,
  Manrope_500Medium,
  Manrope_600SemiBold,
  Manrope_700Bold,
  Manrope_800ExtraBold,
  useFonts,
} from '@expo-google-fonts/manrope';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect } from 'react';
import { StatusBar } from 'expo-status-bar';
import { StyleSheet, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import {
  SafeAreaProvider,
  initialWindowMetrics,
} from 'react-native-safe-area-context';
import 'react-native-reanimated';

import '../global.css';

import { DataModeProvider } from '@/storage/mode/DataModeContext';
import { SmsPermissionAskDialog } from '@/ui/sms/SmsPermissionAskDialog';
import { SmsProvider } from '@/ui/sms/SmsProvider';
import { PinLockProvider } from '@/ui/pin/PinLockProvider';
import { stackMotion } from '@/ui/motion';
import { stackHeaderScreenOptions } from '@/ui/navigation/stackScreenOptions';
import { OverlayHostProvider } from '@/ui/overlay/OverlayHost';
import { RecurringCatchUpHost } from '@/ui/recurring/RecurringCatchUpHost';
import { colors, layout } from '@/ui/theme/tokens';

export { ErrorBoundary } from 'expo-router';

SplashScreen.preventAutoHideAsync();

/**
 * Cold start / deep-link anchor is always the root index → Home tabs.
 * Without this, nested stacks (e.g. settings with first screen `accounts`)
 * can become the visible default after reload or deep link.
 */
export const unstable_settings = {
  initialRouteName: 'index',
};

/**
 * Account + transaction screens are registered on the *root* stack (no nested
 * accounts/ or transactions/ Stack layouts).
 *
 * Nested stacks without an index used `new` as React Navigation's default
 * initial route (`routeNames[0]`). That put "New account" under the ledger in
 * history even when the user never opened it — so Back from add/edit
 * transaction could land on New account. A flat root stack only contains
 * routes the user actually pushed.
 */
const detailScreenOptions = {
  ...stackHeaderScreenOptions,
  headerShown: true,
  animation: stackMotion.push,
};

/** Transaction add/edit — sheet over ledger, not horizontal drill. */
const transactionScreenOptions = {
  ...stackHeaderScreenOptions,
  headerShown: true,
  animation: stackMotion.sheet,
};

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    Manrope_400Regular,
    Manrope_500Medium,
    Manrope_600SemiBold,
    Manrope_700Bold,
    Manrope_800ExtraBold,
  });

  useEffect(() => {
    if (fontError) throw fontError;
  }, [fontError]);

  useEffect(() => {
    if (fontsLoaded) {
      SplashScreen.hideAsync();
    }
  }, [fontsLoaded]);

  if (!fontsLoaded) {
    return null;
  }

  return (
    <GestureHandlerRootView style={styles.root}>
      <SafeAreaProvider initialMetrics={initialWindowMetrics}>
      <OverlayHostProvider>
        <DataModeProvider>
          <PinLockProvider>
          <SmsProvider>
          <View style={styles.root}>
            <StatusBar style="light" />
            <Stack
              screenOptions={{
                headerShown: false,
                contentStyle: { backgroundColor: colors.background },
                animation: stackMotion.shell,
              }}
            >
              <Stack.Screen name="index" />
              <Stack.Screen name="onboarding" />
              <Stack.Screen name="(tabs)" />
              <Stack.Screen
                name="settings"
                options={{
                  headerShown: false,
                  animation: stackMotion.shell,
                }}
              />

              <Stack.Screen
                name="accounts/new"
                options={{ ...detailScreenOptions, title: 'New account' }}
              />
              <Stack.Screen
                name="accounts/[id]/edit"
                options={{ ...detailScreenOptions, title: 'Edit account' }}
              />
              <Stack.Screen
                name="accounts/[id]/ledger"
                options={{ ...detailScreenOptions, title: 'Ledger' }}
              />
              <Stack.Screen
                name="transactions/new"
                options={{
                  ...transactionScreenOptions,
                  title: 'New transaction',
                }}
              />
              <Stack.Screen
                name="transactions/search"
                options={{
                  ...transactionScreenOptions,
                  headerShown: false,
                  title: 'Search',
                }}
              />
              <Stack.Screen
                name="transactions/[id]/index"
                options={{
                  ...detailScreenOptions,
                  title: 'Transaction',
                }}
              />
              <Stack.Screen
                name="transactions/[id]/edit"
                options={{
                  ...transactionScreenOptions,
                  title: 'Edit transaction',
                }}
              />
              <Stack.Screen
                name="sms-inbox"
                options={{ ...detailScreenOptions, title: 'SMS inbox' }}
              />
              <Stack.Screen
                name="recurring-catch-up"
                options={{
                  headerShown: false,
                  presentation: 'fullScreenModal',
                  animation: stackMotion.sheet,
                }}
              />
            </Stack>
            <RecurringCatchUpHost />
            <SmsPermissionAskDialog />
          </View>
          </SmsProvider>
          </PinLockProvider>
        </DataModeProvider>
      </OverlayHostProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.background,
    // Medium gap above gesture pill / home indicator (whole app).
    paddingBottom: layout.extraBottomPadding,
  },
});
