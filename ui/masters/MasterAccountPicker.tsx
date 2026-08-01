/**
 * Option A intermediate hop when a master type is Account-wise:
 * Settings → master tile → choose account → manage list.
 */

import { useRouter, type Href } from 'expo-router';
import { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useFocusEffect } from 'expo-router';
import { AppPressable } from '@/ui/components/AppPressable';

import type { MasterType } from '@/domain/masters';
import {
  countMasterRows,
  listAccounts,
  openAppDatabase,
  type Account,
} from '@/storage/local';
import { useDataMode } from '@/storage/mode/DataModeContext';
import { resolveAccountEmoji } from '@/ui/components/EmojiIcon';
import { GradientSurface } from '@/ui/components/GradientSurface';
import { emojiGlyphTextStyle } from '@/ui/components/LeadingEmoji';
import { Screen } from '@/ui/components/Screen';
import { Subtext, TitleAboveSubtext } from '@/ui/components/Subtext';
import { manageListStyles } from '@/ui/components/manageListStyles';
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
  const [countsByAccountId, setCountsByAccountId] = useState<
    Record<string, number>
  >({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useFocusEffect(
    useCallback(() => {
      let cancelled = false;
      (async () => {
        if (!userId) {
          if (!cancelled) {
            setError('Profile not ready.');
            setLoading(false);
          }
          return;
        }
        try {
          const db = await openAppDatabase();
          const list = await listAccounts(db, userId);
          const counts = await Promise.all(
            list.map(async (account) => {
              const n = await countMasterRows(db, userId, masterType, {
                accountId: account.id,
              });
              return [account.id, n] as const;
            }),
          );
          if (!cancelled) {
            setAccounts(list);
            setCountsByAccountId(Object.fromEntries(counts));
            setError(null);
            setLoading(false);
          }
        } catch (e) {
          if (!cancelled) {
            setError(
              e instanceof Error ? e.message : 'Could not load accounts.',
            );
            setLoading(false);
          }
        }
      })();
      return () => {
        cancelled = true;
      };
    }, [userId, masterType]),
  );

  if (loading) {
    return (
      <Screen edges={['left', 'right', 'bottom']}>
        <View style={styles.center}>
          <ActivityIndicator color={colors.primary} />
        </View>
      </Screen>
    );
  }

  if (error) {
    return (
      <Screen edges={['left', 'right', 'bottom']}>
        <View style={styles.center}>
          <Text style={styles.error}>{error}</Text>
        </View>
      </Screen>
    );
  }

  return (
    <Screen edges={['left', 'right', 'bottom']} contentStyle={styles.body}>
      <Text style={manageListStyles.hint}>
        Choose an account to manage its {entityLabel}. Each account has its own
        list.
      </Text>
      {accounts.length === 0 ? (
        <Text style={manageListStyles.empty}>
          No accounts yet. Add an account first, then come back here.
        </Text>
      ) : (
        <View style={styles.list}>
          {accounts.map((account) => {
            const count = countsByAccountId[account.id] ?? 0;
            return (
              <AppPressable
                key={account.id}
                accessibilityRole="button"
                accessibilityLabel={`Manage ${entityLabel} for ${account.name}, ${countLabel(count, countSingular, countPlural)}`}
                onPress={() => {
                  const href =
                    `${listPath}?accountId=${encodeURIComponent(account.id)}` as Href;
                  router.push(href);
                }}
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
                    {account.type ? (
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
          })}
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  /** Match SimpleMasterManageScreen — stack header already owns top inset. */
  body: {
    flex: 1,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: space[24],
  },
  error: {
    fontFamily: fonts.medium,
    fontSize: fontSize.body,
    color: colors.moneyNegative,
    textAlign: 'center',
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
