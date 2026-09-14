import {
  useLocalSearchParams,
  useNavigation,
  useRouter,
} from 'expo-router';
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { View } from 'react-native';

import { asTransactionCopySeed } from '@/domain/transactions';
import {
  buildSmsAddHandoff,
  saveSmsTransaction,
} from '@/application/sms';
import type { SmsCandidate } from '@/domain/sms';
import {
  useSmsMappingSeed,
  useSmsMappingTransactionSeed,
} from '@/features/smsMappings/ui/useSmsMappingSeed';
import {
  acceptRecurringCandidate,
  commitAttachmentDraft,
  createTransaction,
  discardAttachmentDraftTemps,
  getAttachmentMutatePlanTier,
  getRecurringTemplate,
  isFreemiumLimitError,
  listCatchUpCandidates,
  openAppDatabase,
  type CatchUpCandidate,
  type Transaction,
  type TransactionInput,
} from '@/storage/local';
import { useDataMode } from '@/storage/mode/DataModeContext';
import type { AttachmentDraftItem } from '@/domain/attachments';
import { EmptyState } from '@/ui/components/EmptyState';
import { LoadErrorState } from '@/ui/components/LoadErrorState';
import { Screen } from '@/ui/components/Screen';
import { TransactionForm } from '@/ui/components/TransactionForm';
import { resolveGuidedEntryMode } from '@/ui/components/transactionGuidedEntry';
import { LoadingSpinner } from '@/ui/components/LoadingSpinner';
import {
  titleWithTxnId,
  useTransactionFormMasters,
} from '@/ui/hooks/useTransactionFormMasters';
import { hrefAfterNewTransactionSave } from '@/ui/navigation/afterNewTransactionSave';
import { SheetEnterShell } from '@/ui/navigation/SheetEnterShell';
import { useEnterTransitionReady } from '@/ui/navigation/useEnterTransitionReady';
import { useSms } from '@/ui/sms/SmsProvider';
import { resolveSmsAddPaint } from '@/ui/sms/smsAddPaint';
import {
  holdSmsInboxAddNavigate,
  releaseSmsInboxAddNavigate,
} from '@/ui/sms/smsInboxAddNavigate';
import { formatAttachedSmsBody } from '@/ui/sms/formatSmsDisplay';
import { transactionScreenStyles as styles } from '@/ui/screens/transactionScreenStyles';
import { colors } from '@/ui/theme/tokens';

/** Prefill seed for catch-up Edit (not a real DB row until Save). */
function candidateToSeed(c: CatchUpCandidate): Transaction {
  const now = new Date().toISOString();
  return {
    id: `catch-up:${c.key}`,
    userId: '',
    displayId: '',
    transactionDate: c.scheduledDate,
    transactionTime: c.transactionTime ?? null,
    sortKey: 0,
    type: c.type,
    incomeAmountMinor: c.incomeAmountMinor,
    expenseAmountMinor: c.expenseAmountMinor,
    transferAmountMinor: c.transferAmountMinor,
    outflowAccountId: c.outflowAccountId,
    inflowAccountId: c.inflowAccountId,
    categoryId: c.categoryId,
    subcategoryId: c.subcategoryId,
    paymentModeId: c.paymentModeId,
    payeeId: c.payeeId,
    remarks: c.remarks,
    cashbackPercentBp: c.cashbackPercentBp,
    // Display placeholder only — storage stamps the live card value on create.
    rewardPointValuePaise: 100,
    linkedTransactionId: null,
    isReconciled: false,
    status: 'recurring',
    smsBody: null,
    recurringTemplateId: c.templateId,
    createdAt: now,
    updatedAt: now,
    tagIds: [...c.tagIds],
  };
}

function smsCandidateToHandoff(
  fingerprint: string,
  candidate: SmsCandidate,
  inboxAccountId: string | undefined,
  transferMode: boolean,
): { transaction: Transaction } {
  const { transactionSeed } = buildSmsAddHandoff({
    candidate,
    inboxAccountId,
    transferMode,
  });
  const now = new Date().toISOString();
  return {
    transaction: {
      id: `sms:${fingerprint}`,
      userId: '',
      displayId: '',
      sortKey: 0,
      type: transactionSeed.type,
      transactionDate: transactionSeed.transactionDate,
      transactionTime: transactionSeed.transactionTime,
      incomeAmountMinor: transactionSeed.incomeAmountMinor,
      expenseAmountMinor: transactionSeed.expenseAmountMinor,
      transferAmountMinor: transactionSeed.transferAmountMinor,
      outflowAccountId: transactionSeed.outflowAccountId,
      inflowAccountId: transactionSeed.inflowAccountId,
      categoryId: null,
      subcategoryId: null,
      paymentModeId: null,
      payeeId: null,
      remarks: null,
      cashbackPercentBp: null,
      // Display placeholder only — storage stamps the live card value on create.
      rewardPointValuePaise: 100,
      linkedTransactionId: null,
      isReconciled: false,
      status: transactionSeed.status,
      smsBody: transactionSeed.smsBody,
      recurringTemplateId: null,
      createdAt: now,
      updatedAt: now,
      tagIds: [],
    },
  };
}

