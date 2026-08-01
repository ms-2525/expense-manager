import {
  useLocalSearchParams,
  useNavigation,
  useRouter,
} from 'expo-router';
import { useLayoutEffect, useRef, useState } from 'react';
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
import { leaveAfterMutation } from '@/ui/navigation/leaveAfterMutation';
import { useEnterTransitionReady } from '@/ui/navigation/useEnterTransitionReady';
import type { UnsavedLeaveGuardApi } from '@/ui/navigation/useUnsavedLeaveGuard';
import { transactionScreenStyles as styles } from '@/ui/screens/transactionScreenStyles';
import { colors } from '@/ui/theme/tokens';

export default function EditTransactionScreen() {
  const router = useRouter();
  const navigation = useNavigation();
  const enterReady = useEnterTransitionReady();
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
    linkedOriginal,
    loading,
    loadError,
  } = useTransactionFormMasters({
    transactionId: id,
    // Keep JS free during slide_from_bottom — SQLite starts after enter settles.
    enabled: enterReady,
  });

  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const leaveGuardRef = useRef<UnsavedLeaveGuardApi | null>(null);

  // Title (incl. T-id) only after enter settles — avoids header relayout mid-sheet.
  useLayoutEffect(() => {
    if (!enterReady) return;
    navigation.setOptions({
      title: titleWithTxnId('Edit transaction', txn?.displayId ?? null),
    });
  }, [navigation, txn?.displayId, enterReady]);

  async function handleSubmit(input: TransactionInput) {
    if (!userId || !id) {
      throw new Error('Profile not ready. Restart the app and try again.');
    }
    setSaving(true);
    setError(null);
    try {
      const db = await openAppDatabase();
      await updateTransaction(db, userId, id, input);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not save transaction.');
      setSaving(false);
      throw e;
    }
  }

  async function handleDelete() {
    if (!userId || !id) return;
    setDeleting(true);
    setError(null);
    try {
      const db = await openAppDatabase();
      await deleteTransaction(db, userId, id);
      leaveGuardRef.current?.allowLeaveOnce();
      leaveAfterMutation(() => router.back());
    } catch (e) {
      setConfirmDelete(false);
      setError(
        e instanceof Error ? e.message : 'Could not delete transaction.',
      );
      setDeleting(false);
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
        linkedOriginal={linkedOriginal}
        onSubmit={handleSubmit}
        onCancel={() => router.back()}
        onDelete={() => setConfirmDelete(true)}
        leaveGuardRef={leaveGuardRef}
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
