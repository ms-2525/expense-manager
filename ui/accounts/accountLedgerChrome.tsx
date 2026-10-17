/**
 * Shared header chrome for account ledger stack screens.
 */

import { useNavigation, useRouter, type Href } from 'expo-router';
import { useCallback, useLayoutEffect, useState, type ReactNode } from 'react';
import {
  Platform,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import {
  DEFAULT_DATE_DISPLAY_FORMAT,
  formatYearMonthLabel,
  type DateDisplayFormat,
} from '@/domain/dates';
import type { AmountDisplayFormat } from '@/domain/money';
import type { AccountLedger } from '@/storage/local';
import { LoadingCenter } from '@/ui/components/LoadingSpinner';
import { AccountBalanceDetailOverlay } from '@/ui/accounts/AccountBalanceDetailOverlay';
import { accountBalanceDetailRows } from '@/ui/accounts/accountBalanceDetail';
import { accountBalanceCaption } from '@/ui/accounts/accountBalanceCaption';
import { AccountNotesIconButton } from '@/ui/accounts/AccountNotesIconButton';
import { accountLedgerHeaderActionFlags } from '@/ui/accounts/accountLedgerHeaderActions';
import { CashbackRatesHeaderMark } from '@/ui/analysis/cashbackPageIcons';
import {
  HeaderIconButton,
  stackHeaderActionsStyle,
} from '@/ui/components/AppHeader';
import { AppPressable } from '@/ui/components/AppPressable';
import {
  EmojiIcon,
  resolveAccountEmoji,
} from '@/ui/components/EmojiIcon';
import { GradientSurface } from '@/ui/components/GradientSurface';
import { LoadErrorState } from '@/ui/components/LoadErrorState';
import { MoneyPolarityPill } from '@/ui/components/MoneyPolarityPill';
import { ReconciledCheckBadge } from '@/ui/components/ReconciledCheckBadge';
import { Screen } from '@/ui/components/Screen';
import {
  moneyColor,
  moneyColorRoleForMinor,
} from '@/ui/presentation';
import { SmsHeaderIconButton } from '@/ui/sms/SmsHeaderIconButton';
import { buildTransactionSearchHref } from '@/ui/navigation/transactionSearchRoute';
import { colors, fonts, fontSize, layout, space } from '@/ui/theme/tokens';

export { formatYearMonthLabel };

export function AccountLedgerLoading() {
  return (
    <Screen edges={['left', 'right', 'bottom']}>
      <LoadingCenter />
    </Screen>
  );
}

export function AccountLedgerError({
  message,
  onRetry,
}: {
  message: string;
  onRetry: () => void;
}) {
  return (
    <Screen edges={['left', 'right', 'bottom']}>
      <View style={styles.center}>
        <LoadErrorState
          title="Could not load ledger"
          body={message}
          onRetry={onRetry}
        />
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
  currencySymbol,
  amountDisplayFormat,
  dateDisplayFormat = DEFAULT_DATE_DISPLAY_FORMAT,
}: {
  ledger: AccountLedger;
  headerBalance: BalanceParts | null;
  lastTxnDateLabel: string | null;
  /** Account-wide newest line is reconciled (months hub / recent header). */
  lastTxnReconciled?: boolean;
  hasNotes?: boolean;
  onNotesPress?: () => void;
  /** Credit-card "Remaining limit" line needs the same money formatting. */
  currencySymbol?: string;
  amountDisplayFormat?: AmountDisplayFormat;
  /** Statement and due sentences in the balance popup follow Settings. */
  dateDisplayFormat?: DateDisplayFormat;
}) {
  const [detailOpen, setDetailOpen] = useState(false);
  const accountEmoji = resolveAccountEmoji(
    ledger.account.icon,
    ledger.account.type,
  );
  const caption = accountBalanceCaption(lastTxnDateLabel);
  const balanceA11y = headerBalance
    ? caption.date
      ? `${caption.prefix} ${caption.date}: ${headerBalance.text}`
      : `${caption.prefix}: ${headerBalance.text}`
    : undefined;

  const balanceLine = headerBalance ? (
    <View
      style={styles.balanceRow}
      accessibilityRole="text"
      accessibilityLabel={balanceA11y}
    >
      <Text
        style={styles.balanceCaption}
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={0.7}
      >
        <Text style={styles.balancePrefix}>{caption.prefix}</Text>
        {caption.date ? (
          <Text style={styles.balanceDate}>{` ${caption.date}`}</Text>
        ) : null}
      </Text>
      <MoneyPolarityPill
        text={headerBalance.text}
        minor={headerBalance.minor}
        density="header"
      />
      {lastTxnReconciled ? (
        <ReconciledCheckBadge size={fontSize.xl} />
      ) : null}
    </View>
  ) : null;

  const detailRows =
    currencySymbol == null
      ? null
      : accountBalanceDetailRows({
          isCreditCard: ledger.account.isCreditCard,
          creditLimitMinor: ledger.account.creditLimitMinor,
          minimumBalanceMinor: ledger.account.minimumBalanceMinor,
          billingCycleDay: ledger.account.billingCycleDay,
          paymentDueDay: ledger.account.paymentDueDay,
          headerBalanceMinor: headerBalance?.minor,
          currencySymbol,
          amountDisplayFormat,
          dateDisplayFormat,
        });
  const remainingRow =
    detailRows?.find((row) => row.key === 'remaining') ?? null;
  if (detailRows == null && detailOpen) {
    setDetailOpen(false);
  }

  const remainingLabel = remainingRow
    ? remainingRow.shortfallText
      ? `Remaining limit ${remainingRow.value} (${remainingRow.shortfallText} short)`
      : `Remaining limit ${remainingRow.value}`
    : undefined;

  const remainingLine = remainingRow ? (
    <AppPressable
      accessibilityRole="button"
      accessibilityLabel={remainingLabel}
      accessibilityHint="Shows balance details"
      testID="account-remaining-limit"
      onPress={() => setDetailOpen(true)}
      style={styles.creditAvailableRow}
    >
      <Text style={styles.creditAvailableLabel} numberOfLines={1}>
        Remaining limit
      </Text>
      <Text
        style={[
          styles.creditAvailableAmount,
          {
            color: moneyColor(
              moneyColorRoleForMinor(remainingRow.colorMinor ?? 0),
            ),
          },
        ]}
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={0.7}
      >
        {remainingRow.value}
        {remainingRow.shortfallText ? (
          <Text style={styles.creditAvailableShortfall}>
            {` (${remainingRow.shortfallText} short)`}
          </Text>
        ) : null}
      </Text>
    </AppPressable>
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
      {remainingLine}
      {detailRows ? (
        <AccountBalanceDetailOverlay
          visible={detailOpen}
          accountName={ledger.account.name}
          rows={detailRows}
          onDismiss={() => setDetailOpen(false)}
        />
      ) : null}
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

/** SMS + add + search (statement: Cashback rates instead of search). */
export function useAccountLedgerHeaderActions(
  accountId: string | undefined,
  options: {
    allowAddTransaction?: boolean;
    /**
     * When set (month ledger), search opens with that civil month pre-selected
     * in Time frame — same pattern as account pre-select.
     */
    yearMonth?: string;
    /** CC statement: % ring opens Cashback report picker for this cycle. */
    cashbackRatesInsteadOfSearch?: boolean;
    /** When set, direct push (legacy). Prefer onCashbackPress + picker. */
    cashbackRatesHref?: Href | null;
    /** CC statement: open Cashback amount / rate picker. */
    onCashbackPress?: () => void;
    cashbackReportsReady?: boolean;
  } = {},
): void {
  const navigation = useNavigation();
  const router = useRouter();
  const allowAddTransaction = options.allowAddTransaction !== false;
  const yearMonth = options.yearMonth?.trim() || undefined;
  const cashbackRatesHref = options.cashbackRatesHref ?? null;
  const onCashbackPress = options.onCashbackPress;
  const cashbackReportsReady =
    options.cashbackReportsReady === true ||
    onCashbackPress != null ||
    cashbackRatesHref != null;
  const flags = accountLedgerHeaderActionFlags({
    allowAddTransaction,
    cashbackRatesInsteadOfSearch:
      options.cashbackRatesInsteadOfSearch === true ||
      cashbackReportsReady,
  });

  const goAdd = useCallback(() => {
    if (!accountId) return;
    router.push(
      `/transactions/new?accountId=${encodeURIComponent(accountId)}` as Href,
    );
  }, [accountId, router]);

  const goCashbackRates = useCallback(() => {
    if (onCashbackPress) {
      onCashbackPress();
      return;
    }
    if (!cashbackRatesHref) return;
    router.push(cashbackRatesHref);
  }, [onCashbackPress, cashbackRatesHref, router]);

  const goSearch = useCallback(() => {
    if (!accountId) return;
    router.push(
      buildTransactionSearchHref({
        accountIds: [accountId],
        yearMonth,
      }),
    );
  }, [accountId, yearMonth, router]);

  useLayoutEffect(() => {
    navigation.setOptions({
      headerRight: () => (
        <View style={stackHeaderActionsStyle.row}>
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
              onPress={goSearch}
            />
          ) : null}
          {flags.showCashbackRates ? (
            <HeaderIconButton
              iconElement={<CashbackRatesHeaderMark />}
              accessibilityLabel="Cashback reports for this statement"
              onPress={goCashbackRates}
              disabled={!cashbackReportsReady}
            />
          ) : null}
        </View>
      ),
    });
  }, [
    navigation,
    goAdd,
    goSearch,
    goCashbackRates,
    cashbackReportsReady,
    accountId,
    router,
    flags.showAdd,
    flags.showSms,
    flags.showSearch,
    flags.showCashbackRates,
  ]);
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: space[24],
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
    backgroundColor: colors.whiteA40,
  },
  accountNameChipFill: {
    alignSelf: 'stretch',
    paddingVertical: space[8],
    paddingHorizontal: space[12],
  },
  accountHeaderStack: {
    alignSelf: 'stretch',
    width: '100%',
    alignItems: 'stretch',
    gap: space[4],
    minWidth: 0,
  },
  accountNameLine: {
    position: 'relative',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'stretch',
    width: '100%',
    gap: space[8],
    minWidth: 0,
    paddingHorizontal: space[40] + space[4],
  },
  notesSlot: {
    position: 'absolute',
    right: 0,
    top: 0,
    bottom: 0,
    justifyContent: 'center',
    zIndex: 1,
  },
  accountName: {
    flexShrink: 1,
    minWidth: 0,
    fontFamily: fonts.semibold,
    fontSize: fontSize.xl,
    color: colors.textPrimary,
    textAlign: 'center',
  },
  balanceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
    gap: space[6],
    maxWidth: '100%',
    minWidth: 0,
    paddingHorizontal: space[4],
  },
  balanceCaption: {
    flexShrink: 1,
    minWidth: 0,
    fontFamily: fonts.medium,
    fontSize: fontSize.lg,
  },
  balancePrefix: {
    fontFamily: fonts.medium,
    fontSize: fontSize.lg,
    color: colors.textSoft,
  },
  balanceDate: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.lg,
    color: colors.accentPurple,
  },
  creditAvailableRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
    gap: space[6],
    maxWidth: '100%',
    minWidth: 0,
    paddingHorizontal: space[4],
  },
  creditAvailableLabel: {
    flexShrink: 1,
    minWidth: 0,
    fontFamily: fonts.medium,
    fontSize: fontSize.sm,
    color: colors.textMuted,
  },
  creditAvailableAmount: {
    flexShrink: 1,
    minWidth: 0,
    fontFamily: fonts.semibold,
    fontSize: fontSize.base,
    fontVariant: ['tabular-nums'],
  },
  creditAvailableShortfall: {
    fontFamily: fonts.medium,
    fontSize: fontSize.sm,
    color: colors.textMuted,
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
