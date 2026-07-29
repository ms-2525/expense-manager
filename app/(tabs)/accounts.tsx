import { useFocusEffect, useRouter, type Href } from 'expo-router';
import { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import {
  DEFAULT_DATE_DISPLAY_FORMAT,
  type DateDisplayFormat,
} from '@/domain/dates';
import {
  currentBalanceMinor,
  DEFAULT_AMOUNT_DISPLAY_FORMAT,
  type AmountDisplayFormat,
} from '@/domain/money';
import {
  listAccounts,
  openAppDatabase,
  type Account,
} from '@/storage/local';
import { getUserProfile } from '@/storage/local/profile';
import { useDataMode } from '@/storage/mode/DataModeContext';
import { AccountCard } from '@/ui/components/AccountCard';
import {
  AppHeader,
  HeaderIconButton,
} from '@/ui/components/AppHeader';
import { EmptyState } from '@/ui/components/EmptyState';
import { Screen } from '@/ui/components/Screen';
import { colors, fonts, fontSize, space } from '@/ui/theme/tokens';

type ListState = {
  accounts: Account[];
  currencySymbol: string;
  dateDisplayFormat: DateDisplayFormat;
  amountDisplayFormat: AmountDisplayFormat;
  loading: boolean;
  error: string | null;
};

export default function AccountsScreen() {
  const router = useRouter();
  const { userId } = useDataMode();
  const [state, setState] = useState<ListState>({
    accounts: [],
    currencySymbol: '₹',
    dateDisplayFormat: DEFAULT_DATE_DISPLAY_FORMAT,
    amountDisplayFormat: DEFAULT_AMOUNT_DISPLAY_FORMAT,
    loading: true,
    error: null,
  });

  const load = useCallback(async () => {
    if (!userId) {
      setState((s) => ({
        ...s,
        loading: false,
        error: 'Profile not ready. Restart the app and try again.',
      }));
      return;
    }

    setState((s) => ({ ...s, loading: true, error: null }));
    try {
      const db = await openAppDatabase();
      const [accounts, profile] = await Promise.all([
        listAccounts(db, userId),
        getUserProfile(db, userId),
      ]);
      setState({
        accounts,
        currencySymbol: profile?.currencySymbol ?? '₹',
        dateDisplayFormat:
          profile?.dateDisplayFormat ?? DEFAULT_DATE_DISPLAY_FORMAT,
        amountDisplayFormat:
          profile?.amountDisplayFormat ?? DEFAULT_AMOUNT_DISPLAY_FORMAT,
        loading: false,
        error: null,
      });
    } catch (e) {
      const message =
        e instanceof Error ? e.message : 'Could not load accounts.';
      setState((s) => ({ ...s, loading: false, error: message }));
    }
  }, [userId]);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  return (
    <Screen edges={['top', 'left', 'right', 'bottom']}>
      <AppHeader
        title="Accounts"
        right={
          <HeaderIconButton
            icon="add"
            accessibilityLabel="Add account"
            onPress={() => router.push('/accounts/new')}
          />
        }
      />

      {state.loading ? (
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : state.error ? (
        <View style={styles.centered}>
          <Text style={styles.error}>{state.error}</Text>
          <Pressable onPress={() => void load()} style={styles.retry}>
            <Text style={styles.retryLabel}>Try again</Text>
          </Pressable>
        </View>
      ) : (
        <FlatList
          style={styles.flex}
          data={state.accounts}
          keyExtractor={(item) => item.id}
          contentContainerStyle={
            state.accounts.length === 0 ? styles.emptyList : styles.list
          }
          ItemSeparatorComponent={() => <View style={styles.sep} />}
          ListEmptyComponent={
            <EmptyState
              icon="card-outline"
              title="No accounts yet"
              body="Add a bank, credit card, cash, or wallet with opening balance and as-of date."
              actionLabel="Add account"
              onAction={() => router.push('/accounts/new')}
            />
          }
          renderItem={({ item }) => {
            const balance = currentBalanceMinor(item.openingBalanceMinor, 0);
            return (
              <AccountCard
                account={item}
                balanceMinor={balance}
                currencySymbol={state.currencySymbol}
                dateDisplayFormat={state.dateDisplayFormat}
                amountDisplayFormat={state.amountDisplayFormat}
                onPress={() =>
                  router.push(`/accounts/${item.id}/edit` as Href)
                }
              />
            );
          }}
        />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  list: {
    paddingBottom: space[16],
  },
  emptyList: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingBottom: space[32],
  },
  sep: {
    height: space[10],
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: space[16],
  },
  error: {
    fontFamily: fonts.medium,
    fontSize: fontSize.body,
    color: colors.moneyNegative,
    textAlign: 'center',
  },
  retry: {
    marginTop: space[12],
    padding: space[10],
  },
  retryLabel: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.body,
    color: colors.primaryBright,
  },
});
