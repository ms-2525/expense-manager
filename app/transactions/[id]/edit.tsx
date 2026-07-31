import {
  useLocalSearchParams,
  useNavigation,
  useRouter,
} from 'expo-router';
import { useLayoutEffect, useState } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';

import {
  deleteTransaction,
  openAppDatabase,
  updateTransaction,
  type TransactionInput,
} from '@/storage/local';
import { useDataMode } from '@/storage/mode/DataModeContext';
import { Screen } from '@/ui/components/Screen';
import { TransactionForm } from '@/ui/components/TransactionForm';
import { WarningDialog } from '@/ui/components/WarningDialog';
import {
  titleWithTxnId,
  useTransactionFormMasters,
} from '@/ui/hooks/useTransactionFormMasters';
import { transactionScreenStyles as styles } from '@/ui/screens/transactionScreenStyles';
import { colors } from '@/ui/theme/tokens';

export default function EditTransactionScreen() {
  const router = useRouter();
  const navigation = useNavigation();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { userId } = useDataMode();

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
    transaction: txn,
    loading,
    loadError,
  } = useTransactionFormMasters({ transactionId: id });

  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  useLayoutEffect(() => {
    navigation.setOptions({
      title: titleWithTxnId('Edit transaction', txn?.displayId ?? null),
    });
  }, [navigation, txn?.displayId]);

  async function handleSubmit(input: TransactionInput) {
    if (!userId || !id) return;
    setSaving(true);
    setError(null);
    try {
      const db = await openAppDatabase();
      await updateTransaction(db, userId, id, input);
      router.back();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not save transaction.');
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!userId || !id) return;
    setDeleting(true);
    setError(null);
    try {
      const db = await openAppDatabase();
      await deleteTransaction(db, userId, id);
      router.back();
    } catch (e) {
      setConfirmDelete(false);
      setError(
        e instanceof Error ? e.message : 'Could not delete transaction.',
      );
      setDeleting(false);
    }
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

  if (loadError || !txn) {
    return (
      <Screen contentStyle={styles.screenFlush}>
        <View style={styles.center}>
          <Text style={styles.error}>{loadError ?? 'Not found.'}</Text>
        </View>
      </Screen>
    );
  }

  return (
    <Screen edges={['left', 'right']} contentStyle={styles.screenFlush}>
      <TransactionForm
        initial={txn}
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
        deleting={deleting}
        error={error}
        onClearError={() => setError(null)}
        currencySymbol={currencySymbol}
        dateDisplayFormat={dateDisplayFormat}
        timeDisplayFormat={timeDisplayFormat}
        amountDisplayFormat={amountDisplayFormat}
        onSubmit={handleSubmit}
        onCancel={() => router.back()}
        onDelete={() => setConfirmDelete(true)}
      />

      <WarningDialog
        visible={confirmDelete}
        title="Delete transaction?"
        message={`Delete ${txn.displayId}? Running balances will update. This cannot be undone.`}
        tone="danger"
        confirmLabel="Delete"
        confirmDestructive
        loading={deleting}
        onCancel={() => setConfirmDelete(false)}
        onConfirm={() => void handleDelete()}
      />
    </Screen>
  );
}
