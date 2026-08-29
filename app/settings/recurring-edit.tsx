/**
 * Settings → Intelligence → Recurring → Edit template (future only).
 */

import { useLocalSearchParams, useRouter, type Href } from 'expo-router';
import { useRef, useState } from 'react';
import { View } from 'react-native';

import {
  deleteRecurringTemplate,
  openAppDatabase,
  updateRecurringTemplate,
  type RecurringTemplateInput,
} from '@/storage/local';
import { LoadErrorState } from '@/ui/components/LoadErrorState';
import { Screen } from '@/ui/components/Screen';
import { WarningDialog } from '@/ui/components/WarningDialog';
import { LoadingSpinner } from '@/ui/components/LoadingSpinner';
import type { UnsavedLeaveGuardApi } from '@/ui/navigation/useUnsavedLeaveGuard';
import { listRefreshPaint } from '@/ui/presentation/listRefreshPaint';
import { RecurringTemplateForm } from '@/ui/recurring/RecurringTemplateForm';
import { useRecurringTemplate } from '@/ui/recurring/useRecurringTemplate';
import { useTransactionFormMasters } from '@/ui/hooks/useTransactionFormMasters';
import { SheetEnterShell } from '@/ui/navigation/SheetEnterShell';
import { useEnterTransitionReady } from '@/ui/navigation/useEnterTransitionReady';
import { useNoticeDialog } from '@/ui/hooks/useNoticeDialog';
import { transactionScreenStyles as styles } from '@/ui/screens/transactionScreenStyles';

export default function RecurringEditScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { showError, noticeDialog } = useNoticeDialog();
  const enterReady = useEnterTransitionReady();
  const { userId, template, loading, error: loadError, reload } =
    useRecurringTemplate(id, { enabled: enterReady });

  const {
    accounts,
    accountTypes,
    groupAccountsByType,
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
    loading: mastersLoading,
  } = useTransactionFormMasters({
    enabled: enterReady,
    includeArchivedAccounts: true,
  });

  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const leaveGuardRef = useRef<UnsavedLeaveGuardApi | null>(null);

  async function handleSubmit(input: RecurringTemplateInput) {
    if (!userId || !id) {
      throw new Error('Profile not ready. Restart the app and try again.');
    }
    setSaving(true);
    setError(null);
    try {
      const db = await openAppDatabase();
      await updateRecurringTemplate(db, userId, id, input);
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
      leaveGuardRef.current?.allowLeaveOnce();
      // Pop past detail (if present) back to the list.
      router.replace('/settings/recurring' as Href);
    } catch (e) {
      setDeleting(false);
      setConfirmDelete(false);
      showError('Could not delete', e);
    }
  }

  if (!enterReady) {
    return <SheetEnterShell />;
  }

  const paint = listRefreshPaint({
    loading: (loading || mastersLoading) && !template,
    error: loadError,
    rowCount: template ? 1 : 0,
  });

  if (paint === 'loading') {
    return (
      <Screen contentStyle={styles.screenFlush}>
        <View style={styles.center}>
          <LoadingSpinner />
        </View>
      </Screen>
    );
  }

  if (paint === 'error' || !template) {
    return (
      <Screen contentStyle={styles.screenFlush}>
        <View style={styles.center}>
          <LoadErrorState
            title="Could not load template"
            body={error ?? loadError ?? 'Template not found.'}
            onRetry={() => void reload()}
          />
        </View>
      </Screen>
    );
  }

  return (
    <Screen edges={['left', 'right']} contentStyle={styles.screenFlush}>
      <RecurringTemplateForm
        key={template.updatedAt}
        initial={template}
        accounts={accounts}
        accountTypes={accountTypes}
        groupAccountsByType={groupAccountsByType}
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
        leaveGuardRef={leaveGuardRef}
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
        onConfirm={handleDelete}
      />
      {noticeDialog}
    </Screen>
  );
}
