/**
 * Shared header chrome for account ledger stack screens.
 */

import { format, parse } from 'date-fns';
import { useNavigation, useRouter, type Href } from 'expo-router';
import { useCallback, useLayoutEffect, type ReactNode } from 'react';
import {
  ActivityIndicator,
  Platform,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import type { AccountLedger } from '@/storage/local';
import { moneyColorRoleForMinor, type MoneyColorRole } from '@/ui/presentation';
import { AccountNotesIconButton } from '@/ui/accounts/AccountNotesIconButton';
import { accountLedgerHeaderActionFlags } from '@/ui/accounts/accountLedgerHeaderActions';
import { accountCardsHref } from '@/ui/navigation/accountRoutes';
import { HeaderIconButton } from '@/ui/components/AppHeader';
import {
  EmojiIcon,
  resolveAccountEmoji,
} from '@/ui/components/EmojiIcon';
import { GradientSurface } from '@/ui/components/GradientSurface';
import { ReconciledCheckBadge } from '@/ui/components/ReconciledCheckBadge';
import { Screen } from '@/ui/components/Screen';
import { SmsHeaderIconButton } from '@/ui/sms/SmsHeaderIconButton';
import { colors, fonts, fontSize, layout, space } from '@/ui/theme/tokens';

export function formatYearMonthLabel(yearMonth: string): string {
  try {
    const d = parse(`${yearMonth}-01`, 'yyyy-MM-dd', new Date(2000, 0, 1));
    return format(d, 'MMMM yyyy');
  } catch {
    return yearMonth;
  }
}

export function moneyColor(role: MoneyColorRole): string {
  if (role === 'positive') return colors.moneyPositive;
  if (role === 'negative') return colors.moneyNegative;
  return colors.textPrimary;
}

export function AccountLedgerLoading() {
  return (
    <Screen edges={['left', 'right', 'bottom']}>
      <View style={styles.center}>
        <ActivityIndicator color={colors.primary} />
      </View>
    </Screen>
  );
}

export function AccountLedgerError({ message }: { message: string }) {
  return (
    <Screen edges={['left', 'right', 'bottom']}>
      <View style={styles.center}>
        <Text style={styles.error}>{message}</Text>
      </View>
    </Screen>
  );
}

type BalanceParts = { text: string; minor: number };

export function AccountBalanceStack({
  ledger,
  headerBalance,
  lastTxnDateLabel,
  lastTxnReconciled = false,
  hasNotes = false,
  onNotesPress,
}: {
  ledger: AccountLedger;
  headerBalance: BalanceParts | null;
  lastTxnDateLabel: string | null;
  /** Account-wide newest line is reconciled (months hub / recent header). */
  lastTxnReconciled?: boolean;
  hasNotes?: boolean;
  onNotesPress?: () => void;
}) {
  const accountEmoji = resolveAccountEmoji(
    ledger.account.icon,
    ledger.account.type,
  );

  const balanceLine = headerBalance ? (
    <View style={styles.balanceRow}>
      <Text
        style={styles.balanceLine}
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={0.7}
      >
        <Text style={styles.balancePrefix}>
          {lastTxnDateLabel ? `Bal on ${lastTxnDateLabel}: ` : 'Bal: '}
        </Text>
        <Text
          style={[
            styles.balanceAmount,
            {
              color: moneyColor(moneyColorRoleForMinor(headerBalance.minor)),
            },
          ]}
        >
          {headerBalance.text}
        </Text>
      </Text>
      {lastTxnReconciled ? (
        <ReconciledCheckBadge size={fontSize.xl} />
      ) : null}
    </View>
  ) : null;

  return (
    <View style={styles.accountHeaderStack}>
      <View style={styles.accountNameLine}>
        <EmojiIcon emoji={accountEmoji} size="sm" />
        <Text
          style={styles.accountName}
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.8}
        >
          {ledger.account.name}
        </Text>
        {onNotesPress ? (
          <View style={styles.notesSlot}>
            <AccountNotesIconButton
              hasNotes={hasNotes}
              onPress={onNotesPress}
            />
          </View>
        ) : null}
      </View>
      {balanceLine}
    </View>
  );
}

/** Identity band used on month / recent drill screens. */
export function AccountNameChip({
  children,
  dateRangeLabel,
}: {
  children: ReactNode;
  dateRangeLabel?: string | null;
}) {
  return (
    <View style={[styles.topBar, styles.bleedHeaderInset]}>
      <View style={styles.topText}>
        <View style={styles.accountNameChip}>
          <View style={styles.accountNameEdge} />
          <GradientSurface
            variant="custom"
            borderRadius={0}
            borderWidth={0}
            style={styles.accountNameChipFill}
          >
            {children}
          </GradientSurface>
          <View style={styles.accountNameEdge} />
        </View>
        {dateRangeLabel ? (
          <Text style={styles.dateRange} numberOfLines={1}>
            {dateRangeLabel}
          </Text>
        ) : null}
      </View>
    </View>
  );
}

