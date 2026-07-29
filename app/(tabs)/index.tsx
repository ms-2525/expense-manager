import { useFocusEffect, useRouter, type Href } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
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
  formatMoneyMinor,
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
import { colors, fonts, fontSize, radii, space } from '@/ui/theme/tokens';

type HomeState = {
  accounts: Account[];
  currencySymbol: string;
  dateDisplayFormat: DateDisplayFormat;
  amountDisplayFormat: AmountDisplayFormat;
  loading: boolean;
  error: string | null;
};

function periodLabel(): string {
  const now = new Date();
  const month = now.toLocaleString('en-US', { month: 'short' });
  return `This month · ${month} ${now.getFullYear()}`;
}

export default function HomeScreen() {
  const router = useRouter();
  const { userId } = useDataMode();
  const [state, setState] = useState<HomeState>({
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
      setState((s) => ({
        ...s,
        loading: false,
        error: e instanceof Error ? e.message : 'Could not load home.',
      }));
    }
  }, [userId]);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  const balances = useMemo(
    () =>
      state.accounts.map((a) => ({
        account: a,
        balance: currentBalanceMinor(a.openingBalanceMinor, 0),
      })),
    [state.accounts],
  );

  /** Liquid-style total: non-card accounts only (blank type counts as asset). */
  const liquidTotal = useMemo(() => {
    return balances
      .filter((b) => !b.account.isCreditCard)
      .reduce((sum, b) => sum + b.balance, 0);
  }, [balances]);

  const liquidDisplay = formatMoneyMinor(
    liquidTotal,
    state.currencySymbol,
    state.amountDisplayFormat,
  );

  return (
    <Screen edges={['top', 'left', 'right', 'bottom']}>
      <AppHeader
        eyebrow="Your money"
        title="Overview"
        right={
          <HeaderIconButton
            icon="search-outline"
            accessibilityLabel="Search"
            onPress={() =>
              Alert.alert(
                'Search',
                'Search by payee, remarks, and T-id arrives with transactions.',
              )
            }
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
          <Pressable onPress={() => void load()}>
            <Text style={styles.retry}>Try again</Text>
          </Pressable>
        </View>
      ) : (
        <ScrollView
          style={styles.flex}
          contentContainerStyle={styles.scroll}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.periodRow}>
            <View style={styles.periodChip}>
              <Text style={styles.periodText}>{periodLabel()}</Text>
              <Text style={styles.periodCaret}>▾</Text>
            </View>
          </View>

          {balances.length > 0 ? (
            <View style={styles.totalCard}>
              <Text style={styles.totalLabel}>Liquid balance</Text>
              <Text
                style={[
                  styles.totalValue,
                  {
                    color:
                      liquidDisplay.colorRole === 'negative'
                        ? colors.moneyNegative
                        : liquidDisplay.colorRole === 'positive'
                          ? colors.moneyPositive
                          : colors.textPrimary,
                  },
                ]}
              >
                {liquidDisplay.text}
              </Text>
              <Text style={styles.totalHint}>
                Bank, cash & wallet · cards listed separately
              </Text>
            </View>
          ) : null}

          <View style={styles.sectionHead}>
            <Text style={styles.sectionTitle}>Accounts</Text>
            {balances.length > 0 ? (
              <Pressable
                onPress={() => router.push('/(tabs)/accounts')}
                hitSlop={8}
              >
                <Text style={styles.sectionLink}>Manage</Text>
              </Pressable>
            ) : null}
          </View>

          {balances.length === 0 ? (
            <EmptyState
              icon="wallet-outline"
              title="Add your first account"
              body="Set opening balances for bank, card, cash, or wallet — then your overview comes alive."
              actionLabel="Add account"
              onAction={() => router.push('/accounts/new')}
            />
          ) : (
            <View style={styles.stack}>
              {balances.map(({ account, balance }) => (
                <AccountCard
                  key={account.id}
                  account={account}
                  balanceMinor={balance}
                  currencySymbol={state.currencySymbol}
                  dateDisplayFormat={state.dateDisplayFormat}
                  amountDisplayFormat={state.amountDisplayFormat}
                  variant="home"
                  onPress={() =>
                    router.push(`/accounts/${account.id}/edit` as Href)
                  }
                />
              ))}
            </View>
          )}
        </ScrollView>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  scroll: {
    paddingBottom: space[24],
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  error: {
    fontFamily: fonts.medium,
    fontSize: fontSize.body,
    color: colors.moneyNegative,
    textAlign: 'center',
    marginBottom: space[12],
  },
  retry: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.body,
    color: colors.primaryBright,
  },
  periodRow: {
    marginBottom: space[16],
  },
  periodChip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: space[48],
    borderRadius: radii.md,
    backgroundColor: 'rgba(0, 8, 20, 0.55)',
    borderWidth: 1.5,
    borderColor: colors.strokeStrong,
    paddingHorizontal: space[14],
  },
  periodText: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.base,
    color: colors.textPrimary,
  },
  periodCaret: {
    fontFamily: fonts.medium,
    fontSize: fontSize.sm,
    color: colors.textSecondary,
  },
  totalCard: {
    borderRadius: radii.card,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.stroke,
    padding: space[16],
    marginBottom: space[20],
  },
  totalLabel: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.sm,
    color: colors.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  totalValue: {
    marginTop: space[6],
    fontFamily: fonts.extrabold,
    fontSize: fontSize['4xl'],
    letterSpacing: -0.6,
  },
  totalHint: {
    marginTop: space[6],
    fontFamily: fonts.regular,
    fontSize: fontSize.sm,
    color: colors.textMuted,
  },
  sectionHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: space[12],
  },
  sectionTitle: {
    fontFamily: fonts.bold,
    fontSize: fontSize.lg,
    color: colors.textPrimary,
  },
  sectionLink: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.base,
    color: colors.primaryBright,
  },
  stack: {
    gap: space[12],
  },
});
