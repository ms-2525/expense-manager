/**
 * Bank check for one account — native stack push from the months hub.
 */

import { useLocalSearchParams } from 'expo-router';

import { BankCheckScreen } from '@/ui/accounts/BankCheckScreen';

export default function AccountBankCheckRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  if (!id) return null;
  return <BankCheckScreen accountId={id} />;
}
