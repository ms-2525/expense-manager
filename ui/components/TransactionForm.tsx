/**
 * Add / Edit transaction form (PRD §10.4b / §28 · Option A hero layout).
 * Shell only — sections/hooks extracted (R4); conversion via buildTransactionInput;
 * storage via parent.
 */

import { useNavigation, useRouter, type Href } from 'expo-router';
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type MutableRefObject,
} from 'react';
import { Keyboard, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { OrderedAccountType } from '@/domain/accounts';
import {
  formatHmForDisplay,
  formatIsoForDisplay,
  type DateDisplayFormat,
  type TimeDisplayFormat,
  DEFAULT_DATE_DISPLAY_FORMAT,
  DEFAULT_TIME_DISPLAY_FORMAT,
} from '@/domain/dates';
import type { MasterScope } from '@/domain/masters';
import {
  DEFAULT_AMOUNT_DISPLAY_FORMAT,
  formatAmountFieldDisplay,
  parseAmountToMinor,
  type AmountDisplayFormat,
} from '@/domain/money';
import type {
  Account,
  CashbackRate,
  Category,
  Payee,
  PaymentMode,
  Subcategory,
  Tag,
  Transaction,
  TransactionInput,
  TransactionType,
} from '@/storage/local';
import {
  attachmentDraftFingerprint,
  nextVisibleAttachmentDraft,
  renameDraftAttachment,
  type AttachmentDraftItem,
} from '@/domain/attachments';
import { resolveAccountEmoji } from '@/ui/components/EmojiIcon';
import {
  FormFooter,
  formFooterScrollClearance,
} from '@/ui/components/formFooterStyles';
import { KeyboardAwareScroll } from '@/ui/components/KeyboardAwareScroll';
import {
  MANAGE_PATH,
  manageHref,
  manageSubcategoriesHref,
} from '@/ui/components/masterManagePaths';
import {
  buildTransactionInput,
  payeeLabelForType,
  type TransactionFormValues,
} from '@/ui/components/buildTransactionInput';
import { RelativeDayHint } from '@/ui/components/RelativeDayHint';
import { TransactionFormCategoryPair } from '@/ui/components/TransactionFormCategoryPair';
import { TransactionFormHeroSheets } from '@/ui/components/TransactionFormHeroSheets';
import { TransactionFormMetaSection } from '@/ui/components/TransactionFormMetaSection';
import { TransactionFormOverlays } from '@/ui/components/TransactionFormOverlays';
import { SMS_PAYEE_ALIASES_ENABLED } from '@/features/smsPayeeAliases/config';
import { usePayeeAliasIndex } from '@/features/smsPayeeAliases/ui/usePayeeAliasIndex';
import { useSmsPayeeMatch } from '@/features/smsPayeeAliases/ui/useSmsPayeeMatch';
import { useCashbackPercentSuggest } from '@/ui/hooks/useCashbackPercentSuggest';
import { useCashbackSuggestSpends } from '@/ui/hooks/useCashbackSuggestSpends';
import { TransactionFormSecondaryFields } from '@/ui/components/TransactionFormSecondaryFields';
import { TransactionFormTypeChips } from '@/ui/components/TransactionFormTypeChips';
import {
  TransactionFormHero,
  TransactionTypeHeaderWash,
} from '@/ui/components/transactionFormChrome';
import {
  categoryHasSubcategories,
  DEFAULT_MASTER_SCOPES,
  isTransactionFormDirty,
  linkExcludeTransactionId as resolveLinkExcludeId,
  nextValuesForDefaultAccountSeed,
  nextValuesForLinkedOriginal,
  shouldShowLinkCta,
} from '@/ui/components/transactionFormDerived';
import { transactionFormLayoutStyles as styles } from '@/ui/components/transactionFormLayoutStyles';
import {
  applyTransactionFormPatch,
  type MasterScopeMap,
} from '@/ui/components/transactionFormPatch';
import { seedFormValues } from '@/ui/components/transactionFormSeed';
import { useTransactionFormOptions } from '@/ui/components/useTransactionFormOptions';
import { afterOverlayExit } from '@/ui/motion';
import { formFooterCancelLeave } from '@/ui/navigation/formFooterCancelLeave';
import { leaveAfterMutation } from '@/ui/navigation/leaveAfterMutation';
import { setTransactionLinkPickListener } from '@/ui/navigation/transactionLinkPick';
import {
  buildTransactionSearchHref,
  collectDraftTransactionAccountIds,
} from '@/ui/navigation/transactionSearchRoute';
import {
  useUnsavedLeaveGuard,
  type UnsavedLeaveGuardApi,
} from '@/ui/navigation/useUnsavedLeaveGuard';
import { useGuidedTransactionEntry } from '@/ui/hooks/useGuidedTransactionEntry';
import { transactionPrimaryAmountColorRole } from '@/ui/presentation';
import type { GuidedEntryMode } from '@/ui/components/transactionGuidedEntry';
import { colors } from '@/ui/theme/tokens';

export type { TransactionFormValues } from '@/ui/components/buildTransactionInput';
export { buildTransactionInput } from '@/ui/components/buildTransactionInput';
export type { MasterScopeMap } from '@/ui/components/transactionFormPatch';

type TransactionFormProps = {
  initial?: Transaction | null;
  /** Preselect account when adding from ledger. */
  defaultAccountId?: string | null;
  accounts: Account[];
  /** Settings account-type order (grouped account pickers). */
  accountTypes?: readonly OrderedAccountType[];
  /** Profile “Group accounts by type” for account SelectField sheets. */
  groupAccountsByType?: boolean;
  categories: Category[];
  subcategories: Subcategory[];
  paymentModes: PaymentMode[];
  payees: Payee[];
  tags: Tag[];
  cashbackRates?: CashbackRate[];
  /** Global vs Account-wise per master type (ticket 06). Defaults all global. */
  masterScopes?: MasterScopeMap;
  submitLabel: string;
  saving: boolean;
  error: string | null;
  onClearError?: () => void;
  currencySymbol?: string;
  dateDisplayFormat?: DateDisplayFormat;
  timeDisplayFormat?: TimeDisplayFormat;
  amountDisplayFormat?: AmountDisplayFormat;
  /**
   * Persist only — do not navigate. Form leaves after resolve via
   * `replaceHref` (if returned) or onCancel/goBack.
   * Second arg is the attachment draft to commit after the transaction row exists.
   * Optional `warning`: row saved but something secondary failed (e.g. attachments);
   * form shows a notice then leaves on the same destination — caller must not
   * delete the saved row.
   */
  onSubmit: (
    input: TransactionInput,
    attachmentDraft: import('@/domain/attachments').AttachmentDraftItem[],
  ) => Promise<void | { warning?: string; replaceHref?: string }>;
  onCancel?: () => void;
  onDelete?: () => void;
  deleting?: boolean;
  /** Parent delete-success path: call allowLeaveOnce before router.back(). */
  leaveGuardRef?: MutableRefObject<UnsavedLeaveGuardApi | null>;
  /** Loaded original when editing a linked child or pre-filling Add refund. */
  linkedOriginal?: Transaction | null;
  /** Attached bank SMS body (SMS path). */
  attachedSmsBody?: string | null;
  onRemoveSms?: () => void;
  /** SMS add when amount was not parsed — keep amount field empty (not 0). */
  initialAmountBlank?: boolean;
  /**
   * Auto-open the next incomplete field
   * (type → account → amount → date → time → cat → sub → remarks).
   * `blank`: type first; date/time always open after amount (today/now seed is not a pick).
   * `sms`: skip type, date, time, and any field the SMS already filled.
   * Last step focuses Remarks and opens the keyboard. Cancel still stops the chain.
   * Omit / null for edit, copy, catch-up, refund-link.
   */
  guidedEntry?: GuidedEntryMode | null;
  /** Existing attachment draft when editing. */
  initialAttachmentDraft?: import('@/domain/attachments').AttachmentDraftItem[];
  /** SMS inbox / notification Add — fill Payee from name + aliases. */
  smsPayeeMatchEnabled?: boolean;
};

export function TransactionForm({
  initial,
  defaultAccountId = null,
  accounts,
  accountTypes = [],
  groupAccountsByType = false,
  categories,
  subcategories,
  paymentModes,
  payees,
  tags,
  cashbackRates = [],
  masterScopes = DEFAULT_MASTER_SCOPES,
  submitLabel,
  saving,
  error,
  onClearError,
  currencySymbol = '₹',
  dateDisplayFormat = DEFAULT_DATE_DISPLAY_FORMAT,
  timeDisplayFormat = DEFAULT_TIME_DISPLAY_FORMAT,
  amountDisplayFormat = DEFAULT_AMOUNT_DISPLAY_FORMAT,
  onSubmit,
  onCancel,
  onDelete,
  deleting = false,
  leaveGuardRef,
  linkedOriginal = null,
  attachedSmsBody = null,
  onRemoveSms,
  initialAmountBlank = false,
  guidedEntry = null,
  initialAttachmentDraft = [],
  smsPayeeMatchEnabled = false,
}: TransactionFormProps) {
  const router = useRouter();
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();
  const footerScrollClearance = formFooterScrollClearance(insets.bottom);
  const [values, setValues] = useState<TransactionFormValues>(() =>
    seedFormValues(
      initial,
      defaultAccountId,
      linkedOriginal,
      amountDisplayFormat,
      dateDisplayFormat,
      currencySymbol,
      initialAmountBlank,
    ),
  );
  const baselineRef = useRef(values);
  const valuesRef = useRef(values);
  valuesRef.current = values;
  const [localError, setLocalError] = useState<string | null>(null);
  const [postSaveWarning, setPostSaveWarning] = useState<string | null>(null);
  /** Copy-save (and similar) may replace this sheet instead of goBack. */
  const afterSaveReplaceHrefRef = useRef<string | null>(null);
  /** Cancel pending category → subcategory sheet open on unmount / re-pick. */
  const cancelSubOpenRef = useRef<(() => void) | null>(null);
  useEffect(
    () => () => {
      cancelSubOpenRef.current?.();
      cancelSubOpenRef.current = null;
    },
    [],
  );
  const [attachmentDraft, setAttachmentDraft] = useState<AttachmentDraftItem[]>(
    initialAttachmentDraft,
  );
  const attachmentDraftRef = useRef(attachmentDraft);
  attachmentDraftRef.current = attachmentDraft;
  const attachmentBaselineRef = useRef(
    attachmentDraftFingerprint(initialAttachmentDraft),
  );
  const attachmentsCommittedRef = useRef(false);
  const [viewerItem, setViewerItem] = useState<AttachmentDraftItem | null>(
    null,
  );
  const [cashbackRatesOpen, setCashbackRatesOpen] = useState(false);

  const handleAttachmentDraftChange = useCallback(
    (draft: AttachmentDraftItem[]) => {
      attachmentDraftRef.current = draft;
      setAttachmentDraft(draft);
      setViewerItem((prev) =>
        nextVisibleAttachmentDraft(draft, prev?.id),
      );
    },
    [],
  );

  function handleRenameAttachment(id: string, filename: string) {
    handleAttachmentDraftChange(
      renameDraftAttachment(attachmentDraftRef.current, id, filename),
    );
  }

  const isDirty = isTransactionFormDirty(
    values,
    baselineRef.current,
    attachmentDraft,
    attachmentBaselineRef.current,
  );
  const leave = useUnsavedLeaveGuard({
    isDirty,
    enabled: true,
    leaveGuardRef,
  });
  useEffect(() => {
    if (!linkedOriginal) return;
    setValues((prev) => {
      const next = nextValuesForLinkedOriginal(
        prev,
        linkedOriginal,
        initial,
        currencySymbol,
        amountDisplayFormat,
        dateDisplayFormat,
      );
      return next ?? prev;
    });
  }, [
    linkedOriginal,
    initial,
    currencySymbol,
    amountDisplayFormat,
    dateDisplayFormat,
  ]);

  // Seed account once when masters load for new form.
  useEffect(() => {
    if (initial) return;
    if (values.accountId != null || !defaultAccountId) return;
    setValues((prev) => {
      const next = nextValuesForDefaultAccountSeed(
        prev,
        initial,
        defaultAccountId,
      );
      if (!next) return prev;
      baselineRef.current = next;
      return next;
    });
  }, [defaultAccountId, initial, values.accountId]);

  const {
    masterOwnerAccountId,
    scopedSubs,
    categoryOptions,
    subOptions,
    accountOptions,
    transferToOptions,
    modeOptions,
    payeeOptions,
    scopedPayees,
    tagOptions,
    cashbackSelectOptions,
    cashbackClosedValueLabel,
    cashbackAccent,
    flow,
    tint,
  } = useTransactionFormOptions({
    values,
    initial,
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
    amountDisplayFormat,
    currencySymbol,
  });

  const guided = useGuidedTransactionEntry({
    mode: guidedEntry,
    getFields: () => {
      const v = valuesRef.current;
      return {
        type: v.type,
        accountId: v.accountId,
        transferToAccountId: v.transferToAccountId,
        amount: v.amount,
        categoryId: v.categoryId,
        subcategoryId: v.subcategoryId,
      };
    },
    categoryHasSubs: (categoryId) =>
      categoryHasSubcategories(scopedSubs, categoryId),
  });

  useLayoutEffect(() => {
    navigation.setOptions({
      headerStyle: { backgroundColor: 'transparent' },
      headerShadowVisible: false,
      headerBackground: () => <TransactionTypeHeaderWash tint={tint} />,
    });
  }, [navigation, tint]);

  function openManage(
    path: (typeof MANAGE_PATH)[keyof typeof MANAGE_PATH],
    scope: MasterScope = 'global',
  ) {
    router.push(manageHref(path, scope, masterOwnerAccountId));
  }

  function openManageSubcategories() {
    router.push(
      manageSubcategoriesHref({
        scope: masterScopes.category,
        accountId: masterOwnerAccountId,
        categoryId: values.categoryId,
      }),
    );
  }

  /** After category pick: open subcategory sheet when that parent has children. */
  function onCategoryChange(categoryId: string | null) {
    patch({ categoryId });
    cancelSubOpenRef.current?.();
    cancelSubOpenRef.current = null;
    const hasSubs = categoryHasSubcategories(scopedSubs, categoryId);
    const { openSubcategory } = guided.afterCategoryPicked(hasSubs, {
      categoryId,
    });
    if (!openSubcategory) return;
    // Wait for category sheet exit so two overlay Modals do not animate at once.
    cancelSubOpenRef.current = afterOverlayExit(() => {
      cancelSubOpenRef.current = null;
      guided.markAwaitingSubcategory();
      guided.requestSubOpen();
    });
  }

  function patch(partial: Partial<TransactionFormValues>) {
    setValues((prev) =>
      applyTransactionFormPatch(prev, partial, {
        subcategories,
        masterScopes,
      }),
    );
    setLocalError(null);
  }

  const { aliasesByPayee: aliasIndex, ready: aliasIndexReady } =
    usePayeeAliasIndex(SMS_PAYEE_ALIASES_ENABLED);
  const payeeOptionsWithSearch = useMemo(
    () =>
      payeeOptions.map((option) => ({
        ...option,
        searchText: aliasIndex.get(option.value)?.join(' ') ?? '',
      })),
    [payeeOptions, aliasIndex],
  );
  const smsPayeeMatch = useSmsPayeeMatch({
    enabled: smsPayeeMatchEnabled,
    smsBody: attachedSmsBody,
    scopedPayees,
    aliasesByPayee: aliasIndex,
    payeeId: values.payeeId,
    onPayeeChange: (payeeId) => patch({ payeeId }),
    dataReady: aliasIndexReady,
  });
  const isTransfer = values.type === 'transfer';
  const cashbackSuggestSpends = useCashbackSuggestSpends(
    isTransfer ? null : values.accountId,
  );
  const cashbackSuggest = useCashbackPercentSuggest({
    spends: cashbackSuggestSpends,
    accountId: values.accountId,
    categoryId: values.categoryId,
    subcategoryId: values.subcategoryId,
    payeeId: values.payeeId,
    cashbackPercent: values.cashbackPercent,
    onCashbackChange: (cashbackPercent) => patch({ cashbackPercent }),
    isTransfer,
  });

  // Add-mode Link CTA (when unlinked) — TransactionLinkField registers when shown.
  const showLinkCta = shouldShowLinkCta(initial, values.linkedTransactionId);
  useEffect(() => {
    if (!showLinkCta) return;
    setTransactionLinkPickListener((pick) => {
      setValues((prev) => ({
        ...prev,
        linkedTransactionId: pick.id,
        linkedTransactionLabel: pick.label,
      }));
      setLocalError(null);
    });
    return () => setTransactionLinkPickListener(null);
  }, [showLinkCta]);

  async function handleSubmit() {
    // Dismiss before write/navigation so KASV is not mid-layout when the
    // screen unmounts (Fabric Android reparent crash).
    Keyboard.dismiss();
    setLocalError(null);
    try {
      const input = buildTransactionInput(
        values,
        subcategories.map((s) => ({ id: s.id, categoryId: s.categoryId })),
        dateDisplayFormat,
        amountDisplayFormat,
      );
      const result = await onSubmit(input, attachmentDraftRef.current);
      attachmentsCommittedRef.current = true;
      leave.allowLeaveOnce();
      afterSaveReplaceHrefRef.current =
        result?.replaceHref?.trim() || null;
      if (result?.warning) {
        setPostSaveWarning(result.warning);
        return;
      }
      leaveAfterSuccessfulSave();
    } catch (e) {
      const message =
        e instanceof Error ? e.message : 'Could not save. Please try again.';
      setLocalError(message);
    }
  }

  function leaveAfterSuccessfulSave() {
    const replaceHref = afterSaveReplaceHrefRef.current;
    leaveAfterMutation(() => {
      if (replaceHref) {
        router.replace(replaceHref as Href);
        return;
      }
      if (onCancel) onCancel();
      else navigation.goBack();
    });
  }

  function finishAfterPostSaveWarning() {
    setPostSaveWarning(null);
    leaveAfterSuccessfulSave();
  }

  function handleCancel() {
    formFooterCancelLeave({
      requestLeave: leave.requestLeave,
      onCancel,
      goBack: () => navigation.goBack(),
    });
  }

  const displayError = localError ?? error;

  function dismissError() {
    setLocalError(null);
    onClearError?.();
  }

  const subDisabled =
    saving || !values.categoryId || subOptions.length === 0;
  const payeeFieldLabel = payeeLabelForType(values.type);

  const amountFmt = formatAmountFieldDisplay(
    values.amount,
    amountDisplayFormat,
  );
  /** Live amount colour: expense refund green; negative income red. */
  let amountFigureColor = flow.solid;
  try {
    const liveMinor = values.amount.trim()
      ? parseAmountToMinor(values.amount, amountDisplayFormat)
      : 0;
    const role = transactionPrimaryAmountColorRole(values.type, liveMinor);
    if (role === 'positive') amountFigureColor = colors.moneyPositive;
    else if (role === 'negative') amountFigureColor = colors.moneyNegative;
  } catch {
    // Incomplete typing — keep type accent.
  }
  const selectedAccount = values.accountId
    ? accounts.find((a) => a.id === values.accountId)
    : null;
  const accountLabel = selectedAccount ? selectedAccount.name : '';
  const accountEmoji = selectedAccount
    ? resolveAccountEmoji(selectedAccount.icon, selectedAccount.type)
    : null;
  const selectedTransferTo = values.transferToAccountId
    ? accounts.find((a) => a.id === values.transferToAccountId)
    : null;
  const transferToLabel = selectedTransferTo ? selectedTransferTo.name : '';
  const transferToEmoji = selectedTransferTo
    ? resolveAccountEmoji(selectedTransferTo.icon, selectedTransferTo.type)
    : null;

  // Profile date format + weekday (same SSOT as DateField closed display).
  const dateLabel = values.transactionDate
    ? formatIsoForDisplay(values.transactionDate, dateDisplayFormat)
    : '';
  const timeLabel = formatHmForDisplay(
    values.transactionTime,
    timeDisplayFormat,
  );

  /**
   * Link search must not hide the copy *source*. Only a real saved row being
   * edited is excluded (cannot link a transaction to itself). Copy seeds clear
   * id; empty / synthetic draft ids must not exclude anything real.
   */
  const linkExcludeTransactionId = resolveLinkExcludeId(initial);
  const linkSearchAccountIds = useMemo(
    () =>
      collectDraftTransactionAccountIds(
        values.accountId,
        values.transferToAccountId,
      ),
    [values.accountId, values.transferToAccountId],
  );

  function openLinkSearch() {
    if (saving) return;
    // Same as TransactionLinkField — dismiss before push so form KASV
    // does not measure the search TextInput under the stack.
    Keyboard.dismiss();
    router.push(
      buildTransactionSearchHref({
        mode: 'link',
        excludeTransactionId: linkExcludeTransactionId,
        accountIds: linkSearchAccountIds,
      }),
    );
  }

  function handleDeleteAttachment(id: string) {
    const current = attachmentDraftRef.current;
    const item = current.find((d) => d.id === id);
    if (!item) return;
    if (item.origin === 'new') {
      void import('@/storage/local/commitAttachmentDraft').then(
        ({ discardAttachmentDraftTemps }) =>
          discardAttachmentDraftTemps([item]),
      );
      handleAttachmentDraftChange(current.filter((d) => d.id !== id));
      return;
    }
    handleAttachmentDraftChange(
      current.map((d) =>
        d.id === id ? { ...d, pendingRemove: true } : d,
      ),
    );
  }

  return (
    <View style={styles.root}>
      {/* Type wash on body; footer stays solid navy. Header wash via stack options. */}
      <View style={styles.scrollHost} collapsable={false}>
        <KeyboardAwareScroll
          style={[styles.flex, { backgroundColor: tint }]}
          contentContainerStyle={styles.scroll}
          extraScrollHeight={footerScrollClearance}
          keyboardShouldPersistTaps="handled"
        >
          <TransactionFormTypeChips
            value={values.type}
            disabled={saving}
            onSelect={(type) => {
              patch({ type });
              guided.completeStep('type', {
                type,
                typeNeedsPick: false,
              });
            }}
          />

          <TransactionFormHero
            borderColor={flow.border}
            softWash={flow.soft}
            accentSolid={flow.solid}
            amountDisplay={amountFmt.text}
            amountEmpty={amountFmt.empty}
            amountColor={amountFigureColor}
            currencySymbol={currencySymbol}
            dateLabel={dateLabel}
            dateLabelHint={
              values.transactionDate ? (
                <RelativeDayHint iso={values.transactionDate} />
              ) : undefined
            }
            timeLabel={timeLabel}
            accountLabel={accountLabel}
            accountEmoji={accountEmoji}
            showTransferTo={isTransfer}
            transferToLabel={transferToLabel}
            transferToEmoji={transferToEmoji}
            editable={!saving}
            onAmountPress={() => guided.setCalcOpen(true)}
            onDatePress={guided.requestDateOpen}
            onTimePress={guided.requestTimeOpen}
            onAccountPress={guided.requestAccountOpen}
            onTransferToPress={guided.requestTransferToOpen}
            onAccountGearPress={() => openManage(MANAGE_PATH.accounts)}
          />

          <TransactionFormHeroSheets
            type={values.type}
            isTransfer={isTransfer}
            saving={saving}
            flow={flow}
            dateDisplayFormat={dateDisplayFormat}
            timeDisplayFormat={timeDisplayFormat}
            transactionDate={values.transactionDate}
            transactionTime={values.transactionTime}
            accountId={values.accountId}
            transferToAccountId={values.transferToAccountId}
            accountOptions={accountOptions}
            transferToOptions={transferToOptions}
            typeOpenRequestId={guided.typeOpenRequestId}
            dateOpenRequestId={guided.dateOpenRequestId}
            timeOpenRequestId={guided.timeOpenRequestId}
            accountOpenRequestId={guided.accountOpenRequestId}
            transferToOpenRequestId={guided.transferToOpenRequestId}
            onTypeChange={(type: TransactionType) => {
              patch({ type });
              guided.completeStep('type', { type, typeNeedsPick: false });
            }}
            onTypeDismiss={() => guided.dismissStep('type')}
            onDateChange={(transactionDate) => {
              patch({ transactionDate });
              guided.completeStep('date', { dateNeedsPick: false });
            }}
            onDateDismiss={() => guided.dismissStep('date')}
            onTimeChange={(transactionTime) => {
              patch({ transactionTime });
              guided.completeStep('time', { timeNeedsPick: false });
            }}
            onTimeDismiss={() => guided.dismissStep('time')}
            onAccountChange={(accountId) => {
              patch({ accountId });
              guided.completeStep('account', { accountId });
            }}
            onAccountDismiss={() => guided.dismissStep('account')}
            onAccountGearPress={() => openManage(MANAGE_PATH.accounts)}
            onTransferToChange={(transferToAccountId) => {
              patch({ transferToAccountId });
              guided.completeStep('transferTo', { transferToAccountId });
            }}
            onTransferToDismiss={() => guided.dismissStep('transferTo')}
          />

          {!isTransfer ? (
            <TransactionFormCategoryPair
              categoryOptions={categoryOptions}
              subOptions={subOptions}
              categoryId={values.categoryId}
              subcategoryId={values.subcategoryId}
              saving={saving}
              subDisabled={subDisabled}
              categoryOpenRequestId={guided.categoryOpenRequestId}
              subOpenRequestId={guided.subOpenRequestId}
              onCategoryChange={onCategoryChange}
              onCategoryDismiss={() => guided.dismissStep('category')}
              onSubcategoryChange={(subcategoryId) => {
                patch({ subcategoryId });
                guided.completeStep('subcategory', { subcategoryId });
              }}
              onSubcategoryDismiss={() => guided.dismissStep('subcategory')}
              onManageCategories={() =>
                openManage(MANAGE_PATH.categories, masterScopes.category)
              }
              onManageSubcategories={openManageSubcategories}
            />
          ) : null}

          <TransactionFormSecondaryFields
            remarks={values.remarks}
            remarksFocusRequestId={guided.remarksFocusRequestId}
            accountId={values.accountId}
            categoryId={values.categoryId}
            isTransfer={isTransfer}
            saving={saving}
            paymentModeId={values.paymentModeId}
            payeeId={values.payeeId}
            tagIds={values.tagIds}
            modeOptions={modeOptions}
            payeeOptions={payeeOptionsWithSearch}
            tagOptions={tagOptions}
            payeeFieldLabel={payeeFieldLabel}
            flow={flow}
            onRemarksChange={(remarks) => patch({ remarks })}
            onPaymentModeChange={(paymentModeId) => patch({ paymentModeId })}
            onPayeeChange={(payeeId) => {
              smsPayeeMatch.onUserPickedPayee();
              patch({ payeeId });
            }}
            payeeMatchHits={smsPayeeMatch.visibleHits}
            onPayeeMatchPick={smsPayeeMatch.onPickHit}
            onTagsChange={(tagIds) => patch({ tagIds })}
            onManagePaymentModes={() =>
              openManage(MANAGE_PATH.paymentModes, masterScopes.payment_mode)
            }
            onManagePayees={() =>
              openManage(MANAGE_PATH.payees, masterScopes.payee)
            }
            onManageTags={() => openManage(MANAGE_PATH.tags, masterScopes.tag)}
          />

          <TransactionFormMetaSection
            isTransfer={isTransfer}
            saving={saving}
            cashbackPercent={values.cashbackPercent}
            cashbackSelectOptions={cashbackSelectOptions}
            cashbackClosedValueLabel={cashbackClosedValueLabel}
            cashbackAccent={cashbackAccent}
            showLinkCta={showLinkCta}
            linkedTransactionId={values.linkedTransactionId}
            linkedTransactionLabel={values.linkedTransactionLabel}
            linkExcludeTransactionId={linkExcludeTransactionId}
            searchAccountIds={linkSearchAccountIds}
            currencySymbol={currencySymbol}
            dateDisplayFormat={dateDisplayFormat}
            amountDisplayFormat={amountDisplayFormat}
            attachmentDraft={attachmentDraft}
            attachmentsCommittedRef={attachmentsCommittedRef}
            attachedSmsBody={attachedSmsBody}
            onRemoveSms={onRemoveSms}
            isReconciled={values.isReconciled}
            onCashbackChange={cashbackSuggest.onUserCashbackChange}
            cashbackSuggestPills={cashbackSuggest.visiblePills}
            onCashbackSuggestPick={cashbackSuggest.onPickPill}
            cashbackRatesAccount={
              values.accountId
                ? accounts.find((a) => a.id === values.accountId) ?? null
                : null
            }
            cashbackRatesOpen={cashbackRatesOpen}
            onOpenCashbackRates={() => {
              Keyboard.dismiss();
              setCashbackRatesOpen(true);
            }}
            onDismissCashbackRates={() => setCashbackRatesOpen(false)}
            categoryMasterScope={masterScopes.category}
            payeeMasterScope={masterScopes.payee}
            onManageCashback={() =>
              openManage(
                MANAGE_PATH.cashbackRates,
                masterScopes.cashback_rate,
              )
            }
            onOpenLinkSearch={openLinkSearch}
            onLinkChange={(id, label) =>
              patch({
                linkedTransactionId: id,
                linkedTransactionLabel: label,
              })
            }
            onOpenLinked={
              values.linkedTransactionId
                ? () =>
                    router.push(
                      `/transactions/${values.linkedTransactionId}` as Href,
                    )
                : undefined
            }
            onAttachmentDraftChange={handleAttachmentDraftChange}
            onAttachmentError={(message) => setLocalError(message)}
            onOpenAttachmentItem={(item) => setViewerItem(item)}
            onReconciledChange={(isReconciled) => patch({ isReconciled })}
          />
        </KeyboardAwareScroll>
      </View>

      {/* Shared form footer; solid so type wash stays out of the bar */}
      <FormFooter
        solid
        onCancel={handleCancel}
        onDelete={onDelete}
        onSave={handleSubmit}
        saveLabel={submitLabel}
        saving={saving}
        deleting={deleting}
      />

      <TransactionFormOverlays
        displayError={displayError}
        localError={localError}
        postSaveWarning={postSaveWarning}
        leaveDialogVisible={leave.dialogVisible}
        viewerItem={viewerItem}
        calcOpen={guided.calcOpen}
        amountSeed={values.amount}
        amountDisplayFormat={amountDisplayFormat}
        currencySymbol={currencySymbol}
        onDismissError={dismissError}
        onFinishPostSaveWarning={finishAfterPostSaveWarning}
        onKeepEditing={leave.keepEditing}
        onDiscard={leave.discardAndLeave}
        onCloseViewer={() => setViewerItem(null)}
        onDeleteAttachment={handleDeleteAttachment}
        onRenameAttachment={handleRenameAttachment}
        onViewerError={(message) => setLocalError(message)}
        onCalcConfirm={(next) => {
          patch({ amount: next });
          guided.setCalcOpen(false);
          guided.completeStep('amount', { amount: next });
        }}
        onCalcDiscard={() => {
          guided.setCalcOpen(false);
          guided.dismissStep('amount');
        }}
      />
    </View>
  );
}
