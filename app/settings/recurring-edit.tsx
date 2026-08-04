/**
 * Settings → Intelligence → Recurring → Edit template (future only).
 */

import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';

import {
  deleteRecurringTemplate,
  getRecurringTemplate,
  openAppDatabase,
  updateRecurringTemplate,
  type RecurringTemplate,
  type RecurringTemplateInput,
} from '@/storage/local';
import { useDataMode } from '@/storage/mode/DataModeContext';
import { Screen } from '@/ui/components/Screen';
import { WarningDialog } from '@/ui/components/WarningDialog';
import { RecurringTemplateForm } from '@/ui/recurring/RecurringTemplateForm';
import { useTransactionFormMasters } from '@/ui/hooks/useTransactionFormMasters';
import { useNoticeDialog } from '@/ui/hooks/useNoticeDialog';
import { transactionScreenStyles as styles } from '@/ui/screens/transactionScreenStyles';
import { colors } from '@/ui/theme/tokens';

export default function RecurringEditScreen() {
  const router = useRouter();
  const { userId } = useDataMode();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { showError, noticeDialog } = useNoticeDialog();

  const {
    accounts,
    categories,
    subcategories,
    paymentModes,
    payees,
    cashbackRates,
    masterScopes,
    currencySymbol,
    dateDisplayFormat,
    timeDisplayFormat,
    amountDisplayFormat,
    loading: mastersLoading,
  } = useTransactionFormMasters();

  const [template, setTemplate] = useState<RecurringTemplate | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const load = useCallback(async () => {
    if (!userId || !id) {
      setLoading(false);
      return;
    }
    try {
      const db = await openAppDatabase();
      const row = await getRecurringTemplate(db, userId, id);
      setTemplate(row);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not load template.');
    } finally {
      setLoading(false);
    }
  }, [userId, id]);

  useEffect(() => {
    void load();
  }, [load]);

  async function handleSubmit(input: RecurringTemplateInput) {
    if (!userId || !id) {
      throw new Error('Profile not ready. Restart the app and try again.');
    }
    setSaving(true);
    setError(null);
    try {
      const db = await openAppDatabase();
      await updateRecurringTemplate(db, userId, id, input);
      router.back();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not save template.');
      setSaving(false);
      throw e;
    }
  }

  async function handleDelete() {
    if (!userId || !id) return;
    setDeleting(true);
    try {
      const db = await openAppDatabase();
      await deleteRecurringTemplate(db, userId, id);
      setConfirmDelete(false);
      router.back();
    } catch (e) {
      setDeleting(false);
      setConfirmDelete(false);
      showError('Could not delete', e);
    }
  }

  if (loading || mastersLoading) {
    return (
      <Screen contentStyle={styles.screenFlush}>
        <View style={styles.center}>
          <ActivityIndicator color={colors.primary} />
        </View>
      </Screen>
    );
  }

  if (!template) {
    return (
      <Screen contentStyle={styles.screenFlush}>
        <View style={styles.center}>
          <Text style={styles.error}>{error ?? 'Template not found.'}</Text>
        </View>
      </Screen>
    );
  }

  return (
    <Screen edges={['left', 'right']} contentStyle={styles.screenFlush}>
      <RecurringTemplateForm
        initial={template}
        accounts={accounts}
        categories={categories}
        subcategories={subcategories}
        paymentModes={paymentModes}
        payees={payees}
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
        tone="danger"
        title="Delete template?"
        message="Posted transactions stay in the ledger. Only this template rule is removed."
        confirmLabel="Delete"
        confirmDestructive
        loading={deleting}
        onCancel={() => setConfirmDelete(false)}
        onConfirm={() => void handleDelete()}
      />
      {noticeDialog}
    </Screen>
  );
}
