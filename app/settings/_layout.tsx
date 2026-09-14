import { Stack } from 'expo-router';

import { stackMotion } from '@/ui/motion';
import { stackHeaderScreenOptions } from '@/ui/navigation/stackScreenOptions';

/**
 * Without `index` + this anchor, React Navigation used the first declared
 * screen (`accounts`) as the stack default — cold start / reload could open
 * Accounts masters instead of Home.
 */
export const unstable_settings = {
  initialRouteName: 'index',
};

export default function SettingsStackLayout() {
  return (
    <Stack
      initialRouteName="index"
      screenOptions={{
        ...stackHeaderScreenOptions,
        animation: stackMotion.shell,
        animationDuration: stackMotion.shellDuration,
      }}
    >
      <Stack.Screen
        name="index"
        options={{ headerShown: false, title: 'Settings' }}
      />
      <Stack.Screen name="accounts" options={{ title: 'Accounts' }} />
      <Stack.Screen name="bill-trackers" options={{ title: 'Bill trackers' }} />
      <Stack.Screen
        name="bill-trackers-new"
        options={{
          title: 'New bill tracker',
          animation: stackMotion.sheet,
          animationDuration: stackMotion.sheetDuration,
        }}
      />
      <Stack.Screen
        name="bill-trackers-edit"
        options={{
          title: 'Edit bill tracker',
          animation: stackMotion.sheet,
          animationDuration: stackMotion.sheetDuration,
        }}
      />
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
        name="reward-conversion"
        options={{ title: 'Reward conversion' }}
      />
      <Stack.Screen
        name="cashback-cap-rules"
        options={{ title: 'Cashback cap rules' }}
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
      <Stack.Screen
        name="excel-import"
        options={{ title: 'Import transactions' }}
      />
      <Stack.Screen
        name="excel-import-masters"
        options={{ title: 'Import masters' }}
      />
      <Stack.Screen name="excel-export" options={{ title: 'Export' }} />
      <Stack.Screen name="full-backup" options={{ title: 'Full backup' }} />
      <Stack.Screen
        name="full-backup-create"
        options={{ title: 'Create backup' }}
      />
      <Stack.Screen
        name="full-backup-restore"
        options={{ title: 'Restore backup' }}
      />
      <Stack.Screen name="attachments" options={{ title: 'Attachments' }} />
      <Stack.Screen
        name="attachments-backup"
        options={{ title: 'Backup attachments' }}
      />
      <Stack.Screen
        name="attachments-restore"
        options={{ title: 'Restore attachments' }}
      />
      <Stack.Screen
        name="attachments-all"
        options={{ title: 'All attachments' }}
      />
      <Stack.Screen name="sms-helper" options={{ title: 'SMS Helper' }} />
      <Stack.Screen
        name="sms-mappings"
        options={{ title: 'SMS mappings' }}
      />
      <Stack.Screen
        name="sms-mappings-suggestions"
        options={{ title: 'SMS suggestions' }}
      />
      <Stack.Screen name="app-pin" options={{ title: 'App PIN' }} />
      <Stack.Screen name="recurring" options={{ title: 'Recurring' }} />
      <Stack.Screen
        name="recurring-detail"
        options={{
          title: 'Template',
        }}
      />
      <Stack.Screen
        name="recurring-new"
        options={{
          title: 'New template',
          // Same sheet enter as New transaction (tool over list, not drill).
          animation: stackMotion.sheet,
          animationDuration: stackMotion.sheetDuration,
        }}
      />
      <Stack.Screen
        name="recurring-edit"
        options={{
          title: 'Edit template',
          animation: stackMotion.sheet,
          animationDuration: stackMotion.sheetDuration,
        }}
      />
    </Stack>
  );
}
