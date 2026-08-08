/**
 * Settings → Intelligence → Recurring → template detail (read-only).
 * Edit opens the existing form screen — same RecurringTemplateForm with readOnly.
 */

import { useLocalSearchParams, useNavigation, useRouter, type Href } from 'expo-router';
import { useCallback, useLayoutEffect } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';

import { HeaderIconButton } from '@/ui/components/AppHeader';
import { Screen } from '@/ui/components/Screen';
import { useTransactionFormMasters } from '@/ui/hooks/useTransactionFormMasters';
import { RecurringTemplateForm } from '@/ui/recurring/RecurringTemplateForm';
import { useRecurringTemplate } from '@/ui/recurring/useRecurringTemplate';
import { transactionScreenStyles as styles } from '@/ui/screens/transactionScreenStyles';
import { colors } from '@/ui/theme/tokens';

export default function RecurringDetailScreen() {
  const router = useRouter();
  const navigation = useNavigation();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { template, loading, error } = useRecurringTemplate(id);

  const {
    accounts,
    accountTypes,
    groupAccountsByType,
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
