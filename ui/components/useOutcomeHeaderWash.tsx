/**
 * Stack header wash for success / fail outcome screens.
 * Pairs with Screen `canvasTint` so the bar matches the body.
 */

import { useNavigation } from 'expo-router';
import { useLayoutEffect } from 'react';

import { TransactionTypeHeaderWash } from '@/ui/components/transactionFormChrome';
import {
  outcomeWash,
  type OutcomeKind,
} from '@/ui/presentation/outcomePaint';
import { colors } from '@/ui/theme/tokens';

export function useOutcomeHeaderWash(outcome: OutcomeKind | null): void {
  const navigation = useNavigation();
  useLayoutEffect(() => {
    if (!outcome) {
      navigation.setOptions({
        headerStyle: { backgroundColor: colors.background },
        headerBackground: undefined,
      });
      return;
    }
    const tint = outcomeWash(outcome);
    navigation.setOptions({
      headerStyle: { backgroundColor: 'transparent' },
      headerBackground: () => <TransactionTypeHeaderWash tint={tint} />,
    });
  }, [navigation, outcome]);
}
