/**
 * Option A intermediate hop when a master type is Account-wise:
 * Settings → master tile → choose account → manage list.
 * Respects “Group accounts by type” (same chrome as Accounts; count-only headers).
 */

import { useRouter, type Href } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useFocusEffect } from 'expo-router';
import { AppPressable } from '@/ui/components/AppPressable';

import {
  groupAccountsByTypeOrder,
  type AccountTypeGroup,
} from '@/domain/accounts';
import type { MasterType } from '@/domain/masters';
import {
  countMasterRows,
  listAccountTypes,
  listAccounts,
  openAppDatabase,
  type Account,
  type AccountTypeRow,
} from '@/storage/local';
import { getUserProfile } from '@/storage/local/profile';
import { useDataMode } from '@/storage/mode/DataModeContext';
import {
  ACCOUNT_TYPE_FILTER_ALL,
  AccountTypeFilterChips,
  AccountTypeGroupSection,
  buildAccountTypeFilterChips,
  filterAccountTypeGroups,
} from '@/ui/accounts/AccountTypeGroupingChrome';
import { resolveAccountEmoji } from '@/ui/components/EmojiIcon';
import { LoadErrorState } from '@/ui/components/LoadErrorState';
import { GradientSurface } from '@/ui/components/GradientSurface';
import { emojiGlyphTextStyle } from '@/ui/components/LeadingEmoji';
import { Screen } from '@/ui/components/Screen';
import { Subtext, TitleAboveSubtext } from '@/ui/components/Subtext';
import { manageListStyles } from '@/ui/components/manageListStyles';
import { LoadingSpinner } from '@/ui/components/LoadingSpinner';
import { useSoftRefreshLoading } from '@/ui/hooks/useSoftRefreshLoading';
import { listRefreshPaint } from '@/ui/presentation/listRefreshPaint';
import { colors, fonts, fontSize, radii, space } from '@/ui/theme/tokens';

type Props = {
  /** Human label e.g. "tags" */
  entityLabel: string;
  /**
   * Path without query, e.g. `/settings/tags`.
   * Navigates to `${path}?accountId=…`
   */
  listPath: string;
  masterType: MasterType;
  /** Singular noun for per-account count, e.g. "rate". */
  countSingular: string;
  countPlural: string;
};

function countLabel(n: number, singular: string, plural: string): string {
  return n === 1 ? `1 ${singular}` : `${n} ${plural}`;
}