export default function NewTransactionScreen() {
  const router = useRouter();
  const navigation = useNavigation();
  const enterReady = useEnterTransitionReady();
  const {
    accountId,
    linkedTo,
    copyFrom,
    recurringCatchUp,
    recurringTemplateId,
    recurringDate,
    smsFingerprint: smsFingerprintParam,
    smsTransfer,
  } = useLocalSearchParams<{
    accountId?: string;
    linkedTo?: string;
    /** Source transaction id — open New prefilled (not saved until user saves). */
    copyFrom?: string;
    /** Catch-up Edit: candidate key templateId::date */
    recurringCatchUp?: string;
    recurringTemplateId?: string;
    recurringDate?: string;
    smsFingerprint?: string | string[];
    smsTransfer?: string;
  }>();
  const smsFingerprint = Array.isArray(smsFingerprintParam)
    ? smsFingerprintParam[0]
    : smsFingerprintParam;
  const { userId } = useDataMode();
  const {
    getCandidate,
    markCandidateAdded,
    candidates,
    inboxReady,
    syncing,
    refreshCatchUp,
  } = useSms();
  const pinnedSmsCandidateRef = useRef<SmsCandidate | null>(null);
  const requestedSmsInboxRefreshRef = useRef(false);

  const isCatchUpEdit = Boolean(
    recurringCatchUp && recurringTemplateId && recurringDate,
  );
  const isSmsAdd = Boolean(smsFingerprint) && !isCatchUpEdit;
  useEffect(() => {
    if (!isSmsAdd) return;
    holdSmsInboxAddNavigate();
    return () => {
      releaseSmsInboxAddNavigate();
    };
  }, [isSmsAdd]);
  // Copy and refund-link are separate entry paths; copy wins if both appear.
  const isCopy = Boolean(copyFrom) && !isCatchUpEdit && !isSmsAdd;
  const smsCandidate = useMemo(() => {
    if (!isSmsAdd || !smsFingerprint) return undefined;
    const live = getCandidate(smsFingerprint);
    if (live) pinnedSmsCandidateRef.current = live;
    return pinnedSmsCandidateRef.current ?? undefined;
  }, [isSmsAdd, smsFingerprint, getCandidate, candidates]);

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
    nextDisplayId,
    transaction: copySource,
    linkedOriginal,
    loading,
    loadError,
    reload,
  } = useTransactionFormMasters({
    previewNextDisplayId: true,
    transactionId: isCopy ? copyFrom : undefined,
    linkedToId: isCopy || isCatchUpEdit ? undefined : linkedTo,
    // Keep JS free during sheet enter — SQLite starts after enter settles.
    enabled: enterReady,
  });

  const [catchUpCandidate, setCatchUpCandidate] =
    useState<CatchUpCandidate | null>(null);
  const [catchUpLoading, setCatchUpLoading] = useState(isCatchUpEdit);

  useEffect(() => {
    if (!isCatchUpEdit || !userId || !enterReady) return;
    let cancelled = false;
    (async () => {
      try {
        const db = await openAppDatabase();
        const template = await getRecurringTemplate(
          db,
          userId,
          recurringTemplateId!,
        );
        if (!template || cancelled) {
          if (!cancelled) setCatchUpCandidate(null);
          return;
        }
        const candidate: CatchUpCandidate = {
          key: recurringCatchUp!,
          templateId: template.id,
          templateName: template.name,
          scheduledDate: recurringDate!,
          type: template.type,
          incomeAmountMinor: template.incomeAmountMinor,
          expenseAmountMinor: template.expenseAmountMinor,
          transferAmountMinor: template.transferAmountMinor,
          outflowAccountId: template.outflowAccountId,
          inflowAccountId: template.inflowAccountId,
          categoryId: template.categoryId,
          subcategoryId: template.subcategoryId,
          paymentModeId: template.paymentModeId,
          payeeId: template.payeeId,
          remarks: template.remarks,
          cashbackPercentBp: template.cashbackPercentBp,
          pattern: template.pattern,
          transactionTime: template.transactionTime,
          tagIds: template.tagIds,
        };
        if (!cancelled) setCatchUpCandidate(candidate);
      } catch {
        if (!cancelled) setCatchUpCandidate(null);
      } finally {
        if (!cancelled) setCatchUpLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [
    isCatchUpEdit,
    userId,
    enterReady,
    recurringCatchUp,
    recurringTemplateId,
    recurringDate,
  ]);

  const copySeed = useMemo(
    () => (isCopy && copySource ? asTransactionCopySeed(copySource) : null),
    [isCopy, copySource],
  );

  const catchUpSeed = useMemo(
    () => (catchUpCandidate ? candidateToSeed(catchUpCandidate) : null),
    [catchUpCandidate],
  );

  const smsHandoff = useMemo(() => {
    if (!isSmsAdd || !smsCandidate || !smsFingerprint) return null;
    return smsCandidateToHandoff(
      smsFingerprint,
      smsCandidate,
      accountId,
      smsTransfer === '1',
    );
  }, [isSmsAdd, smsCandidate, smsFingerprint, accountId, smsTransfer]);

  const smsPaint = resolveSmsAddPaint({
    isSmsAdd,
    hasCandidate: Boolean(smsCandidate),
    inboxReady,
    inboxRefreshing: syncing,
  });

  useEffect(() => {
    if (!isSmsAdd || smsCandidate || !inboxReady || syncing) return;
    if (requestedSmsInboxRefreshRef.current) return;
    requestedSmsInboxRefreshRef.current = true;
    void refreshCatchUp();
  }, [isSmsAdd, smsCandidate, inboxReady, syncing, refreshCatchUp]);

  // features/smsMappings — live mappings seed category / sub / payee.
  // Transfers skip mapping fill; amount / date / account stay on SMS parse.
  const { fill: smsMappingFill, ready: smsMappingReady } = useSmsMappingSeed({
    enabled: isSmsAdd,
    userId,
    smsBody: smsCandidate?.body,
    isTransfer: smsTransfer === '1',
  });
  const smsSeed = useSmsMappingTransactionSeed(
    smsHandoff?.transaction ?? null,
    smsMappingFill,
  );

  const [attachedSmsBody, setAttachedSmsBody] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isSmsAdd || !smsCandidate) return;
    setAttachedSmsBody(
      formatAttachedSmsBody(
        smsCandidate.body,
        smsCandidate.receivedAt,
        dateDisplayFormat,
        timeDisplayFormat,
      ),
    );
  }, [
    isSmsAdd,
    smsCandidate,
    dateDisplayFormat,
    timeDisplayFormat,
  ]);

  // Title (incl. T-id) only after enter settles — avoids header relayout mid-sheet.
  useLayoutEffect(() => {
    if (!enterReady) return;
    navigation.setOptions({
      title: titleWithTxnId(
        isCatchUpEdit ? 'Edit recurring' : 'New transaction',
        nextDisplayId,
      ),
    });
  }, [navigation, nextDisplayId, enterReady, isCatchUpEdit]);

  async function handleSubmit(
    input: TransactionInput,
    attachmentDraft: AttachmentDraftItem[],
  ): Promise<void | { warning?: string; replaceHref?: string }> {
    if (!userId) {
      throw new Error('Profile not ready. Restart the app and try again.');
    }
    setSaving(true);
    setError(null);
    try {
      const db = await openAppDatabase();
      let transactionId: string;
      if (isCatchUpEdit && catchUpCandidate) {
        const all = await listCatchUpCandidates(db, userId);
        const remaining = all
          .filter(
            (c) =>
              c.templateId === catchUpCandidate.templateId &&
              c.key !== catchUpCandidate.key,
          )
          .map((c) => c.scheduledDate);
        const accepted = await acceptRecurringCandidate(
          db,
          userId,
          catchUpCandidate,
          remaining,
          input,
        );
        transactionId = accepted.transaction.id;
      } else if (isSmsAdd && smsCandidate && attachedSmsBody) {
        const created = await saveSmsTransaction(
          db,
          userId,
          input,
          smsCandidate.fingerprint,
          attachedSmsBody,
        );
        markCandidateAdded(smsCandidate.fingerprint);
        transactionId = created.id;
      } else {
        const created = await createTransaction(db, userId, input);
        transactionId = created.id;
      }

      const replaceHref =
        hrefAfterNewTransactionSave({
          isCopy,
          createdTransactionId: transactionId,
        }) ?? undefined;

      const hasNewAttachments = attachmentDraft.some(
        (a) => a.origin === 'new' && !a.pendingRemove,
      );
      if (hasNewAttachments) {
        try {
          const planTier = await getAttachmentMutatePlanTier(db, userId);
          await commitAttachmentDraft(
            db,
            userId,
            transactionId,
            attachmentDraft,
            planTier,
          );
        } catch {
          // Keep the transaction. Only drop failed attachment temps.
          try {
            await discardAttachmentDraftTemps(attachmentDraft);
          } catch {
            // Best-effort temp cleanup.
          }
          setSaving(false);
          return {
            warning:
              'The transaction was saved, but attachments could not be added. Open it again to attach files.',
            replaceHref,
          };
        }
      }

      if (replaceHref) {
        return { replaceHref };
      }
    } catch (e) {
      const msg = isFreemiumLimitError(e)
        ? e.message
        : e instanceof Error
          ? e.message
          : 'Could not save transaction.';
      setError(msg);
      setSaving(false);
      throw e;
    }
  }

  // During the sheet slide: solid fill only (no gradient, spinner, or form).
  if (!enterReady) {
    return <SheetEnterShell />;
  }

  if (smsPaint === 'waiting-inbox') {
    return (
      <Screen contentStyle={styles.screenFlush}>
        <View style={styles.center}>
          <LoadingSpinner />
        </View>
      </Screen>
    );
  }

  if (
    loading ||
    catchUpLoading ||
    (smsPaint === 'ready' && !smsMappingReady)
  ) {
    return (
      <Screen contentStyle={styles.screenFlush}>
        <View style={styles.center}>
          <LoadingSpinner />
        </View>
      </Screen>
    );
  }

  if (loadError && (accounts.length === 0 || isCopy)) {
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

  if (isCopy && !copySeed) {
    return (
      <Screen contentStyle={styles.screenFlush}>
        <View style={styles.center}>
          <EmptyState
            icon="document-text-outline"
            title="Transaction not found"
            body="This copy source is not on this phone."
            actionLabel="Go back"
            onAction={() => router.back()}
          />
        </View>
      </Screen>
    );
  }

  if (isCatchUpEdit && !catchUpSeed) {
    return (
      <Screen contentStyle={styles.screenFlush}>
        <View style={styles.center}>
          <EmptyState
            icon="repeat-outline"
            title="Recurring item not found"
            body="This catch-up row is no longer pending."
            actionLabel="Go back"
            onAction={() => router.back()}
          />
        </View>
      </Screen>
    );
  }

  if (smsPaint === 'missing' || (isSmsAdd && !smsSeed)) {
    return (
      <Screen contentStyle={styles.screenFlush}>
        <View style={styles.center}>
          <EmptyState
            icon="chatbubble-ellipses-outline"
            title="SMS candidate not found"
            body="This bank text is no longer in the inbox."
            actionLabel="Go back"
            onAction={() => router.back()}
          />
        </View>
      </Screen>
    );
  }

  return (
    <Screen edges={['left', 'right']} contentStyle={styles.screenFlush}>
      <TransactionForm
        initial={isCatchUpEdit ? catchUpSeed : isSmsAdd ? smsSeed : copySeed}
        defaultAccountId={
          isCopy || isCatchUpEdit || isSmsAdd ? null : (accountId ?? null)
        }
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
        // Copy / catch-up are independent — never carry refund link into the draft.
        linkedOriginal={isCopy || isCatchUpEdit || isSmsAdd ? null : linkedOriginal}
        attachedSmsBody={attachedSmsBody}
        onRemoveSms={() => setAttachedSmsBody(null)}
        initialAmountBlank={isSmsAdd && smsCandidate?.amountMinor == null}
        smsPayeeMatchEnabled={isSmsAdd}
        guidedEntry={resolveGuidedEntryMode({
          isSmsAdd,
          isCopy,
          isCatchUpEdit,
          hasLinkedTo: Boolean(linkedTo),
        })}
        onSubmit={handleSubmit}
        onCancel={() => router.back()}
      />
    </Screen>
  );
}
