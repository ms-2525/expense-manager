import { Stack } from 'expo-router';

import { colors, fonts, fontSize } from '@/ui/theme/tokens';

export default function SettingsStackLayout() {
  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: colors.background },
        headerTintColor: colors.textPrimary,
        headerTitleStyle: {
          fontFamily: fonts.semibold,
          fontSize: fontSize.xl,
        },
        headerShadowVisible: false,
        headerBackTitle: 'Back',
        contentStyle: { backgroundColor: colors.background },
      }}
    >
      <Stack.Screen name="accounts" options={{ title: 'Accounts' }} />
      <Stack.Screen
        name="account-types"
        options={{ title: 'Account types' }}
      />
      <Stack.Screen name="categories" options={{ title: 'Categories' }} />
      <Stack.Screen
        name="subcategories"
        options={{ title: 'Subcategories' }}
      />
      <Stack.Screen
        name="payment-modes"
        options={{ title: 'Payment modes' }}
      />
      <Stack.Screen name="tags" options={{ title: 'Tags' }} />
      <Stack.Screen name="payees" options={{ title: 'Payees' }} />
      <Stack.Screen name="date-format" options={{ title: 'Date format' }} />
      <Stack.Screen
        name="amount-format"
        options={{ title: 'Amount format' }}
      />
    </Stack>
  );
}
