/**
 * Date display format detail (PRD §12.10) — edit only inside the tile, not on root Settings.
 */

import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import {
  DATE_DISPLAY_FORMATS,
  DEFAULT_DATE_DISPLAY_FORMAT,
  formatIsoForDisplay,
  type DateDisplayFormat,
} from '@/domain/dates';
import { openAppDatabase } from '@/storage/local';
import {
  getUserProfile,
  updateDateDisplayFormat,
} from '@/storage/local/profile';
import { useDataMode } from '@/storage/mode/DataModeContext';
import { Screen } from '@/ui/components/Screen';
import { colors, fonts, fontSize, radii, space } from '@/ui/theme/tokens';

const SAMPLE_ISO = '2026-01-05';

export default function DateFormatSettingsScreen() {
  const { userId } = useDataMode();
  const [dateFormat, setDateFormat] = useState<DateDisplayFormat>(
    DEFAULT_DATE_DISPLAY_FORMAT,
  );
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!userId) {
      setLoading(false);
      return;
    }
    try {
      const db = await openAppDatabase();
      const profile = await getUserProfile(db, userId);
      if (profile) setDateFormat(profile.dateDisplayFormat);
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  async function selectFormat(format: DateDisplayFormat) {
    if (!userId || format === dateFormat || saving) return;
    setSaving(true);
    setError(null);
    const previous = dateFormat;
    setDateFormat(format);
    try {
      const db = await openAppDatabase();
      await updateDateDisplayFormat(db, userId, format);
    } catch (e) {
      setDateFormat(previous);
      setError(e instanceof Error ? e.message : 'Could not save date format.');
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <Screen edges={['left', 'right', 'bottom']}>
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      </Screen>
    );
  }

  return (
    <Screen edges={['left', 'right', 'bottom']}>
      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.intro}>
          How dates appear in the app. Stored values always stay as YYYY-MM-DD
          in the database so 5 Jan never becomes 1 May.
        </Text>
        <View style={styles.group}>
          {DATE_DISPLAY_FORMATS.map((format, index) => {
            const selected = dateFormat === format;
            const sample = formatIsoForDisplay(SAMPLE_ISO, format, {
              withWeekday: true,
            });
            return (
              <View key={format}>
                {index > 0 ? <View style={styles.divider} /> : null}
                <Pressable
                  accessibilityRole="radio"
                  accessibilityState={{ selected }}
                  disabled={saving}
                  onPress={() => void selectFormat(format)}
                  style={({ pressed }) => [
                    styles.formatRow,
                    selected && styles.formatRowSelected,
                    pressed && styles.formatRowPressed,
                  ]}
                >
                  <View style={styles.formatText}>
                    <Text style={styles.formatTitle}>{format}</Text>
                    <Text style={styles.formatSample}>Example: {sample}</Text>
                  </View>
                  <View
                    style={[styles.radio, selected && styles.radioSelected]}
                  >
                    {selected ? <View style={styles.radioDot} /> : null}
                  </View>
                </Pressable>
              </View>
            );
          })}
        </View>
        {error ? <Text style={styles.error}>{error}</Text> : null}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  scroll: {
    paddingBottom: space[24],
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  intro: {
    marginBottom: space[12],
    marginHorizontal: space[4],
    fontFamily: fonts.regular,
    fontSize: fontSize.md,
    lineHeight: space[20],
    color: colors.textMuted,
  },
  group: {
    borderRadius: radii.card,
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.strokeStrong,
    overflow: 'hidden',
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: colors.strokeStrong,
  },
  formatRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: space[14],
    gap: space[12],
  },
  formatRowSelected: {
    backgroundColor: colors.primarySoft,
  },
  formatRowPressed: {
    opacity: 0.9,
  },
  formatText: {
    flex: 1,
  },
  formatTitle: {
    fontFamily: fonts.bold,
    fontSize: fontSize.base,
    color: colors.textPrimary,
  },
  formatSample: {
    marginTop: space[4],
    fontFamily: fonts.regular,
    fontSize: fontSize.sm,
    color: colors.textMuted,
  },
  radio: {
    width: space[22],
    height: space[22],
    borderRadius: radii.pill,
    borderWidth: 1.5,
    borderColor: colors.strokeStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioSelected: {
    borderColor: colors.primaryBright,
  },
  radioDot: {
    width: space[10],
    height: space[10],
    borderRadius: radii.pill,
    backgroundColor: colors.primaryBright,
  },
  error: {
    marginTop: space[12],
    fontFamily: fonts.medium,
    fontSize: fontSize.sm,
    color: colors.moneyNegative,
  },
});
