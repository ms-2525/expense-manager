import { Stack } from 'expo-router';

import { stackMotion } from '@/ui/motion';
import { stackHeaderScreenOptions } from '@/ui/navigation/stackScreenOptions';

export default function SettingsStackLayout() {
  return (
    <Stack
      screenOptions={{
        ...stackHeaderScreenOptions,
        animation: stackMotion.shell,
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
      <Stack.Screen
        name="cashback-rates"
        options={{ title: 'Cashback rates' }}
      />
      <Stack.Screen
        name="master-scope"
        options={{ title: 'Master scope' }}
      />
      <Stack.Screen
        name="date-format"
        options={{ title: 'Date & time format' }}
      />
      <Stack.Screen
        name="amount-format"
        options={{ title: 'Amount format' }}
      />
      <Stack.Screen name="currency" options={{ title: 'Currency' }} />
      <Stack.Screen
        name="financial-year"
        options={{ title: 'Financial year' }}
      />
      <Stack.Screen
        name="backup-restore"
        options={{ title: 'Backup & Restore' }}
      />
      <Stack.Screen name="excel" options={{ title: 'Excel' }} />
      <Stack.Screen name="excel-import" options={{ title: 'Import' }} />
      <Stack.Screen name="excel-export" options={{ title: 'Export' }} />
    </Stack>
  );
}
