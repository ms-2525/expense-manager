import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import {
  DEFAULT_DATE_DISPLAY_FORMAT,
  type DateDisplayFormat,
} from '@/domain/dates';
import {
  DEFAULT_AMOUNT_DISPLAY_FORMAT,
  type AmountDisplayFormat,
} from '@/domain/money';
import {
  getAccount,
  listAccountTypes,
  openAppDatabase,
  updateAccount,
  type Account,
  type AccountInput,
  type AccountTypeRow,
} from '@/storage/local';
import { getUserProfile } from '@/storage/local/profile';
import { useDataMode } from '@/storage/mode/DataModeContext';
import { AccountForm } from '@/ui/components/AccountForm';
import { Screen } from '@/ui/components/Screen';
import { colors, fonts, fontSize, space } from '@/ui/theme/tokens';

export default function EditAccountScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { userId } = useDataMode();
  const [account, setAccount] = useState<Account | null>(null);
  const [accountTypes, setAccountTypes] = useState<AccountTypeRow[]>([]);
  const [currencySymbol, setCurrencySymbol] = useState('₹');
  const [dateDisplayFormat, setDateDisplayFormat] =
    useState<DateDisplayFormat>(DEFAULT_DATE_DISPLAY_FORMAT);
  const [amountDisplayFormat, setAmountDisplayFormat] =
    useState<AmountDisplayFormat>(DEFAULT_AMOUNT_DISPLAY_FORMAT);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      if (!userId || !id) {
        if (!cancelled) {
          setLoadError('Missing account or profile.');
          setLoading(false);
        }
        return;
      }
      try {
        const db = await openAppDatabase();
        const [row, profile, types] = await Promise.all([
          getAccount(db, userId, id),
          getUserProfile(db, userId),
          listAccountTypes(db, userId),
        ]);
        if (!cancelled) {
          if (!row) {
            setLoadError('Account not found.');
          } else {
            setAccount(row);
            setAccountTypes(types);
            if (profile) {
              setCurrencySymbol(profile.currencySymbol);
              setDateDisplayFormat(profile.dateDisplayFormat);
              setAmountDisplayFormat(profile.amountDisplayFormat);
            }
          }
          setLoading(false);
        }
      } catch (e) {
        if (!cancelled) {
          setLoadError(
            e instanceof Error ? e.message : 'Could not load account.',
          );
          setLoading(false);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [userId, id]);

  async function handleSubmit(input: AccountInput) {
    if (!userId || !id) {
      setError('Profile not ready. Restart the app and try again.');
      return;
    }

    setSaving(true);
    setError(null);
    try {
      const db = await openAppDatabase();
      await updateAccount(db, userId, id, input);
      router.back();
    } catch (e) {
      const message =
        e instanceof Error ? e.message : 'Could not save account.';
      setError(message);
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

  if (loadError || !account) {
    return (
      <Screen edges={['left', 'right', 'bottom']}>
        <View style={styles.centered}>
          <Text style={styles.error}>{loadError ?? 'Account not found.'}</Text>
        </View>
      </Screen>
    );
  }

  return (
    <Screen edges={['left', 'right', 'bottom']} contentStyle={styles.body}>
      <AccountForm
        initial={account}
        accountTypes={accountTypes}
        submitLabel="Save changes"
        saving={saving}
        error={error}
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
    padding: space[20],
  },
  error: {
    fontFamily: fonts.medium,
    fontSize: fontSize.body,
    color: colors.moneyNegative,
    textAlign: 'center',
  },
});
