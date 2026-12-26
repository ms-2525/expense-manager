/**
 * Bank check list for one account. Renders rows; match and gap words
 * already live on each row.
 */

import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { formatIsoForDisplay, type DateDisplayFormat } from '@/domain/dates';
import type { AmountDisplayFormat } from '@/domain/money';
import { BankCheckDayCard } from '@/ui/accounts/BankCheckDayCard';
import { EmptyState } from '@/ui/components/EmptyState';
import { LoadErrorState } from '@/ui/components/LoadErrorState';
import { LoadingCenter } from '@/ui/components/LoadingSpinner';
import { Screen } from '@/ui/components/Screen';
import { stockBalanceAmountDisplay } from '@/ui/presentation';
import { listRefreshPaint } from '@/ui/presentation/listRefreshPaint';
import { colors, fonts, fontSize, layout, space } from '@/ui/theme/tokens';

export type BankCheckListDay = {
  id: string;
  checkDate: string;
  amountMinor: number;
  appBalanceMinor: number;
  kind: 'match' | 'gap';
  statusLabel: string;
  /** `same` is the small mark. `earlier` is the gold line. */
  dateMarkKind: 'same' | 'earlier';
  dateMarkText: string;
};

export function BankCheckList({
  loading,
  error,
  notFound,
  days,
  currencySymbol,
  dateDisplayFormat,
  amountDisplayFormat,
  onRetry,
  onAdd,
  onBack,
  onOpenDay,
}: {
  loading: boolean;
  error: string | null;
  notFound: boolean;
  days: readonly BankCheckListDay[];
  currencySymbol: string;
  dateDisplayFormat: DateDisplayFormat;
  amountDisplayFormat: AmountDisplayFormat;
  onRetry: () => void;
  onAdd: () => void;
  onBack: () => void;
  onOpenDay: (day: BankCheckListDay) => void;
}) {
  if (notFound) {
    return (
      <Screen edges={['left', 'right', 'bottom']}>
        <EmptyState
          title="Account not found"
          body="This account is not on this phone."
          actionLabel="Back"
          onAction={onBack}
        />
      </Screen>
    );
  }

  const paint = listRefreshPaint({
    loading,
    error,
    rowCount: days.length,
  });

  if (paint === 'loading') {
    return (
      <Screen edges={['left', 'right', 'bottom']}>
        <LoadingCenter />
      </Screen>
    );
  }

  if (paint === 'error') {
    return (
      <Screen edges={['left', 'right', 'bottom']}>
        <View style={styles.center}>
          <LoadErrorState
            title="Could not load bank checks"
            body={error ?? 'Could not load bank checks.'}
            onRetry={onRetry}
          />
        </View>
      </Screen>
    );
  }

  return (
    <Screen edges={['left', 'right', 'bottom']} contentStyle={styles.flex}>
      <ScrollView
        style={styles.flex}
        showsVerticalScrollIndicator={false}
        overScrollMode="never"
        contentContainerStyle={
          days.length === 0 ? styles.emptyContainer : styles.listPad
        }
      >
        {error ? <Text style={styles.refreshError}>{error}</Text> : null}
        {days.length === 0 ? (
          <EmptyState
            title="No bank checks yet"
            body="Save the balance from your bank for a day and see if it matches this account."
            actionLabel="Add bank check"
            onAction={onAdd}
          />
        ) : (
          days.map((item) => {
            const dateLabel = formatIsoForDisplay(
              item.checkDate,
              dateDisplayFormat,
            );
            const bank = stockBalanceAmountDisplay(
              item.amountMinor,
              currencySymbol,
              amountDisplayFormat,
            );
            const app = stockBalanceAmountDisplay(
              item.appBalanceMinor,
              currencySymbol,
              amountDisplayFormat,
            );
            return (
              <BankCheckDayCard
                key={item.id}
                dateLabel={dateLabel}
                bankAmountText={bank.text}
                appAmountText={app.text}
                appAmountColor={
                  item.kind === 'gap' ? colors.moneyNegative : app.color
                }
                kind={item.kind}
                statusLabel={item.statusLabel}
                dateMarkKind={item.dateMarkKind}
                dateMarkText={item.dateMarkText}
                onPress={() => onOpenDay(item)}
              />
            );
          })
        )}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  center: {
    flex: 1,
    justifyContent: 'center',
  },
  listPad: {
    paddingTop: space[8],
    paddingBottom: layout.screenBottomPadding,
  },
  emptyContainer: {
    flexGrow: 1,
    paddingBottom: layout.screenBottomPadding,
  },
  refreshError: {
    fontFamily: fonts.medium,
    fontSize: fontSize.sm,
    color: colors.moneyNegative,
    marginBottom: space[8],
  },
});
