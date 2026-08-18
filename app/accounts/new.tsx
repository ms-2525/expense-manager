import { useRouter } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import {
  DEFAULT_DATE_DISPLAY_FORMAT,
  type DateDisplayFormat,
} from '@/domain/dates';
import {
  DEFAULT_AMOUNT_DISPLAY_FORMAT,
  type AmountDisplayFormat,
} from '@/domain/money';
import {
  createAccount,
  listAccountTypes,
  openAppDatabase,
  type AccountInput,
  type AccountTypeRow,
} from '@/storage/local';
import { getUserProfile } from '@/storage/local/profile';
import { useDataMode } from '@/storage/mode/DataModeContext';
import {
  newAccountLoadErrorMessage,
  newAccountPaint,
} from '@/ui/accounts/newAccountPaint';
import { AccountForm } from '@/ui/components/AccountForm';
import { LoadErrorState } from '@/ui/components/LoadErrorState';
import { Screen } from '@/ui/components/Screen';
import { LoadingSpinner } from '@/ui/components/LoadingSpinner';
import { SheetEnterShell } from '@/ui/navigation/SheetEnterShell';
import { useEnterTransitionReady } from '@/ui/navigation/useEnterTransitionReady';
import { colors } from '@/ui/theme/tokens';

export default function NewAccountScreen() {
  const router = useRouter();
  const { userId } = useDataMode();
  const enterReady = useEnterTransitionReady();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [currencySymbol, setCurrencySymbol] = useState('₹');
  const [dateDisplayFormat, setDateDisplayFormat] =
    useState<DateDisplayFormat>(DEFAULT_DATE_DISPLAY_FORMAT);
  const [amountDisplayFormat, setAmountDisplayFormat] =
    useState<AmountDisplayFormat>(DEFAULT_AMOUNT_DISPLAY_FORMAT);
  const [accountTypes, setAccountTypes] = useState<AccountTypeRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!userId) {
      setLoadError('Profile not ready. Restart the app and try again.');
      setLoading(false);
      return;
    }
    setLoading(true);
    setLoadError(null);
    try {
      const db = await openAppDatabase();
      const [profile, types] = await Promise.all([
        getUserProfile(db, userId),
        listAccountTypes(db, userId),
      ]);
      if (profile) {
        setCurrencySymbol(profile.currencySymbol);
        setDateDisplayFormat(profile.dateDisplayFormat);
        setAmountDisplayFormat(profile.amountDisplayFormat);
      }
      setAccountTypes(types);
    } catch (e) {
      setLoadError(newAccountLoadErrorMessage(e));
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    if (!enterReady) return;
    void load();
  }, [enterReady, load]);

  async function handleSubmit(input: AccountInput) {
    if (!userId) {
      setError('Profile not ready. Restart the app and try again.');
      throw new Error('Profile not ready. Restart the app and try again.');
    }

    setSaving(true);
    setError(null);
    try {
      const db = await openAppDatabase();
      await createAccount(db, userId, input);
    } catch (e) {
      const message =
        e instanceof Error ? e.message : 'Could not save account.';
      setError(message);
      setSaving(false);
      throw e instanceof Error ? e : new Error(message);
    }
  }

  if (!enterReady) {
    return <SheetEnterShell />;
  }

  const paint = newAccountPaint({ loading, error: loadError });

  if (paint === 'loading') {
    return (
      <Screen edges={['left', 'right']} contentStyle={styles.body}>
        <View style={styles.centered}>
          <LoadingSpinner />
        </View>
      </Screen>
    );
  }

  if (paint === 'error') {
    return (
      <Screen edges={['left', 'right']} contentStyle={styles.body}>
        <View style={styles.centered}>
          <LoadErrorState
            title="Could not load account types"
            body={loadError ?? 'Could not load account types.'}
            onRetry={() => void load()}
          />
        </View>
      </Screen>
    );
  }

  // Bottom inset owned by FormFooter so Cancel/Save sit centered in the shelf.
  return (
    <Screen edges={['left', 'right']} contentStyle={styles.body}>
      <AccountForm
        accountTypes={accountTypes}
        submitLabel="Save account"
        saving={saving}
        error={error}
        onClearError={() => setError(null)}
        currencySymbol={currencySymbol}
        dateDisplayFormat={dateDisplayFormat}
        amountDisplayFormat={amountDisplayFormat}
        onSubmit={handleSubmit}
        onCancel={() => router.back()}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  body: {
    flex: 1,
    backgroundColor: colors.background,
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
