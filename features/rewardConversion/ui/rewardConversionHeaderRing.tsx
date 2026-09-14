/**
 * Cashback rates header ring → Reward conversion.
 * Renders nothing when the feature flag is off, so the shield stays alone.
 */

import { useRouter, type Href } from 'expo-router';

import { HeaderIconButton } from '@/ui/components/AppHeader';

import { REWARD_CONVERSION_ENABLED } from '../config';
import { REWARD_CONVERSION_PATH } from '../routes';

export function RewardConversionHeaderRing() {
  const router = useRouter();

  if (!REWARD_CONVERSION_ENABLED) return null;

  return (
    <HeaderIconButton
      icon="swap-horizontal"
      accessibilityLabel="Reward conversion"
      onPress={() => router.push(REWARD_CONVERSION_PATH as Href)}
    />
  );
}
