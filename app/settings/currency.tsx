/**
 * Currency symbol (and optional code) — display only (ticket 08).
 * Never rewrites stored minor units.
 */

import { useCallback, useState } from 'react';
import { StyleSheet, Text } from 'react-native';

import {
  updateCurrency,
  type UserProfile,
} from '@/storage/local/profile';
import { Button } from '@/ui/components/Button';
import { KeyboardAwareScroll } from '@/ui/components/KeyboardAwareScroll';
import { Screen } from '@/ui/components/Screen';
import { TextField } from '@/ui/components/TextField';
import {
  ProfileSettingLoadGate,
  useProfileSettingScreen,
} from '@/ui/hooks/useProfileSettingScreen';
import { MotionView } from '@/ui/motion';
import { colors, fonts, fontSize, layout, space } from '@/ui/theme/tokens';

export default function CurrencySettingsScreen() {
  const [symbol, setSymbol] = useState('₹');
  const [code, setCode] = useState('INR');
  const [savedHint, setSavedHint] = useState<string | null>(null);

  const applyProfile = useCallback((profile: UserProfile) => {
    setSymbol(profile.currencySymbol);
    setCode(profile.currencyCode);
  }, []);

  const {
    userId,
    loading,
    loadFailed,
    saving,
    error,
    setError,
    load,
    runWrite,
  } = useProfileSettingScreen({
    applyProfile,
    notFoundMessage: 'Could not load currency. Profile not found.',
    loadErrorFallback: 'Could not load currency.',
  });

  async function save() {
    setSavedHint(null);
    await runWrite({
      write: async (db, id) => {
        const profile = await updateCurrency(db, id, { symbol, code });
        setSymbol(profile.currencySymbol);
        setCode(profile.currencyCode);
      },
      onSuccess: () => {
        setSavedHint('Saved. Money labels use this symbol app-wide.');
      },
      saveErrorFallback: 'Could not save currency.',
    });
  }

  return (
    <ProfileSettingLoadGate
      loading={loading}
      loadFailed={loadFailed}
      error={error}
      loadErrorFallback="Could not load currency."
      onRetry={() => void load()}
    >
      <Screen edges={['left', 'right', 'bottom']}>
        <KeyboardAwareScroll contentContainerStyle={styles.pad}>
          <Text style={styles.intro}>
            Symbol shown next to amounts. Stored balances stay integer minor
            units — changing currency never rewrites the ledger.
          </Text>
          <TextField
            label="Symbol"
            value={symbol}
            onChangeText={(t) => {
              setSymbol(t);
              setError(null);
              setSavedHint(null);
            }}
            placeholder="₹"
            autoCapitalize="none"
            autoCorrect={false}
            maxLength={8}
          />
          <TextField
            label="Code"
            value={code}
            onChangeText={(t) => {
              setCode(t);
              setError(null);
              setSavedHint(null);
            }}
            placeholder="INR"
            autoCapitalize="characters"
            autoCorrect={false}
            maxLength={8}
            hint="Optional ISO-style code for Settings summary"
          />
          {error ? <Text style={styles.error}>{error}</Text> : null}
          {savedHint ? (
            <MotionView>
              <Text style={styles.hint}>{savedHint}</Text>
            </MotionView>
          ) : null}
          <Button
            label={saving ? 'Saving…' : 'Save'}
            variant="success"
            loading={saving}
            disabled={!userId}
            onPress={() => void save()}
          />
        </KeyboardAwareScroll>
      </Screen>
    </ProfileSettingLoadGate>
  );
}

const styles = StyleSheet.create({
  pad: {
    paddingTop: space[12],
    paddingBottom: layout.screenBottomPadding,
  },
  intro: {
    fontFamily: fonts.regular,
    fontSize: fontSize.sm,
    color: colors.textSoft,
    marginBottom: space[16],
    lineHeight: 20,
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