export function MasterAccountPicker({
  entityLabel,
  listPath,
  masterType,
  countSingular,
  countPlural,
}: Props) {
  const router = useRouter();
  const { userId } = useDataMode();
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [accountTypes, setAccountTypes] = useState<AccountTypeRow[]>([]);
  const [groupAccountsByType, setGroupAccountsByType] = useState(false);
  const [countsByAccountId, setCountsByAccountId] = useState<
    Record<string, number>
  >({});
  const { loading, setLoading, beginSoftLoad, markSoftPainted } =
    useSoftRefreshLoading();
  const [error, setError] = useState<string | null>(null);
  const [typeFilter, setTypeFilter] = useState(ACCOUNT_TYPE_FILTER_ALL);
  const [collapsedTypeKeys, setCollapsedTypeKeys] = useState<Set<string>>(
    () => new Set(),
  );

  const load = useCallback(async () => {
    if (!userId) {
      setError('Profile not ready.');
      setLoading(false);
      return;
    }
    const paintKey = `master-picker:${userId}:${masterType}`;
    beginSoftLoad(paintKey);
    setError(null);
    try {
      const db = await openAppDatabase();
      const [list, types, profile] = await Promise.all([
        listAccounts(db, userId),
        listAccountTypes(db, userId),
        getUserProfile(db, userId),
      ]);
      const counts = await Promise.all(
        list.map(async (account) => {
          const n = await countMasterRows(db, userId, masterType, {
            accountId: account.id,
          });
          return [account.id, n] as const;
        }),
      );
      setAccounts(list);
      setAccountTypes(types);
      setGroupAccountsByType(profile?.groupAccountsByType ?? false);
      setCountsByAccountId(Object.fromEntries(counts));
      markSoftPainted(paintKey);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not load accounts.');
    } finally {
      setLoading(false);
    }
  }, [userId, masterType, beginSoftLoad, markSoftPainted, setLoading]);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  const groups: AccountTypeGroup<Account>[] = useMemo(() => {
    if (!groupAccountsByType) return [];
    return groupAccountsByTypeOrder(accounts, accountTypes);
  }, [groupAccountsByType, accounts, accountTypes]);

  useEffect(() => {
    if (!groupAccountsByType) {
      setTypeFilter(ACCOUNT_TYPE_FILTER_ALL);
      setCollapsedTypeKeys(new Set());
      return;
    }
    if (
      typeFilter !== ACCOUNT_TYPE_FILTER_ALL &&
      !groups.some((g) => g.key === typeFilter)
    ) {
      setTypeFilter(ACCOUNT_TYPE_FILTER_ALL);
    }
  }, [groupAccountsByType, groups, typeFilter]);

  const typeFilterChips = useMemo(
    () => buildAccountTypeFilterChips(groups, accounts.length),
    [groups, accounts.length],
  );

  const visibleGroups = useMemo(
    () => filterAccountTypeGroups(groups, typeFilter),
    [groups, typeFilter],
  );

  const onSelectTypeFilter = useCallback((key: string) => {
    setTypeFilter(key);
    if (key !== ACCOUNT_TYPE_FILTER_ALL) {
      setCollapsedTypeKeys((prev) => {
        if (!prev.has(key)) return prev;
        const next = new Set(prev);
        next.delete(key);
        return next;
      });
    }
  }, []);

  const toggleTypeCollapsed = useCallback((key: string) => {
    setCollapsedTypeKeys((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  }, []);

  const openAccount = useCallback(
    (accountId: string) => {
      const href =
        `${listPath}?accountId=${encodeURIComponent(accountId)}` as Href;
      router.push(href);
    },
    [listPath, router],
  );

  const renderAccountRow = useCallback(
    (account: Account, showType: boolean) => {
      const count = countsByAccountId[account.id] ?? 0;
      return (
        <AppPressable
          key={account.id}
          accessibilityRole="button"
          accessibilityLabel={`Manage ${entityLabel} for ${account.name}, ${countLabel(count, countSingular, countPlural)}`}
          onPress={() => openAccount(account.id)}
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
            <Text style={styles.count} numberOfLines={1}>
              {countLabel(count, countSingular, countPlural)}
            </Text>
            <Text style={styles.chevron}>›</Text>
          </GradientSurface>
        </AppPressable>
      );
    },
    [
      countsByAccountId,
      countPlural,
      countSingular,
      entityLabel,
      openAccount,
    ],
  );

  const paint = listRefreshPaint({
    loading,
    error,
    rowCount: accounts.length,
  });

  if (paint === 'loading') {
    return (
      <Screen edges={['left', 'right', 'bottom']}>
        <View style={styles.center}>
          <LoadingSpinner />
        </View>
      </Screen>
    );
  }

  if (paint === 'error') {
    return (
      <Screen edges={['left', 'right', 'bottom']}>
        <View style={styles.center}>
          <LoadErrorState
            title="Could not load accounts"
            body={error ?? 'Could not load accounts.'}
            onRetry={() => void load()}
          />
        </View>
      </Screen>
    );
  }

  return (
    // Must scroll: account-type groups routinely exceed the viewport (cashback, tags, …).
    // End inset comes from Screen scrollContent (layout.screenBottomPadding) — do not pass flex:1
    // (pins height and blocks overflow).
    <Screen scroll edges={['left', 'right', 'bottom']}>
      {error ? <Text style={styles.refreshError}>{error}</Text> : null}
      <Text style={manageListStyles.hint}>
        Choose an account to manage its {entityLabel}. Each account has its own
        list.
      </Text>
      {accounts.length === 0 ? (
        <Text style={manageListStyles.empty}>
          No accounts yet. Add an account first, then come back here.
        </Text>
      ) : groupAccountsByType && groups.length > 0 ? (
        <View style={styles.list}>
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
                {group.items.map((account) =>
                  renderAccountRow(account, false),
                )}
              </View>
            </AccountTypeGroupSection>
          ))}
        </View>
      ) : (
        <View style={styles.list}>
          {accounts.map((account) => renderAccountRow(account, true))}
        </View>
      )}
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
  refreshError: {
    fontFamily: fonts.medium,
    fontSize: fontSize.sm,
    color: colors.moneyNegative,
    marginBottom: space[8],
  },
  list: {
    gap: space[10],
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
  count: {
    flexShrink: 0,
    fontFamily: fonts.semibold,
    fontSize: fontSize.body,
    color: colors.textSoft,
    textAlign: 'right',
  },
  chevron: {
    fontFamily: fonts.bold,
    fontSize: fontSize.xl,
    color: colors.textMuted,
  },
});
