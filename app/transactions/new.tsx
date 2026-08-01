import {
  useLocalSearchParams,
  useNavigation,
  useRouter,
} from 'expo-router';
import { useLayoutEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';

import { asTransactionCopySeed } from '@/domain/transactions';
import {
  createTransaction,
  openAppDatabase,
  type TransactionInput,
} from '@/storage/local';
import { useDataMode } from '@/storage/mode/DataModeContext';
import { Screen } from '@/ui/components/Screen';
import { TransactionForm } from '@/ui/components/TransactionForm';
import {
  titleWithTxnId,
  useTransactionFormMasters,
} from '@/ui/hooks/useTransactionFormMasters';
import { useEnterTransitionReady } from '@/ui/navigation/useEnterTransitionReady';
import { transactionScreenStyles as styles } from '@/ui/screens/transactionScreenStyles';
import { colors } from '@/ui/theme/tokens';

export default function NewTransactionScreen() {
  const router = useRouter();
  const navigation = useNavigation();
  const enterReady = useEnterTransitionReady();
  const { accountId, linkedTo, copyFrom } = useLocalSearchParams<{
    accountId?: string;
    linkedTo?: string;
    /** Source transaction id — open New prefilled (not saved until user saves). */
    copyFrom?: string;
  }>();
  const { userId } = useDataMode();

  // Copy and refund-link are separate entry paths; copy wins if both appear.
  const isCopy = Boolean(copyFrom);

  const {
    accounts,
    categories,
    subcategories,
    paymentModes,
    payees,
    tags,
    cashbackRates,
    masterScopes,
    currencySymbol,
    dateDisplayFormat,
    timeDisplayFormat,
    amountDisplayFormat,
    nextDisplayId,
    transaction: copySource,
    linkedOriginal,
    loading,
    loadError,
  } = useTransactionFormMasters({
    previewNextDisplayId: true,
    transactionId: isCopy ? copyFrom : undefined,
    linkedToId: isCopy ? undefined : linkedTo,
    // Keep JS free during slide_from_bottom — SQLite starts after enter settles.
    enabled: enterReady,
  });

  const copySeed = useMemo(
    () => (isCopy && copySource ? asTransactionCopySeed(copySource) : null),
    [isCopy, copySource],
  );

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Title (incl. T-id) only after enter settles — avoids header relayout mid-sheet.
  useLayoutEffect(() => {
    if (!enterReady) return;
    navigation.setOptions({
      title: titleWithTxnId('New transaction', nextDisplayId),
    });
  }, [navigation, nextDisplayId, enterReady]);

  async function handleSubmit(input: TransactionInput) {
    if (!userId) {
      throw new Error('Profile not ready. Restart the app and try again.');
    }
    setSaving(true);
    setError(null);
    try {
      const db = await openAppDatabase();
      await createTransaction(db, userId, input);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not save transaction.');
      setSaving(false);
      throw e;
    }
  }

  // During the sheet slide: solid fill only (no gradient, spinner, or form).
  if (!enterReady) {
    return <View style={styles.enterShell} />;
  }

  if (loading) {
    return (
      <Screen contentStyle={styles.screenFlush}>
        <View style={styles.center}>
          <ActivityIndicator color={colors.primary} />
        </View>
      </Screen>
    );
  }

  if (loadError && (accounts.length === 0 || isCopy)) {
    return (
      <Screen contentStyle={styles.screenFlush}>
        <View style={styles.center}>
          <Text style={styles.error}>{loadError}</Text>
        </View>
      </Screen>
    );
  }

  if (isCopy && !copySeed) {
    return (
      <Screen contentStyle={styles.screenFlush}>
        <View style={styles.center}>
          <Text style={styles.error}>Transaction not found.</Text>
        </View>
      </Screen>
    );
  }

  return (
    <Screen edges={['left', 'right']} contentStyle={styles.screenFlush}>
      <TransactionForm
        initial={copySeed}
        defaultAccountId={isCopy ? null : (accountId ?? null)}
        accounts={accounts}
        categories={categories}
        subcategories={subcategories}
        paymentModes={paymentModes}
        payees={payees}
        tags={tags}
        cashbackRates={cashbackRates}
        masterScopes={masterScopes ?? undefined}
        submitLabel="Save"
        saving={saving}
        error={error}
        onClearError={() => setError(null)}
        currencySymbol={currencySymbol}
        dateDisplayFormat={dateDisplayFormat}
        timeDisplayFormat={timeDisplayFormat}
        amountDisplayFormat={amountDisplayFormat}
        // Copy is independent — never carry refund link into the draft.
        linkedOriginal={isCopy ? null : linkedOriginal}
        onSubmit={handleSubmit}
        onCancel={() => router.back()}
      />
    </Screen>
  );
}
