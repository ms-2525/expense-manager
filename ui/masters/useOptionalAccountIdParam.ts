/**
 * Reads optional `accountId` from the current Expo Router search params
 * (Option A Account-wise deep links).
 */

import { useLocalSearchParams } from 'expo-router';

export function useOptionalAccountIdParam(): string | undefined {
  const { accountId: accountIdParam } = useLocalSearchParams<{
    accountId?: string;
  }>();
  return typeof accountIdParam === 'string' && accountIdParam.length > 0
    ? accountIdParam
    : undefined;
}
