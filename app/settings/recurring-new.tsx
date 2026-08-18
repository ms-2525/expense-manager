/**
 * Settings → Intelligence → Recurring → Add template.
 */

import { useRouter } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import {
  createRecurringTemplate,
  openAppDatabase,
  type RecurringTemplateInput,
} from '@/storage/local';
import { useDataMode } from '@/storage/mode/DataModeContext';
import { LoadErrorState } from '@/ui/components/LoadErrorState';
import { Screen } from '@/ui/components/Screen';
import { LoadingSpinner } from '@/ui/components/LoadingSpinner';
import { RecurringTemplateForm } from '@/ui/recurring/RecurringTemplateForm';
import { useTransactionFormMasters } from '@/ui/hooks/useTransactionFormMasters';
import { SheetEnterShell } from '@/ui/navigation/SheetEnterShell';
import { useEnterTransitionReady } from '@/ui/navigation/useEnterTransitionReady';
import { transactionScreenStyles as styles } from '@/ui/screens/transactionScreenStyles';

export default function RecurringNewScreen() {
  const router = useRouter();
  const { userId } = useDataMode();
  const enterReady = useEnterTransitionReady();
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
    loading,
    loadError,
    reload,
  } = useTransactionFormMasters({
    // Keep JS free during sheet enter — same gate as New transaction.
    enabled: enterReady,
  });

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(input: RecurringTemplateInput) {
    if (!userId) {
      throw new Error('Profile not ready. Restart the app and try again.');
    }
    setSaving(true);
    setError(null);
    try {
      const db = await openAppDatabase();
      await createRecurringTemplate(db, userId, input);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not save template.');
      setSaving(false);
      throw e;
    }
  }

  if (!enterReady) {
    return <SheetEnterShell />;
  }

  if (loading) {
    return (
      <Screen contentStyle={styles.screenFlush}>
        <View style={styles.center}>
          <LoadingSpinner />
        </View>
      </Screen>
    );
  }

  if (loadError && accounts.length === 0) {
    return (
      <Screen contentStyle={styles.screenFlush}>
        <View style={styles.center}>
          <LoadErrorState
            title="Could not load"
            body={loadError}
            onRetry={reload}
          />
        </View>
      </Screen>
    );
  }

  return (
    <Screen edges={['left', 'right']} contentStyle={styles.screenFlush}>
      <RecurringTemplateForm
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
        error={error}
        onClearError={() => setError(null)}
        currencySymbol={currencySymbol}
        dateDisplayFormat={dateDisplayFormat}
        timeDisplayFormat={timeDisplayFormat}
        amountDisplayFormat={amountDisplayFormat}
        onSubmit={handleSubmit}
        onCancel={() => router.back()}
      />
    </Screen>
  );
}
