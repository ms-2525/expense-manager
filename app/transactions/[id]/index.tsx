import { useLocalSearchParams, useNavigation, useRouter, type Href } from 'expo-router';
import { useCallback, useEffect, useLayoutEffect } from 'react';
import { Text, View } from 'react-native';

import { ARCHIVED_ACCOUNT_VIEW_ONLY_HINT } from '@/ui/accounts/archiveCopy';
import { HeaderIconButton, stackHeaderActionsStyle } from '@/ui/components/AppHeader';
import { Screen } from '@/ui/components/Screen';
import { TransactionDetailView } from '@/ui/components/TransactionDetailView';
import { LoadingSpinner } from '@/ui/components/LoadingSpinner';
import { useNoticeDialog } from '@/ui/hooks/useNoticeDialog';
import { useTransactionDetail } from '@/ui/hooks/useTransactionDetail';
import { SheetEnterShell } from '@/ui/navigation/SheetEnterShell';
import { useEnterTransitionReady } from '@/ui/navigation/useEnterTransitionReady';
import { transactionScreenStyles as styles } from '@/ui/screens/transactionScreenStyles';
import { colors } from '@/ui/theme/tokens';

export default function TransactionDetailScreen() {
  const router = useRouter();
  const navigation = useNavigation();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { showError, noticeDialog } = useNoticeDialog();
  const enterReady = useEnterTransitionReady();

  const detail = useTransactionDetail(id, { enabled: enterReady });

  const handleEdit = useCallback(() => {
    router.push(`/transactions/${id}/edit` as Href);
  }, [router, id]);

  const handleCopy = useCallback(() => {
    if (!id) return;
    router.push({
      pathname: '/transactions/new',
      params: { copyFrom: id },
    } as Href);
  }, [router, id]);

  const handleReconciledChange = useCallback(
    (next: boolean) => {
      void detail.setIsReconciled(next).catch((e) => {
        showError('Could not update reconciled', e);
      });
    },
    [detail.setIsReconciled, showError],
  );

  // After delete (or a stale link), leave instead of parking on "not found."
  const missingTransaction =
    !detail.loading &&
    detail.transaction == null &&
    (detail.loadError === 'Transaction not found.' ||
      detail.loadError === 'Missing transaction.');

  useEffect(() => {
    if (!missingTransaction) return;
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/(tabs)' as Href);
    }
  }, [missingTransaction, router]);

  useLayoutEffect(() => {
    if (!enterReady) return;
    const showActions =
      !detail.loading &&
      !detail.loadError &&
      detail.transaction != null &&
      !detail.touchesArchivedAccount;

    navigation.setOptions({
      // Compact label — full "Transaction (ID: …)" truncates with copy+edit icons.
      title: detail.transaction?.displayId
        ? `ID: ${detail.transaction.displayId}`
        : 'Transaction',
      headerRight: showActions
        ? () => (
            <View style={stackHeaderActionsStyle.row}>
              <HeaderIconButton
                icon="copy-outline"
                accessibilityLabel="Copy transaction"
                onPress={handleCopy}
              />
              <HeaderIconButton
                icon="create-outline"
                accessibilityLabel="Edit transaction"
                onPress={handleEdit}
              />
            </View>
          )
        : undefined,
    });
  }, [
    navigation,
    detail.transaction?.displayId,
    detail.loading,
    detail.loadError,
    detail.transaction,
    detail.touchesArchivedAccount,
    handleCopy,
    handleEdit,
    enterReady,
  ]);

  if (!enterReady) {
    return <SheetEnterShell />;
  }

  if (detail.loading || missingTransaction) {
    return (
      <Screen contentStyle={styles.screenFlush}>
        <View style={styles.center}>
          <LoadingSpinner />
        </View>
      </Screen>
    );
  }

  if (detail.loadError || !detail.transaction) {
    return (
      <Screen contentStyle={styles.screenFlush}>
        <View style={styles.center}>
          <Text style={styles.error}>{detail.loadError ?? 'Not found.'}</Text>
        </View>
      </Screen>
    );
  }

  const txn = detail.transaction;

  return (
    <Screen edges={['left', 'right', 'bottom']} contentStyle={styles.screenFlush}>
      <TransactionDetailView
        transaction={txn}
        viewOnlyHint={
          detail.touchesArchivedAccount
            ? ARCHIVED_ACCOUNT_VIEW_ONLY_HINT
            : undefined
        }
        linkedChildren={detail.linkedChildren}
        linkedOriginal={detail.linkedOriginal}
        accountName={detail.accountName}
        accountIcon={detail.accountIcon}
        accountType={detail.accountType}
        transferToName={detail.transferToName}
        transferToIcon={detail.transferToIcon}
        transferToType={detail.transferToType}
        categoryName={detail.categoryName}
        categoryIcon={detail.categoryIcon}
        categoryIsInvestment={detail.categoryIsInvestment}
        subcategoryName={detail.subcategoryName}
        subcategoryIcon={detail.subcategoryIcon}
        paymentModeName={detail.paymentModeName}
        paymentModeIcon={detail.paymentModeIcon}
        payeeName={detail.payeeName}
        payeeIcon={detail.payeeIcon}
        tagNames={detail.tagNames}
        currencySymbol={detail.currencySymbol}
        dateDisplayFormat={detail.dateDisplayFormat}
        timeDisplayFormat={detail.timeDisplayFormat}
        amountDisplayFormat={detail.amountDisplayFormat}
        balanceAfterMinor={detail.balanceAfterMinor}
        transferToBalanceAfterMinor={detail.transferToBalanceAfterMinor}
        attachmentUserId={detail.transaction.userId}
        onReconciledChange={
          detail.touchesArchivedAccount ? undefined : handleReconciledChange
        }
      />
      {noticeDialog}
    </Screen>
  );
}
