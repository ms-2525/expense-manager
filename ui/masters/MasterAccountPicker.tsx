/**
 * Option A intermediate hop when a master type is Individual:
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

import {
  listAccounts,
  openAppDatabase,
  type Account,
} from '@/storage/local';
import { useDataMode } from '@/storage/mode/DataModeContext';
import { resolveAccountEmoji } from '@/ui/components/EmojiIcon';
import { GradientSurface } from '@/ui/components/GradientSurface';
import { Screen } from '@/ui/components/Screen';
import { colors, fonts, fontSize, radii, space, textStyles } from '@/ui/theme/tokens';

type Props = {
  /** Human label e.g. "tags" */
  entityLabel: string;
  /**
   * Path without query, e.g. `/settings/tags`.
   * Navigates to `${path}?accountId=…`
   */
  listPath: string;
};

export function MasterAccountPicker({ entityLabel, listPath }: Props) {
  const router = useRouter();
  const { userId } = useDataMode();
  const [accounts, setAccounts] = useState<Account[]>([]);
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
          if (!cancelled) {
            setAccounts(list);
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
    }, [userId]),
  );

  if (loading) {
    return (
      <Screen>
        <View style={styles.center}>
          <ActivityIndicator color={colors.primary} />
        </View>
      </Screen>
    );
  }

  if (error) {
    return (
      <Screen>
        <View style={styles.center}>
          <Text style={styles.error}>{error}</Text>
        </View>
      </Screen>
    );
  }

  return (
    <Screen>
      <Text style={styles.hint}>
        Choose an account to manage its {entityLabel}. Each account has its own
        list.
      </Text>
      {accounts.length === 0 ? (
        <Text style={styles.empty}>
          No accounts yet. Add an account first, then come back here.
        </Text>
      ) : (
        <View style={styles.list}>
          {accounts.map((account) => (
            <AppPressable
              key={account.id}
              accessibilityRole="button"
              accessibilityLabel={`Manage ${entityLabel} for ${account.name}`}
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
                  <Text style={styles.name} numberOfLines={1}>
                    {account.name}
                  </Text>
                  {account.type ? (
                    <Text style={styles.type} numberOfLines={1}>
                      {account.type}
                    </Text>
                  ) : null}
                </View>
                <Text style={styles.chevron}>›</Text>
              </GradientSurface>
            </AppPressable>
          ))}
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
  error: {
    fontFamily: fonts.medium,
    fontSize: fontSize.body,
    color: colors.moneyNegative,
    textAlign: 'center',
  },
  hint: {
    ...textStyles.subtext,
    marginBottom: space[16],
    lineHeight: 20,
  },
  empty: {
    fontFamily: fonts.medium,
    fontSize: fontSize.body,
    color: colors.textMuted,
    textAlign: 'center',
    marginTop: space[24],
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
  },
  pressed: {
    opacity: 0.9,
  },
  emoji: {
    fontSize: 22,
    lineHeight: 28,
  },
  rowBody: {
    flex: 1,
    minWidth: 0,
  },
  name: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.body,
    color: colors.textPrimary,
  },
  type: {
    ...textStyles.subtext,
    marginTop: 2,
  },
  chevron: {
    fontFamily: fonts.bold,
    fontSize: fontSize.xl,
    color: colors.textMuted,
  },
});
