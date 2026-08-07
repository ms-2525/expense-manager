import {
  useLocalSearchParams,
  useNavigation,
  useRouter,
} from 'expo-router';
import { useLayoutEffect, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';

import {
  detachSmsFromTransaction,
  fingerprintForSmsTransaction,
} from '@/application/sms';
import { recordSmsAutofillFromSave } from '@/features/smsAutofill';
import {
  commitAttachmentDraft,
  deleteTransaction,
  discardAttachmentDraftTemps,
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
          setInitialAttachmentDraft(draftItemsFromStored(rows));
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
      // features/smsAutofill — re-learn labels when SMS is still attached (corrections).
      if (txn?.status === 'sms' && attachedSmsBody) {
        try {
          await recordSmsAutofillFromSave(
            db,
            userId,
            attachedSmsBody,
            {
              categoryId: input.categoryId ?? null,
              subcategoryId: input.subcategoryId ?? null,
              payeeId: input.payeeId ?? null,
            },
            { transactionId: id },
          );
        } catch {
          // Non-fatal: edit already saved.
        }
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

  if (loading || initialAttachmentDraft == null) {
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
