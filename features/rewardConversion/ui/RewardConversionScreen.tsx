/**
 * Reward conversion — one `1 pt = ₹X` per live account.
 * Doorway: Cashback rates header ring (`RewardConversionHeaderRing`).
 * List / save rules live in `../domain` + `../storage`; this screen paints.
 */

import { useFocusEffect, useRouter, type Href } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import {
  ACCOUNT_TYPE_FILTER_ALL,
  AccountTypeFilterChips,
  AccountTypeGroupSection,
  buildAccountTypeFilterChips,
  filterAccountTypeGroups,
} from '@/ui/accounts/AccountTypeGroupingChrome';
import { AppPressable } from '@/ui/components/AppPressable';
import { LoadErrorState } from '@/ui/components/LoadErrorState';
import { LoadingSpinner } from '@/ui/components/LoadingSpinner';
import { EmptyState } from '@/ui/components/EmptyState';
import { resolveAccountEmoji } from '@/ui/components/EmojiIcon';
import { GradientSurface } from '@/ui/components/GradientSurface';
import { emojiGlyphTextStyle } from '@/ui/components/LeadingEmoji';
import { Screen } from '@/ui/components/Screen';
import { Subtext, TitleAboveSubtext } from '@/ui/components/Subtext';
import { useNoticeDialog } from '@/ui/hooks/useNoticeDialog';
import { useSoftRefreshLoading } from '@/ui/hooks/useSoftRefreshLoading';
import { listRefreshPaint } from '@/ui/presentation/listRefreshPaint';
import {
  DEFAULT_AMOUNT_DISPLAY_FORMAT,
  formatMoneyMinor,
  type AmountDisplayFormat,
} from '@/domain/money';
import type { MasterScope } from '@/domain/masters';
import {
  getMasterScope,
  getUserProfile,
  listAccountTypes,
  listAccounts,
  listCashbackRates,
  openAppDatabase,
  type Account,
  type AccountTypeRow,
} from '@/storage/local';
import { useDataMode } from '@/storage/mode/DataModeContext';
import { colors, fonts, fontSize, layout, radii, space } from '@/ui/theme/tokens';

import { REWARD_CONVERSION_ENABLED } from '../config';
import { CASHBACK_RATES_PATH } from '../routes';
import { REWARD_POINT_VALUE_PAISE_DEFAULT } from '../domain/parseInput';
import {
  filterRewardConversionAccounts,
  groupRewardConversionAccounts,
} from '../domain/listAccounts';
import { updateAccountRewardPointValue } from '../storage/accountValue';
import {
  applyRewardPointValueToExisting,
  countCashbackTxnsForAccount,
} from '../storage/apply';
import { RewardConversionEditorSheet } from './RewardConversionEditorSheet';