/** SMS + add + search — same on months hub, month ledger, recent. */
export function useAccountLedgerHeaderActions(
  accountId: string | undefined,
  options: { allowAddTransaction?: boolean; isCreditCard?: boolean } = {},
): void {
  const navigation = useNavigation();
  const router = useRouter();
  const allowAddTransaction = options.allowAddTransaction !== false;
  const flags = accountLedgerHeaderActionFlags({
    allowAddTransaction,
    isCreditCard: options.isCreditCard,
  });

  const goAdd = useCallback(() => {
    if (!accountId) return;
    router.push(
      `/transactions/new?accountId=${encodeURIComponent(accountId)}` as Href,
    );
  }, [accountId, router]);

  useLayoutEffect(() => {
    navigation.setOptions({
      headerRight: () => (
        <View style={styles.headerActions}>
          {flags.showSms && Platform.OS === 'android' ? (
            <SmsHeaderIconButton
              accessibilityLabel="SMS inbox for this account"
              accountId={accountId}
              onPress={() => {
                if (!accountId) return;
                router.push(
                  `/sms-inbox?accountId=${encodeURIComponent(accountId)}` as Href,
                );
              }}
            />
          ) : null}
          {flags.showAdd ? (
            <HeaderIconButton
              icon="add-outline"
              accessibilityLabel="Add transaction"
              onPress={goAdd}
            />
          ) : null}
          {flags.showSearch ? (
            <HeaderIconButton
              icon="search-outline"
              accessibilityLabel="Search transactions"
              onPress={() => {
                if (!accountId) return;
                router.push(
                  `/transactions/search?accountId=${encodeURIComponent(accountId)}` as Href,
                );
              }}
            />
          ) : null}
          {flags.showCards ? (
            <HeaderIconButton
              icon="card-outline"
              accessibilityLabel="Card statements"
              onPress={() => {
                if (!accountId) return;
                router.push(accountCardsHref(accountId));
              }}
            />
          ) : null}
        </View>
      ),
    });
  }, [
    navigation,
    goAdd,
    accountId,
    router,
    flags.showAdd,
    flags.showSms,
    flags.showSearch,
    flags.showCards,
  ]);
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: space[24],
  },
  error: {
    fontFamily: fonts.medium,
    fontSize: fontSize.base,
    color: colors.moneyNegative,
    textAlign: 'center',
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[8],
  },
  topBar: {
    paddingTop: space[6],
    paddingBottom: space[8],
  },
  topText: {
    alignSelf: 'stretch',
    width: '100%',
    minWidth: 0,
    alignItems: 'center',
  },
  accountNameChip: {
    alignSelf: 'stretch',
    width: '100%',
    marginBottom: space[6],
    overflow: 'hidden',
  },
  accountNameEdge: {
    alignSelf: 'stretch',
    height: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.38)',
  },
  accountNameChipFill: {
    alignSelf: 'stretch',
    paddingVertical: space[8],
    paddingHorizontal: space[12],
  },
  accountHeaderStack: {
    alignSelf: 'stretch',
    width: '100%',
    alignItems: 'center',
    gap: space[4],
    minWidth: 0,
  },
  accountNameLine: {
    position: 'relative',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space[8],
    minWidth: 0,
    maxWidth: '100%',
    paddingHorizontal: space[40] + space[4],
  },
  notesSlot: {
    position: 'absolute',
    right: 0,
    top: 0,
    bottom: 0,
    justifyContent: 'center',
  },
  accountName: {
    flexShrink: 1,
    minWidth: 0,
    fontFamily: fonts.semibold,
    fontSize: fontSize.xl,
    color: colors.textPrimary,
    textAlign: 'center',
  },
  balanceLine: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.xl,
    flexShrink: 1,
    minWidth: 0,
    maxWidth: '100%',
    textAlign: 'center',
    color: colors.textSoft,
  },
  balanceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space[6],
    maxWidth: '100%',
    minWidth: 0,
  },
  balancePrefix: {
    fontFamily: fonts.medium,
    fontSize: fontSize.xl,
    color: colors.textSoft,
  },
  balanceAmount: {
    fontFamily: fonts.bold,
    fontSize: fontSize.xl,
  },
  dateRange: {
    alignSelf: 'stretch',
    fontFamily: fonts.medium,
    fontSize: fontSize.xs,
    color: colors.textMuted,
    marginTop: space[4],
    textAlign: 'center',
  },
  bleedHeaderInset: {
    paddingHorizontal: layout.screenHorizontalPadding,
  },
});
