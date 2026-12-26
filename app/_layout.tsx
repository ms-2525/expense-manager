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
import { CardPaymentReminderProvider } from '@/ui/cards/CardPaymentReminderProvider';
import { stackMotion } from '@/ui/motion';
import { stackHeaderScreenOptions } from '@/ui/navigation/stackScreenOptions';
import { OverlayHostProvider } from '@/ui/overlay/OverlayHost';
import { lockPortrait } from '@/ui/orientation/screenOrientation';
import { colors, layout } from '@/ui/theme/tokens';

export { ErrorBoundary, RootErrorBoundary } from '@/ui/navigation/RootErrorBoundary';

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
  animationDuration: stackMotion.pushDuration,
};

/**
 * Tool screens — sheet (`fade_from_bottom`), same as Add transaction:
 * txn new/search/detail/edit, account new/edit, and other form tools.
 */
const sheetScreenOptions = {
  ...stackHeaderScreenOptions,
  headerShown: true,
  animation: stackMotion.sheet,
  animationDuration: stackMotion.sheetDuration,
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

  // Splash stays until PinLockProvider knows PIN on/off (or the read threw).
  // Hiding here on fonts-only flashes Home before the lock.

  useEffect(() => {
    void lockPortrait();
  }, []);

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
          <CardPaymentReminderProvider>
          <View style={styles.root}>
            <StatusBar style="light" />
            <Stack
              screenOptions={{
                headerShown: false,
                contentStyle: { backgroundColor: colors.background },
                animation: stackMotion.shell,
                animationDuration: stackMotion.shellDuration,
              }}
            >
              <Stack.Screen name="index" />
              <Stack.Screen name="onboarding" />
              <Stack.Screen
                name="(tabs)"
                options={{
                  // App shell — native swipe / back-button menu popping this
                  // screen desyncs JS (`(tabs)` dismissed natively).
                  gestureEnabled: false,
                  headerBackButtonMenuEnabled: false,
                }}
              />
              <Stack.Screen
                name="settings"
                options={{
                  headerShown: false,
                  animation: stackMotion.shell,
                  animationDuration: stackMotion.shellDuration,
                }}
              />

              <Stack.Screen
                name="accounts/new"
                options={{ ...sheetScreenOptions, title: 'New account' }}
              />
              <Stack.Screen
                name="accounts/[id]/edit"
                options={{ ...sheetScreenOptions, title: 'Edit account' }}
              />
              <Stack.Screen
                name="accounts/[id]/ledger"
                options={{ ...detailScreenOptions, title: 'Ledger' }}
              />
              <Stack.Screen
                name="accounts/[id]/notes/index"
                options={{ ...detailScreenOptions, title: 'Notes' }}
              />
              <Stack.Screen
                name="accounts/[id]/notes/read"
                options={{ ...detailScreenOptions, title: 'Notes' }}
              />
              <Stack.Screen
                name="accounts/[id]/notes/edit"
                options={{ ...sheetScreenOptions, title: 'Edit notes' }}
              />
              <Stack.Screen
                name="accounts/[id]/month/[yearMonth]"
                options={{ ...detailScreenOptions, title: 'Month' }}
              />
              <Stack.Screen
                name="accounts/[id]/recent"
                options={{ ...detailScreenOptions, title: 'Recent' }}
              />
              <Stack.Screen
                name="accounts/[id]/bank-check"
                options={{ ...detailScreenOptions, title: 'Bank check' }}
              />
              <Stack.Screen
                name="analysis/report/[reportId]"
                options={{ ...detailScreenOptions, title: 'Report' }}
              />
              <Stack.Screen
                name="analysis/account/[accountId]"
                options={{ ...detailScreenOptions, title: 'Account' }}
              />
              <Stack.Screen
                name="analysis/all-categories"
                options={{ ...detailScreenOptions, title: 'All categories' }}
              />
              <Stack.Screen
                name="analysis/transactions"
                options={{ ...detailScreenOptions, title: 'Transactions' }}
              />
              <Stack.Screen
                name="budget/transactions"
                options={{ ...detailScreenOptions, title: 'Transactions' }}
              />
              <Stack.Screen
                name="cards/statement-transactions"
                options={{ ...detailScreenOptions, title: 'Transactions' }}
              />
              <Stack.Screen
                name="analysis/cashback-rates-apply"
                options={{
                  ...sheetScreenOptions,
                  headerShown: false,
                  title: 'Apply cashback %',
                }}
              />
              <Stack.Screen
                name="transactions/new"
                options={{
                  ...sheetScreenOptions,
                  title: 'New transaction',
                }}
              />
              <Stack.Screen
                name="transactions/search"
                options={{
                  ...sheetScreenOptions,
                  headerShown: false,
                  title: 'Search',
                }}
              />
              <Stack.Screen
                name="transactions/[id]/index"
                options={{
                  ...sheetScreenOptions,
                  title: 'Transaction',
                }}
              />
              <Stack.Screen
                name="transactions/[id]/edit"
                options={{
                  ...sheetScreenOptions,
                  title: 'Edit transaction',
                }}
              />
              <Stack.Screen
                name="cards/[accountId]/index"
                options={{
                  ...detailScreenOptions,
                  headerShown: false,
                  title: 'Card',
                }}
              />
              <Stack.Screen
                name="cards/[accountId]/statement/[closeIso]"
                options={{
                  ...detailScreenOptions,
                  title: 'Statement',
                }}
              />
              <Stack.Screen
                name="cards/trackers/[trackerId]/index"
                options={{
                  ...detailScreenOptions,
                  headerShown: false,
                  title: 'Bill tracker',
                }}
              />
              <Stack.Screen
                name="cards/trackers/[trackerId]/cycle/[closeIso]"
                options={{
                  ...detailScreenOptions,
                  headerShown: false,
                  title: 'Statement',
                }}
              />
              <Stack.Screen
                name="cards/trackers/[trackerId]/notes/index"
                options={{ ...detailScreenOptions, title: 'Notes' }}
              />
              <Stack.Screen
                name="cards/trackers/[trackerId]/notes/read"
                options={{ ...detailScreenOptions, title: 'Notes' }}
              />
              <Stack.Screen
                name="cards/trackers/[trackerId]/notes/edit"
                options={{ ...sheetScreenOptions, title: 'Edit notes' }}
              />
              <Stack.Screen
                name="sms-inbox"
                options={{ ...detailScreenOptions, title: 'SMS inbox' }}
              />
              <Stack.Screen
                name="sms-live-tap"
                options={{ headerShown: false, animation: 'none' }}
              />
              <Stack.Screen
                name="recurring-catch-up"
                options={{
                  ...sheetScreenOptions,
                  title: 'Recurring catch-up',
                  presentation: 'fullScreenModal',
                }}
              />
            </Stack>
            <SmsPermissionAskDialog />
          </View>
          </CardPaymentReminderProvider>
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
