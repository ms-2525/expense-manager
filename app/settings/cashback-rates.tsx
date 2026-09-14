/**
 * Settings → Masters → Cashback rates.
 * Option A: Account-wise → account picker first (ticket 06).
 * Cap rules: header shield → `/settings/cashback-cap-rules`.
 * Reward conversion: header swap ring → `/settings/reward-conversion`.
 */

import { useNavigation, useRouter, type Href } from 'expo-router';
import { useLayoutEffect } from 'react';
import { View } from 'react-native';

import { RewardConversionHeaderRing } from '@/features/rewardConversion/ui/rewardConversionHeaderRing';
import { HeaderIconButton, stackHeaderActionsStyle } from '@/ui/components/AppHeader';
import { SimpleMasterSettingsRoute } from '@/ui/masters/SimpleMasterSettingsRoute';
import { createCashbackRatesManageConfig } from '@/ui/masters/simpleMasterConfigs';

const CASHBACK_CAP_RULES_PATH = '/settings/cashback-cap-rules' as Href;

export default function CashbackRatesScreen() {
  const navigation = useNavigation();
  const router = useRouter();

  useLayoutEffect(() => {
    navigation.setOptions({
      headerRight: () => (
        <View style={stackHeaderActionsStyle.row}>
          <RewardConversionHeaderRing />
          <HeaderIconButton
            icon="shield-outline"
            accessibilityLabel="Cashback cap rules"
            onPress={() => router.push(CASHBACK_CAP_RULES_PATH)}
          />
        </View>
      ),
    });
  }, [navigation, router]);

  return (
    <SimpleMasterSettingsRoute
      masterType="cashback_rate"
      pathRoot="Cashback rates"
      listPath="/settings/cashback-rates"
      entityLabel="cashback rates"
      countSingular="rate"
      countPlural="rates"
      createConfig={createCashbackRatesManageConfig}
    />
  );
}