export function RewardConversionScreen() {
  const router = useRouter();
  const { userId } = useDataMode();
  const notice = useNoticeDialog();

  const [accounts, setAccounts] = useState<Account[]>([]);
  const [accountTypes, setAccountTypes] = useState<AccountTypeRow[]>([]);
  const [groupByType, setGroupByType] = useState(false);
  const [scope, setScope] = useState<MasterScope>('global');
  const [scopedAccountIds, setScopedAccountIds] = useState<ReadonlySet<string>>(
    () => new Set(),
  );
  const [currencySymbol, setCurrencySymbol] = useState('₹');
  const [amountFormat, setAmountFormat] = useState<AmountDisplayFormat>(
    DEFAULT_AMOUNT_DISPLAY_FORMAT,
  );
  const { loading, setLoading, beginSoftLoad, markSoftPainted } =
    useSoftRefreshLoading();
  const [error, setError] = useState<string | null>(null);
  const [editorAccount, setEditorAccount] = useState<Account | null>(null);
  const [editorVisible, setEditorVisible] = useState(false);
  const [saving, setSaving] = useState(false);
  const [applying, setApplying] = useState(false);
  const [applyCount, setApplyCount] = useState<number | null>(null);
  // Increments when the sheet closes/opens so a late count cannot land on the
  // wrong account.
  const applyCountRequestRef = useRef(0);
  const [typeFilter, setTypeFilter] = useState(ACCOUNT_TYPE_FILTER_ALL);
  const [collapsedTypeKeys, setCollapsedTypeKeys] = useState<Set<string>>(
    () => new Set(),
  );

  const load = useCallback(async () => {
    if (!REWARD_CONVERSION_ENABLED) return;
    if (!userId) {
      setLoading(false);
      setError('Profile not ready. Restart the app and try again.');
      return;
    }
    beginSoftLoad('reward-conversion');
    setError(null);
    try {
      const db = await openAppDatabase();
      const [list, types, profile, cashbackScope, rates] = await Promise.all([
        listAccounts(db, userId),
        listAccountTypes(db, userId),
        getUserProfile(db, userId),
        getMasterScope(db, userId, 'cashback_rate'),
        listCashbackRates(db, userId, { allAccounts: true }),
      ]);
      setAccounts(list);
      setAccountTypes(types);
      setGroupByType(profile?.groupAccountsByType ?? false);
      setScope(cashbackScope);
      setScopedAccountIds(
        new Set(
          rates
            .map((rate) => rate.accountId)
            .filter((id): id is string => id != null),
        ),
      );
      setCurrencySymbol(profile?.currencySymbol ?? '₹');
      setAmountFormat(
        profile?.amountDisplayFormat ?? DEFAULT_AMOUNT_DISPLAY_FORMAT,
      );
      markSoftPainted('reward-conversion');
    } catch (e) {
      setError(
        e instanceof Error ? e.message : 'Could not load reward conversion.',
      );
    } finally {
      setLoading(false);
    }
  }, [userId, beginSoftLoad, markSoftPainted, setLoading]);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  // Off switch: Expo file routes cannot be unregistered — bounce to the
  // Cashback rates screen. Every hook above stays unconditional.
  useEffect(() => {
    if (!REWARD_CONVERSION_ENABLED) {
      router.replace(CASHBACK_RATES_PATH as Href);
    }
  }, [router]);

  const rows = useMemo(
    () => filterRewardConversionAccounts(accounts, { scope, scopedAccountIds }),
    [accounts, scope, scopedAccountIds],
  );

  const groups = useMemo(
    () => groupRewardConversionAccounts(rows, accountTypes, groupByType),
    [rows, accountTypes, groupByType],
  );

  useEffect(() => {
    if (!groupByType) {
      setTypeFilter(ACCOUNT_TYPE_FILTER_ALL);
      setCollapsedTypeKeys(new Set());
      return;
    }
    if (
      typeFilter !== ACCOUNT_TYPE_FILTER_ALL &&
      !groups.some((group) => group.key === typeFilter)
    ) {
      setTypeFilter(ACCOUNT_TYPE_FILTER_ALL);
    }
  }, [groupByType, groups, typeFilter]);

  const typeFilterChips = useMemo(
    () => buildAccountTypeFilterChips(groups, rows.length),
    [groups, rows.length],
  );

  const visibleGroups = useMemo(
    () => filterAccountTypeGroups(groups, typeFilter),
    [groups, typeFilter],
  );

  if (!REWARD_CONVERSION_ENABLED) return null;

  const paint = listRefreshPaint({
    loading,
    error,
    rowCount: rows.length,
  });

  async function loadApplyCount(accountId: string, request: number) {
    if (!userId) return;
    try {
      const db = await openAppDatabase();
      const count = await countCashbackTxnsForAccount(db, userId, accountId);
      if (applyCountRequestRef.current !== request) return;
      setApplyCount(count);
    } catch (e) {
      if (applyCountRequestRef.current !== request) return;
      // Hide Apply rather than block editing on a failed count.
      setApplyCount(0);
      notice.showError(
        'Could not check existing cashback',
        e,
        'Could not count existing cashback.',
      );
    }
  }

  function openEditor(account: Account) {
    applyCountRequestRef.current += 1;
    setEditorAccount(account);
    setEditorVisible(true);
    setApplyCount(null);
    void loadApplyCount(account.id, applyCountRequestRef.current);
  }

  function closeEditor() {
    if (saving || applying) return;
    applyCountRequestRef.current += 1;
    setApplyCount(null);
    setEditorVisible(false);
  }

  function onSelectTypeFilter(key: string) {
    setTypeFilter(key);
    if (key !== ACCOUNT_TYPE_FILTER_ALL) {
      setCollapsedTypeKeys((prev) => {
        if (!prev.has(key)) return prev;
        const next = new Set(prev);
        next.delete(key);
        return next;
      });
    }
  }

  function toggleTypeCollapsed(key: string) {
    setCollapsedTypeKeys((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  }

  async function handleSave(paise: number) {
    if (!userId || !editorAccount) return;
    setSaving(true);
    try {
      const db = await openAppDatabase();
      await updateAccountRewardPointValue(
        db,
        userId,
        editorAccount.id,
        paise,
      );
      applyCountRequestRef.current += 1;
      setApplyCount(null);
      setEditorVisible(false);
      await load();
    } catch (e) {
      notice.showError(
        'Could not save',
        e,
        'Could not save reward point value.',
      );
    } finally {
      setSaving(false);
    }
  }

  /**
   * Apply to existing — one write saves the value and restamps every
   * cashback-% transaction on the account (0% included). The warning owns
   * the exclusive lock; this runs behind it.
   */
  async function handleApply(paise: number) {
    if (!userId || !editorAccount) return;
    setApplying(true);
    try {
      const db = await openAppDatabase();
      await applyRewardPointValueToExisting(
        db,
        userId,
        editorAccount.id,
        paise,
      );
      applyCountRequestRef.current += 1;
      setApplyCount(null);
      setEditorVisible(false);
      await load();
    } catch (e) {
      notice.showError(
        'Could not update existing cashback',
        e,
        'Could not update existing cashback.',
      );
    } finally {
      setApplying(false);
    }
  }

  function renderRow(account: Account, showType: boolean) {
    const isDefault =
      account.rewardPointValuePaise === REWARD_POINT_VALUE_PAISE_DEFAULT;
    const valueText = formatMoneyMinor(
      account.rewardPointValuePaise,
      currencySymbol,
      amountFormat,
    ).text;
    return (
      <AppPressable
        key={account.id}
        accessibilityRole="button"
        accessibilityLabel={`${account.name}, 1 point = ${valueText}`}
        onPress={() => openEditor(account)}
        style={({ pressed }) => pressed && styles.pressed}
      >
        <GradientSurface variant="custom" style={styles.row}>
          <Text style={styles.emoji}>
            {resolveAccountEmoji(account.icon, account.type)}
          </Text>
          <View style={styles.rowBody}>
            <TitleAboveSubtext numberOfLines={1}>
              {account.name}
            </TitleAboveSubtext>
            {showType && account.type ? (
              <Subtext numberOfLines={1}>{account.type}</Subtext>
            ) : null}
          </View>
          <Text
            style={[styles.value, isDefault && styles.valueMuted]}
            numberOfLines={1}
          >
            1 pt = {valueText}
          </Text>
        </GradientSurface>
      </AppPressable>
    );
  }

  const emptyBody =
    scope === 'account_wise'
      ? 'No accounts have a cashback rate yet. Add one in Cashback rates, or switch the cashback master to Global.'
      : 'Add an account first, then come back here.';

  return (
    <Screen edges={['left', 'right', 'bottom']}>
      {paint === 'loading' ? (
        <View style={styles.centered}>
          <LoadingSpinner />
        </View>
      ) : paint === 'error' ? (
        <View style={styles.centered}>
          <LoadErrorState
            title="Could not load reward conversion"
            body={error ?? 'Could not load reward conversion.'}
            onRetry={() => void load()}
          />
        </View>
      ) : paint === 'empty' ? (
        <EmptyState
          icon="swap-horizontal"
          title="No accounts to show"
          body={emptyBody}
        />
      ) : (
        <ScrollView
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
        >
          {error ? (
            <LoadErrorState
              title="Could not load reward conversion"
              body={error}
              onRetry={() => void load()}
            />
          ) : null}
          {groupByType ? (
            <>
              <AccountTypeFilterChips
                chips={typeFilterChips}
                selectedKey={typeFilter}
                onSelect={onSelectTypeFilter}
              />
              {visibleGroups.map((group) => (
                <AccountTypeGroupSection
                  key={group.key || 'no-type'}
                  groupKey={group.key}
                  label={group.label}
                  count={group.items.length}
                  collapsed={collapsedTypeKeys.has(group.key)}
                  onToggleCollapse={() => toggleTypeCollapsed(group.key)}
                >
                  <View style={styles.list}>
                    {group.items.map((account) => renderRow(account, false))}
                  </View>
                </AccountTypeGroupSection>
              ))}
            </>
          ) : (
            <View style={styles.list}>
              {rows.map((account) => renderRow(account, true))}
            </View>
          )}
        </ScrollView>
      )}

      <RewardConversionEditorSheet
        visible={editorVisible}
        account={editorAccount}
        saving={saving}
        applying={applying}
        applyCount={applyCount}
        currencySymbol={currencySymbol}
        amountFormat={amountFormat}
        onDismiss={closeEditor}
        onSave={handleSave}
        onApply={handleApply}
      />
      {notice.noticeDialog}
    </Screen>
  );
}

const styles = StyleSheet.create({
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  list: {
    gap: space[10],
    paddingBottom: layout.screenBottomPadding,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[12],
    paddingVertical: space[14],
    paddingHorizontal: space[14],
    borderRadius: radii.md,
    minHeight: 72,
  },
  pressed: {
    opacity: 0.9,
  },
  emoji: {
    ...emojiGlyphTextStyle,
  },
  rowBody: {
    flex: 1,
    minWidth: 0,
    gap: space[4],
  },
  value: {
    flexShrink: 0,
    fontFamily: fonts.semibold,
    fontSize: fontSize.body,
    color: colors.textPrimary,
    textAlign: 'right',
  },
  valueMuted: {
    color: colors.textMuted,
  },
});
