/**
 * Shared statement landing fallback chrome for the statement page and its
 * full-page drill route (loading / error / missing card / missing cycle).
 */

import type { ReactElement } from 'react';
import { StyleSheet, View } from 'react-native';

import type { CardStatementLandingPaint } from '@/ui/cards/cardStatementLandingPaint';
import {
  AccountLedgerError,
  AccountLedgerLoading,
} from '@/ui/accounts/accountLedgerChrome';
import { EmptyState } from '@/ui/components/EmptyState';
import { Screen } from '@/ui/components/Screen';
import { space } from '@/ui/theme/tokens';

export function CardStatementFallback({
  landing,
  error,
  onRetry,
  onBack,
}: {
  landing: CardStatementLandingPaint;
  error: string | null;
  onRetry: () => void;
  onBack: () => void;
}): ReactElement | null {
  if (landing === 'ready') return null;
  if (landing === 'loading') return <AccountLedgerLoading />;
  if (landing === 'error') {
    return (
      <AccountLedgerError
        message={error ?? 'Could not load statement.'}
        onRetry={onRetry}
      />
    );
  }
  if (landing === 'notFound') {
    return (
      <Screen edges={['left', 'right', 'bottom']}>
        <View style={styles.center}>
          <EmptyState
            icon="card-outline"
            title="Card not found"
            body="This card is not on this phone."
            actionLabel="Back to Cards"
            onAction={onBack}
          />
        </View>
      </Screen>
    );
  }
  return (
    <Screen edges={['left', 'right', 'bottom']}>
      <View style={styles.center}>
        <EmptyState
          icon="card-outline"
          title="Statement not found"
          body="This cycle is not on this phone."
          actionLabel="Back"
          onAction={onBack}
        />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: space[24],
  },
});
