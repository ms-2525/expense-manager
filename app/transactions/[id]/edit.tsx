import {
  useLocalSearchParams,
  useNavigation,
  useRouter,
  type Href,
} from 'expo-router';
import { useLayoutEffect, useEffect, useRef, useState } from 'react';
import { View } from 'react-native';

import {
  detachSmsFromTransaction,
  fingerprintForSmsTransaction,
} from '@/application/sms';
import { tryRecordSmsAutofillFromSave } from '@/features/smsAutofill';
import {
  commitAttachmentDraft,
  deleteTransaction,
  discardAttachmentDraftTemps,
  getAccount,
  getAttachmentMutatePlanTier,
  listAttachmentsForTransaction,
  openAppDatabase,
  updateTransaction,
  type TransactionInput,
} from '@/storage/local';
import { useDataMode } from '@/storage/mode/DataModeContext';
import {
  draftItemsFromStored,
} from '@/ui/attachments/AttachmentFormSection';
import type { AttachmentDraftItem } from '@/domain/attachments';
import { EmptyState } from '@/ui/components/EmptyState';
import { LoadErrorState } from '@/ui/components/LoadErrorState';
import { Screen } from '@/ui/components/Screen';
import { TransactionForm } from '@/ui/components/TransactionForm';
import { WarningDialog } from '@/ui/components/WarningDialog';
import { LoadingSpinner } from '@/ui/components/LoadingSpinner';
import {
  titleWithTxnId,
  useTransactionFormMasters,
} from '@/ui/hooks/useTransactionFormMasters';
import { leaveAfterMutation } from '@/ui/navigation/leaveAfterMutation';
import { SheetEnterShell } from '@/ui/navigation/SheetEnterShell';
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
    transaction: txn,
    linkedOriginal,
    loading,
    loadError,
    reload,
  } = useTransactionFormMasters({
    transactionId: id,
    // Keep JS free during sheet enter — SQLite starts after enter settles.
    enabled: enterReady,
  });

  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [attachedSmsBody, setAttachedSmsBody] = useState<string | null>(null);
  const [initialAttachmentDraft, setInitialAttachmentDraft] = useState<
    AttachmentDraftItem[] | null
  >(null);
  const smsFingerprintRef = useRef<string | null>(null);
  const leaveGuardRef = useRef<UnsavedLeaveGuardApi | null>(null);

  useEffect(() => {
    setAttachedSmsBody(txn?.smsBody ?? null);
  }, [txn?.smsBody]);

  useEffect(() => {
    if (!userId || !id || !txn) return;
    let cancelled = false;
    void (async () => {
      try {
        const db = await openAppDatabase();
        const ids = [txn.outflowAccountId, txn.inflowAccountId].filter(
          (aid): aid is string => Boolean(aid),
        );
        for (const accountId of ids) {
          const account = await getAccount(db, userId, accountId);
          if (account?.isArchived) {
            if (!cancelled) {
              router.replace(`/transactions/${id}` as Href);
            }
            return;
          }
        }
      } catch {
        // Leave the form; Save still refuses archived accounts.
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [userId, id, txn, router]);

  useEffect(() => {
    if (!userId || !id || !txn) {
      setInitialAttachmentDraft(null);
      return;
    }
    let cancelled = false;
    void (async () => {
      try {
        const db = await openAppDatabase();
        const rows = await listAttachmentsForTransaction(db, userId, id);
        if (!cancelled) {
          setInitialAttachmentDraft(await draftItemsFromStored(rows));
        }
      } catch {
        if (!cancelled) {
          setInitialAttachmentDraft([]);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [userId, id, txn]);

  useEffect(() => {
    if (!userId || !id || !txn?.smsBody) {
      smsFingerprintRef.current = null;
      return;
    }
    let cancelled = false;
    void (async () => {
      const db = await openAppDatabase();
      const fp = await fingerprintForSmsTransaction(db, userId, id);
      if (!cancelled) smsFingerprintRef.current = fp;
    })();
    return () => {
      cancelled = true;
    };
  }, [userId, id, txn?.smsBody]);

  // Title (incl. T-id) only after enter settles — avoids header relayout mid-sheet.
  useLayoutEffect(() => {
    if (!enterReady) return;
    navigation.setOptions({
      title: titleWithTxnId('Edit transaction', txn?.displayId ?? null),
    });
  }, [navigation, txn?.displayId, enterReady]);

  async function handleSubmit(
    input: TransactionInput,
    attachmentDraft: AttachmentDraftItem[],
  ): Promise<void | { warning?: string }> {
    if (!userId || !id) {
      throw new Error('Profile not ready. Restart the app and try again.');
    }
    setSaving(true);
    setError(null);
    try {
      const db = await openAppDatabase();
      await updateTransaction(db, userId, id, input);
      if (
        smsFingerprintRef.current &&
        txn?.smsBody &&
        !attachedSmsBody
      ) {
        await detachSmsFromTransaction(
          db,
          userId,
          id,
          smsFingerprintRef.current,
        );
      }
      // features/smsAutofill — re-learn when SMS is still attached (corrections).
      if (txn?.status === 'sms' && attachedSmsBody) {
        await tryRecordSmsAutofillFromSave(
          db,
          userId,
          attachedSmsBody,
          input,
          { transactionId: id },
        );
      }
      try {
        const planTier = await getAttachmentMutatePlanTier(db, userId);
        await commitAttachmentDraft(
          db,
          userId,
          id,
          attachmentDraft,
          planTier,
        );
      } catch {
        try {
          await discardAttachmentDraftTemps(attachmentDraft);
        } catch {
          // Best-effort temp cleanup.
        }
        setSaving(false);
        return {
          warning:
            'Changes were saved, but attachments could not be updated. Try attaching again from this screen.',
        };
      }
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
      // Edit is only opened from detail — pop both so detail does not
      // re-focus and flash "Transaction not found."
      leaveAfterMutation(() => {
        if (router.canDismiss()) {
          router.dismiss(2);
        } else if (router.canGoBack()) {
          router.back();
        } else {
          router.replace('/(tabs)');
        }
      });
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
    return <SheetEnterShell />;
  }

  if (loading || initialAttachmentDraft == null) {
    return (
      <Screen contentStyle={styles.screenFlush}>
        <View style={styles.center}>
          <LoadingSpinner />
        </View>
      </Screen>
    );
  }

  if (loadError === 'Transaction not found.' || (!txn && !loadError)) {
    return (
      <Screen contentStyle={styles.screenFlush}>
        <View style={styles.center}>
          <EmptyState
            icon="document-text-outline"
            title="Transaction not found"
            body="This transaction is not on this phone."
            actionLabel="Go back"
            onAction={() => router.back()}
          />
        </View>
      </Screen>
    );
  }

  if (loadError || !txn) {
    return (
      <Screen contentStyle={styles.screenFlush}>
        <View style={styles.center}>
          <LoadErrorState
            title="Could not load transaction"
            body={loadError ?? 'Could not load transaction.'}
            onRetry={reload}
          />
        </View>
      </Screen>
    );
  }

  return (
    <Screen edges={['left', 'right']} contentStyle={styles.screenFlush}>
      <TransactionForm
        initial={txn}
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
        linkedOriginal={linkedOriginal}
        attachedSmsBody={attachedSmsBody}
        onRemoveSms={() => setAttachedSmsBody(null)}
        initialAttachmentDraft={initialAttachmentDraft}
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
