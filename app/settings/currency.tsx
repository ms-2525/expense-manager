/**
 * Currency symbol (and optional code) — display only (ticket 08).
 * Never rewrites stored minor units.
 */

import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { openAppDatabase } from '@/storage/local';
import { getUserProfile, updateCurrency } from '@/storage/local/profile';
import { useDataMode } from '@/storage/mode/DataModeContext';
import { Button } from '@/ui/components/Button';
import { KeyboardAwareScroll } from '@/ui/components/KeyboardAwareScroll';
import { Screen } from '@/ui/components/Screen';
import { TextField } from '@/ui/components/TextField';
import { colors, fonts, fontSize, space } from '@/ui/theme/tokens';

export default function CurrencySettingsScreen() {
  const { userId } = useDataMode();
  const [symbol, setSymbol] = useState('₹');
  const [code, setCode] = useState('INR');
  const [loading, setLoading] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedHint, setSavedHint] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!userId) {
      setLoading(false);
      setLoadFailed(true);
      setError('Profile not ready.');
      return;
    }
    setLoading(true);
    setError(null);
    setLoadFailed(false);
    try {
      const db = await openAppDatabase();
      const profile = await getUserProfile(db, userId);
      if (!profile) {
        setLoadFailed(true);
        setError('Could not load currency. Profile not found.');
        return;
      }
      setSymbol(profile.currencySymbol);
      setCode(profile.currencyCode);
    } catch (e) {
      setLoadFailed(true);
      setError(e instanceof Error ? e.message : 'Could not load currency.');
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  async function save() {
    if (!userId || saving || loadFailed) return;
    setSaving(true);
    setError(null);
    setSavedHint(null);
    try {
      const db = await openAppDatabase();
      const profile = await updateCurrency(db, userId, { symbol, code });
      setSymbol(profile.currencySymbol);
      setCode(profile.currencyCode);
      setSavedHint('Saved. Money labels use this symbol app-wide.');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not save currency.');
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

  if (loadFailed) {
    return (
      <Screen edges={['left', 'right', 'bottom']}>
        <View style={styles.centered}>
          <Text style={styles.loadError}>
            {error ?? 'Could not load currency.'}
          </Text>
          <Button
            label="Retry"
            variant="primary"
            onPress={() => void load()}
            style={styles.retryBtn}
          />
        </View>
      </Screen>
    );
  }

  return (
    <Screen edges={['left', 'right', 'bottom']}>
      <KeyboardAwareScroll contentContainerStyle={styles.pad}>
        <Text style={styles.intro}>
          Symbol shown next to amounts. Stored balances stay integer minor units
          — changing currency never rewrites the ledger.
        </Text>
        <TextField
          label="Symbol"
          value={symbol}
          onChangeText={setSymbol}
          placeholder="₹"
          autoCapitalize="none"
          autoCorrect={false}
          maxLength={8}
        />
        <TextField
          label="Code"
          value={code}
          onChangeText={setCode}
          placeholder="INR"
          autoCapitalize="characters"
          autoCorrect={false}
          maxLength={8}
          hint="Optional ISO-style code for Settings summary"
        />
        {error ? <Text style={styles.error}>{error}</Text> : null}
        {savedHint ? <Text style={styles.hint}>{savedHint}</Text> : null}
        <Button
          label={saving ? 'Saving…' : 'Save'}
          variant="success"
          loading={saving}
          onPress={() => void save()}
        />
      </KeyboardAwareScroll>
    </Screen>
  );
}

const styles = StyleSheet.create({
  pad: {
    paddingTop: space[12],
    paddingBottom: space[40],
  },
  intro: {
    fontFamily: fonts.regular,
    fontSize: fontSize.sm,
    color: colors.textSoft,
    marginBottom: space[16],
    lineHeight: 20,
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: space[24],
    gap: space[16],
  },
  loadError: {
    fontFamily: fonts.medium,
    fontSize: fontSize.base,
    color: colors.moneyNegative,
    textAlign: 'center',
  },
  retryBtn: {
    minWidth: 140,
  },
  error: {
    fontFamily: fonts.medium,
    fontSize: fontSize.sm,
    color: colors.moneyNegative,
    marginBottom: space[10],
  },
  hint: {
    fontFamily: fonts.medium,
    fontSize: fontSize.sm,
    color: colors.moneyPositive,
    marginBottom: space[10],
  },
});
