import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet } from 'react-native';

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
import { AccountForm } from '@/ui/components/AccountForm';
import { Screen } from '@/ui/components/Screen';
import { leaveAfterMutation } from '@/ui/navigation/leaveAfterMutation';
import { colors } from '@/ui/theme/tokens';

export default function NewAccountScreen() {
  const router = useRouter();
  const { userId } = useDataMode();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [currencySymbol, setCurrencySymbol] = useState('₹');
  const [dateDisplayFormat, setDateDisplayFormat] =
    useState<DateDisplayFormat>(DEFAULT_DATE_DISPLAY_FORMAT);
  const [amountDisplayFormat, setAmountDisplayFormat] =
    useState<AmountDisplayFormat>(DEFAULT_AMOUNT_DISPLAY_FORMAT);
  const [accountTypes, setAccountTypes] = useState<AccountTypeRow[]>([]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      if (!userId) return;
      try {
        const db = await openAppDatabase();
        const [profile, types] = await Promise.all([
          getUserProfile(db, userId),
          listAccountTypes(db, userId),
        ]);
        if (!cancelled) {
          if (profile) {
            setCurrencySymbol(profile.currencySymbol);
            setDateDisplayFormat(profile.dateDisplayFormat);
            setAmountDisplayFormat(profile.amountDisplayFormat);
          }
          setAccountTypes(types);
        }
      } catch {
        // Non-fatal: form still works with default ₹ / formats.
        // Types may also be empty until user retries (retry by re-opening).
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [userId]);

  async function handleSubmit(input: AccountInput) {
    if (!userId) {
      setError('Profile not ready. Restart the app and try again.');
      return;
    }

    setSaving(true);
    setError(null);
    try {
      const db = await openAppDatabase();
      await createAccount(db, userId, input);
      leaveAfterMutation(() => router.back());
    } catch (e) {
      const message =
        e instanceof Error ? e.message : 'Could not save account.';
      setError(message);
      setSaving(false);
    }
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
});
