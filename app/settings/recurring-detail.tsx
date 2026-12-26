/**
 * Settings → Intelligence → Recurring → template detail (read-only).
 * Edit opens the existing form screen — same RecurringTemplateForm with readOnly.
 */

import { useLocalSearchParams, useNavigation, useRouter, type Href } from 'expo-router';
import { useCallback, useLayoutEffect } from 'react';
import { View } from 'react-native';

import { HeaderIconButton } from '@/ui/components/AppHeader';
import { LoadErrorState } from '@/ui/components/LoadErrorState';
import { Screen } from '@/ui/components/Screen';
import { LoadingSpinner } from '@/ui/components/LoadingSpinner';
import { useTransactionFormMasters } from '@/ui/hooks/useTransactionFormMasters';
import { listRefreshPaint } from '@/ui/presentation/listRefreshPaint';
import { RecurringTemplateForm } from '@/ui/recurring/RecurringTemplateForm';
import { useRecurringTemplate } from '@/ui/recurring/useRecurringTemplate';
import { transactionScreenStyles as styles } from '@/ui/screens/transactionScreenStyles';

export default function RecurringDetailScreen() {
  const router = useRouter();
  const navigation = useNavigation();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { template, loading, error, reload } = useRecurringTemplate(id);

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
    includeArchivedAccounts: true,
  });

  const handleEdit = useCallback(() => {
    if (!id) return;
    router.push(
      `/settings/recurring-edit?id=${encodeURIComponent(id)}` as Href,
    );
  }, [router, id]);

  useLayoutEffect(() => {
    const showEdit = !loading && !mastersLoading && template != null;
    navigation.setOptions({
      title: template?.name?.trim() || 'Template',
      headerRight: showEdit
        ? () => (
            <HeaderIconButton
              icon="create-outline"
              accessibilityLabel="Edit template"
              onPress={handleEdit}
            />
          )
        : undefined,
    });
  }, [navigation, loading, mastersLoading, template, handleEdit]);

  const paint = listRefreshPaint({
    loading: (loading || mastersLoading) && !template,
    error,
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
            body={error ?? 'Template not found.'}
            onRetry={() => void reload()}
          />
        </View>
      </Screen>
    );
  }

  return (
    <Screen edges={['left', 'right', 'bottom']} contentStyle={styles.screenFlush}>
      <RecurringTemplateForm
        key={template.updatedAt}
        readOnly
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
        currencySymbol={currencySymbol}
        dateDisplayFormat={dateDisplayFormat}
        timeDisplayFormat={timeDisplayFormat}
        amountDisplayFormat={amountDisplayFormat}
      />
    </Screen>
  );
}
