/**
 * Settings → Masters → Payees.
 * Option A: Account-wise → account picker first (ticket 06).
 */

import { useLocalSearchParams } from 'expo-router';
import { useMemo } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';

import { Screen } from '@/ui/components/Screen';
import { MasterAccountPicker } from '@/ui/masters/MasterAccountPicker';
import { SimpleMasterManageScreen } from '@/ui/masters/SimpleMasterManageScreen';
import { createPayeesManageConfig } from '@/ui/masters/simpleMasterConfigs';
import { useMasterScopeGate } from '@/ui/masters/useMasterScopeGate';
import { colors } from '@/ui/theme/tokens';

export default function PayeesScreen() {
  const { accountId: accountIdParam } = useLocalSearchParams<{
    accountId?: string;
  }>();
  const accountId =
    typeof accountIdParam === 'string' && accountIdParam.length > 0
      ? accountIdParam
      : undefined;

  const { loading, needsAccountPicker, error } = useMasterScopeGate(
    'payee',
    accountId,
  );

  const config = useMemo(
    () => createPayeesManageConfig(accountId ?? null),
    [accountId],
  );

  if (loading) {
    return (
      <Screen>
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
          <ActivityIndicator color={colors.primary} />
        </View>
      </Screen>
    );
  }

  if (error) {
    return (
      <Screen>
        <View style={{ padding: 24 }}>
          <Text style={{ color: colors.moneyNegative }}>{error}</Text>
        </View>
      </Screen>
    );
  }

  if (needsAccountPicker) {
    return (
      <MasterAccountPicker
        entityLabel="payees"
        listPath="/settings/payees"
        masterType="payee"
        countSingular="payee"
        countPlural="payees"
      />
    );
  }

  return (
    <SimpleMasterManageScreen
      config={config}
      accountId={accountId ?? null}
      pathRoot="Payees"
    />
  );
}
