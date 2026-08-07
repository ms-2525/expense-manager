/**
 * Add / Edit transaction form (PRD §10.4b / §28 · Option A hero layout).
 * Layout only — conversion via buildTransactionInput; storage via parent.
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
import { Keyboard, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  formatHmForDisplay,
  formatIsoForDisplay,
  nowLocalTimeHm,
  todayIsoLocal,
  type DateDisplayFormat,
  type TimeDisplayFormat,
  DEFAULT_DATE_DISPLAY_FORMAT,
  DEFAULT_TIME_DISPLAY_FORMAT,
} from '@/domain/dates';
import {
  filterMastersForScope,
  resolveMasterOwnerAccountId,
  type MasterScope,
  type MasterType,
} from '@/domain/masters';
import {
  DEFAULT_AMOUNT_DISPLAY_FORMAT,
  formatAmountFieldDisplay,
  formatBpAsPercent,
  formatPercentLabel,
  formatSignedCashback,
  minorToAmountInput,
  parseAmountToMinor,
  parsePercentToBp,
  signedCashbackAmountMinor,
  type AmountDisplayFormat,
} from '@/domain/money';
import { transactionPrimaryAmountMinor } from '@/domain/transactions';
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
  type AttachmentDraftItem,
} from '@/domain/attachments';
import { AmountCalculator } from '@/ui/components/AmountCalculator';
import { AppPressable } from '@/ui/components/AppPressable';
import {
  AttachmentFormSection,
} from '@/ui/attachments/AttachmentFormSection';
import { AttachmentFullscreen } from '@/ui/attachments/AttachmentFullscreen';
import {
  buildTransactionInput,
  payeeLabelForType,
  type TransactionFormValues,
} from '@/ui/components/buildTransactionInput';
import { DateField } from '@/ui/components/DateField';
import { RelativeDayHint } from '@/ui/components/RelativeDayHint';
import { resolveAccountEmoji } from '@/ui/components/EmojiIcon';
import { FieldLabel } from '@/ui/components/FieldLabel';
import {
  FormFooter,
  formFooterScrollClearance,
} from '@/ui/components/formFooterStyles';
import { KeyboardAwareScroll } from '@/ui/components/KeyboardAwareScroll';
import {
  MANAGE_PATH,
  manageHref,
} from '@/ui/components/masterManagePaths';
import { MultiSelectPillRow } from '@/ui/components/MultiSelectPillRow';
import { RemarksField } from '@/ui/components/RemarksField';
import { SelectField, type SelectOption } from '@/ui/components/SelectField';
import { TimeField } from '@/ui/components/TimeField';
import {
  TransactionFieldGroup,
  TransactionFormHero,
  TransactionLinkCta,
  TransactionReconciledRow,
  TransactionSmsBlock,
  TransactionTypeHeaderWash,
} from '@/ui/components/transactionFormChrome';
import { TransactionLinkField } from '@/ui/components/TransactionLinkField';
import { UnsavedChangesDialog } from '@/ui/components/UnsavedChangesDialog';
import { WarningDialog } from '@/ui/components/WarningDialog';
import { resolveMasterEmoji } from '@/ui/emoji/masterEmoji';
import { afterOverlayExit } from '@/ui/motion';
import { leaveAfterMutation } from '@/ui/navigation/leaveAfterMutation';
import { setTransactionLinkPickListener } from '@/ui/navigation/transactionLinkPick';
import { snapshotsEqual } from '@/ui/navigation/snapshotsEqual';
import {
  useUnsavedLeaveGuard,
  type UnsavedLeaveGuardApi,
} from '@/ui/navigation/useUnsavedLeaveGuard';
import { useGuidedTransactionEntry } from '@/ui/hooks/useGuidedTransactionEntry';
import { transactionPrimaryAmountColorRole } from '@/ui/presentation';
import { formatTransactionLinkLabel } from '@/ui/presentation/transactionLinkLabels';
import type { GuidedEntryMode } from '@/ui/components/transactionGuidedEntry';
import { colors, moneyFlow } from '@/ui/theme/tokens';

export type { TransactionFormValues } from '@/ui/components/buildTransactionInput';
export { buildTransactionInput } from '@/ui/components/buildTransactionInput';


const DEFAULT_SCOPES: Record<MasterType, MasterScope> = {
  category: 'global',
  subcategory: 'global',
  payment_mode: 'global',
  tag: 'global',
  payee: 'global',
  cashback_rate: 'global',
};

export type MasterScopeMap = Record<MasterType, MasterScope>;

type TransactionFormProps = {
  initial?: Transaction | null;
  /** Preselect account when adding from ledger. */
  defaultAccountId?: string | null;
  accounts: Account[];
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
   * Persist only — do not navigate. Form leaves after resolve via onCancel/goBack.
   * Second arg is the attachment draft to commit after the transaction row exists.
   * Optional `warning`: row saved but something secondary failed (e.g. attachments);
   * form shows a notice then leaves — caller must not delete the saved row.
   */
  onSubmit: (
    input: TransactionInput,
    attachmentDraft: import('@/domain/attachments').AttachmentDraftItem[],
  ) => Promise<void | { warning?: string }>;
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
   * Auto-open the next incomplete field (type → account → amount → cat → sub).
   * `blank`: brand-new + (type sheet first). `sms`: skip fields SMS already filled.
   * Omit / null for edit, copy, catch-up, refund-link.
   */
  guidedEntry?: GuidedEntryMode | null;
  /** Existing attachment draft when editing. */
  initialAttachmentDraft?: import('@/domain/attachments').AttachmentDraftItem[];
};

function primaryAccountId(tx: Transaction): string | null {
  if (tx.type === 'income') return tx.inflowAccountId;
  return tx.outflowAccountId;
}

function amountFromTx(
  tx: Transaction,
  format: AmountDisplayFormat,
): string {
  let minor = 0;
  if (tx.type === 'income') minor = tx.incomeAmountMinor;
  else if (tx.type === 'expense') minor = tx.expenseAmountMinor;
  else minor = tx.transferAmountMinor;
  return minorToAmountInput(minor, format);
}

function fromTransaction(
  tx: Transaction,
  format: AmountDisplayFormat,
  linkedOriginal?: Transaction | null,
  dateFormat?: DateDisplayFormat,
  currency?: string,
): TransactionFormValues {
  const bp = tx.cashbackPercentBp ?? 0;
  const cashbackPercent = bp === 0 ? '' : formatBpAsPercent(bp);
  const linkedTransactionLabel =
    tx.linkedTransactionId &&
    linkedOriginal &&
    dateFormat &&
    currency
      ? formatTransactionLinkLabel(
          {
            displayId: linkedOriginal.displayId,
            transactionDate: linkedOriginal.transactionDate,
            amountMinor: transactionPrimaryAmountMinor(linkedOriginal),
            remarks: linkedOriginal.remarks,
          },
          currency,
          format,
          dateFormat,
        )
      : null;
  return {
    type: tx.type,
    accountId: primaryAccountId(tx),
    transferToAccountId: tx.type === 'transfer' ? tx.inflowAccountId : null,
    categoryId: tx.categoryId,
    subcategoryId: tx.subcategoryId,
    amount: amountFromTx(tx, format),
    transactionDate: tx.transactionDate,
    transactionTime: tx.transactionTime,
    paymentModeId: tx.paymentModeId,
    payeeId: tx.payeeId,
    tagIds: [...tx.tagIds],
    remarks: tx.remarks ?? '',
    cashbackPercent,
    linkedTransactionId: tx.linkedTransactionId,
    linkedTransactionLabel,
    isReconciled: tx.isReconciled,
  };
}

function seedFormValues(
  initial: Transaction | null | undefined,
  defaultAccountId: string | null,
  linkedOriginal: Transaction | null | undefined,
  amountDisplayFormat: AmountDisplayFormat,
  dateDisplayFormat: DateDisplayFormat,
  currencySymbol: string,
  initialAmountBlank = false,
): TransactionFormValues {
  if (initial) {
    const values = fromTransaction(
      initial,
      amountDisplayFormat,
      linkedOriginal,
      dateDisplayFormat,
      currencySymbol,
    );
    if (initialAmountBlank) {
      return { ...values, amount: '' };
    }
    return values;
  }
  const base = emptyValues(defaultAccountId);
  if (!linkedOriginal) return base;
  return {
    ...base,
    type: 'expense',
    linkedTransactionId: linkedOriginal.id,
    linkedTransactionLabel: formatTransactionLinkLabel(
      {
        displayId: linkedOriginal.displayId,
        transactionDate: linkedOriginal.transactionDate,
        amountMinor: transactionPrimaryAmountMinor(linkedOriginal),
        remarks: linkedOriginal.remarks,
      },
      currencySymbol,
      amountDisplayFormat,
      dateDisplayFormat,
    ),
    accountId: linkedOriginal.outflowAccountId ?? defaultAccountId,
  };
}

function emptyValues(defaultAccountId: string | null): TransactionFormValues {
  return {
    type: 'expense',
    accountId: defaultAccountId,
    transferToAccountId: null,
    categoryId: null,
    subcategoryId: null,
    amount: '',
    transactionDate: todayIsoLocal(),
    /** Default now so same-day ordering is meaningful; user can clear. */
    transactionTime: nowLocalTimeHm(),
    paymentModeId: null,
    payeeId: null,
    tagIds: [],
    remarks: '',
    cashbackPercent: '',
    linkedTransactionId: null,
    linkedTransactionLabel: null,
    isReconciled: false,
  };
}

function masterOptionLabel(icon: string | null | undefined, name: string): string {
  const emoji = resolveMasterEmoji(icon);
  return emoji ? `${emoji} ${name}` : name;
}

function accountOptionLabel(account: Account): string {
  return `${resolveAccountEmoji(account.icon, account.type)} ${account.name}`;
}

const TYPE_OPTIONS: { key: TransactionType; label: string }[] = [
  { key: 'expense', label: 'Expense' },
  { key: 'income', label: 'Income' },
  { key: 'transfer', label: 'Transfer' },
];

export function TransactionForm({
  initial,
  defaultAccountId = null,
  accounts,
  categories,
  subcategories,
  paymentModes,
  payees,
  tags,
  cashbackRates = [],
  masterScopes = DEFAULT_SCOPES,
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
  /** Cancel pending category → subcategory sheet open on unmount / re-pick. */
  const cancelSubOpenRef = useRef<(() => void) | null>(null);
  useEffect(
    () => () => {
      cancelSubOpenRef.current?.();
      cancelSubOpenRef.current = null;
    },
    [],
  );
  const [dateOpenRequestId, setDateOpenRequestId] = useState(0);
  const [timeOpenRequestId, setTimeOpenRequestId] = useState(0);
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

  const handleAttachmentDraftChange = useCallback(
    (draft: AttachmentDraftItem[]) => {
      attachmentDraftRef.current = draft;
      setAttachmentDraft(draft);
    },
    [],
  );

  const isDirty =
    !snapshotsEqual(values, baselineRef.current) ||
    attachmentDraftFingerprint(attachmentDraft) !==
      attachmentBaselineRef.current;
  const leave = useUnsavedLeaveGuard({
    isDirty,
    enabled: true,
    leaveGuardRef,
  });
  useEffect(() => {
    if (!linkedOriginal) return;
    setValues((prev) => {
      const label = formatTransactionLinkLabel(
        {
          displayId: linkedOriginal.displayId,
          transactionDate: linkedOriginal.transactionDate,
          amountMinor: transactionPrimaryAmountMinor(linkedOriginal),
          remarks: linkedOriginal.remarks,
        },
        currencySymbol,
        amountDisplayFormat,
        dateDisplayFormat,
      );
      if (
        prev.linkedTransactionId === linkedOriginal.id &&
        prev.linkedTransactionLabel === label
      ) {
        return prev;
      }
      if (initial?.linkedTransactionId === linkedOriginal.id) {
        return { ...prev, linkedTransactionLabel: label };
      }
      if (initial) return prev;
      return {
        ...prev,
        type: 'expense',
        linkedTransactionId: linkedOriginal.id,
        linkedTransactionLabel: label,
        accountId: prev.accountId ?? linkedOriginal.outflowAccountId ?? null,
      };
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
    if (values.accountId == null && defaultAccountId) {
      setValues((prev) => {
        const next = { ...prev, accountId: defaultAccountId };
        baselineRef.current = next;
        return next;
      });
    }
  }, [defaultAccountId, initial, values.accountId]);

  /** Owning account for Account-wise master lists (§12.8). */
  const masterOwnerAccountId = useMemo(() => {
    const outflow =
      values.type === 'income' ? null : values.accountId;
    const inflow =
      values.type === 'income'
        ? values.accountId
        : values.type === 'transfer'
          ? values.transferToAccountId
          : null;
    return resolveMasterOwnerAccountId(values.type, outflow, inflow);
  }, [values.type, values.accountId, values.transferToAccountId]);

  const scopedCategories = useMemo(
    () =>
      filterMastersForScope(
        categories,
        masterScopes.category,
        masterOwnerAccountId,
      ),
    [categories, masterScopes.category, masterOwnerAccountId],
  );
  // Category G→AW clones subs with account_id; treat as Account-wise for pickers.
  const subScope: MasterScope =
    masterScopes.category === 'account_wise' ||
    masterScopes.subcategory === 'account_wise'
      ? 'account_wise'
      : 'global';
  const scopedSubs = useMemo(
    () =>
      filterMastersForScope(subcategories, subScope, masterOwnerAccountId),
    [subcategories, subScope, masterOwnerAccountId],
  );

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
      Boolean(
        categoryId && scopedSubs.some((s) => s.categoryId === categoryId),
      ),
  });

  const scopedModes = useMemo(
    () =>
      filterMastersForScope(
        paymentModes,
        masterScopes.payment_mode,
        masterOwnerAccountId,
      ),
    [paymentModes, masterScopes.payment_mode, masterOwnerAccountId],
  );
  const scopedPayees = useMemo(
    () =>
      filterMastersForScope(
        payees,
        masterScopes.payee,
        masterOwnerAccountId,
      ),
    [payees, masterScopes.payee, masterOwnerAccountId],
  );
  const scopedTags = useMemo(
    () =>
      filterMastersForScope(tags, masterScopes.tag, masterOwnerAccountId),
    [tags, masterScopes.tag, masterOwnerAccountId],
  );
  const scopedCashback = useMemo(
    () =>
      filterMastersForScope(
        cashbackRates,
        masterScopes.cashback_rate,
        masterOwnerAccountId,
      ),
    [cashbackRates, masterScopes.cashback_rate, masterOwnerAccountId],
  );

  const kindForCategories =
    values.type === 'transfer' ? null : values.type;

  const categoryOptions: SelectOption[] = useMemo(() => {
    if (!kindForCategories) return [];
    return scopedCategories
      .filter((c) => c.kind === kindForCategories)
      .map((c) => ({
        value: c.id,
        label: masterOptionLabel(c.icon, c.name),
      }));
  }, [scopedCategories, kindForCategories]);

  const subOptions: SelectOption[] = useMemo(() => {
    if (!values.categoryId) return [];
    return scopedSubs
      .filter((s) => s.categoryId === values.categoryId)
      .map((s) => ({
        value: s.id,
        label: masterOptionLabel(s.icon, s.name),
      }));
  }, [scopedSubs, values.categoryId]);

  const accountOptions: SelectOption[] = useMemo(
    () =>
      accounts.map((a) => ({
        value: a.id,
        label: accountOptionLabel(a),
      })),
    [accounts],
  );

  /** Transfer To: hide From account so user cannot pick same account. */
  const transferToOptions: SelectOption[] = useMemo(
    () => accountOptions.filter((o) => o.value !== values.accountId),
    [accountOptions, values.accountId],
  );

  const modeOptions: SelectOption[] = useMemo(
    () =>
      scopedModes.map((m) => ({
        value: m.id,
        label: masterOptionLabel(m.icon, m.name),
      })),
    [scopedModes],
  );

  const payeeOptions: SelectOption[] = useMemo(
    () =>
      scopedPayees.map((p) => ({
        value: p.id,
        label: masterOptionLabel(p.icon, p.name),
      })),
    [scopedPayees],
  );

  const tagOptions = useMemo(
    () => scopedTags.map((t) => ({ value: t.id, label: t.name })),
    [scopedTags],
  );

  const cashbackRateOptions = useMemo(
    () =>
      scopedCashback.map((r) => ({
        value: formatBpAsPercent(r.percentBp),
        label: formatPercentLabel(r.percentBp),
      })),
    [scopedCashback],
  );

  /**
   * Live cashback ₹ from amount × % (display only).
   * Expense: same sign as amount; income: flipped (shows − on normal income).
   * Always rendered with an explicit + or −.
   */
  const liveCashback = useMemo(() => {
    try {
      const amountMinor = values.amount.trim()
        ? parseAmountToMinor(values.amount, amountDisplayFormat)
        : 0;
      const bp = parsePercentToBp(values.cashbackPercent);
      if (bp === 0 || amountMinor === 0) return null;
      const minor = signedCashbackAmountMinor(amountMinor, bp, values.type);
      if (minor === 0) return null;
      return formatSignedCashback(minor, currencySymbol, amountDisplayFormat);
    } catch {
      return null;
    }
  }, [
    values.amount,
    values.cashbackPercent,
    values.type,
    amountDisplayFormat,
    currencySymbol,
  ]);

  /** Percent labels only — signed amount is coloured via SelectField valueAccent. */
  const cashbackSelectOptions = useMemo(() => {
    const opts = [...cashbackRateOptions];
    const current = values.cashbackPercent.trim();
    if (current && !opts.some((o) => o.value === current)) {
      opts.unshift({
        value: current,
        label: current.includes('%') ? current : `${current}%`,
      });
    }
    return opts;
  }, [cashbackRateOptions, values.cashbackPercent]);

  const cashbackAccent = liveCashback
    ? {
        text: liveCashback.text,
        color: liveCashback.positive
          ? colors.moneyPositive
          : colors.moneyNegative,
      }
    : undefined;

  const flow =
    values.type === 'income'
      ? moneyFlow.income
      : values.type === 'expense'
        ? moneyFlow.expense
        : moneyFlow.transfer;
  const tint = flow.screenTint;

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

  /** After category pick: open subcategory sheet when that parent has children. */
  function onCategoryChange(categoryId: string | null) {
    patch({ categoryId });
    cancelSubOpenRef.current?.();
    cancelSubOpenRef.current = null;
    const hasSubs = Boolean(
      categoryId && scopedSubs.some((s) => s.categoryId === categoryId),
    );
    const { openSubcategory } = guided.afterCategoryPicked(hasSubs);
    if (!openSubcategory) return;
    // Wait for category sheet exit so two overlay Modals do not animate at once.
    cancelSubOpenRef.current = afterOverlayExit(() => {
      cancelSubOpenRef.current = null;
      guided.markAwaitingSubcategory();
      guided.requestSubOpen();
    });
  }

  function patch(partial: Partial<TransactionFormValues>) {
    setValues((prev) => {
      const next = { ...prev, ...partial };

      // Type change: clear category/sub when switching income↔expense/transfer.
      if (partial.type != null && partial.type !== prev.type) {
        next.categoryId = null;
        next.subcategoryId = null;
        if (partial.type !== 'transfer') {
          next.transferToAccountId = null;
        }
      }

      // Category change: clear subcategory if parent no longer matches.
      if (
        partial.categoryId !== undefined &&
        partial.categoryId !== prev.categoryId
      ) {
        if (next.subcategoryId) {
          const sub = subcategories.find((s) => s.id === next.subcategoryId);
          if (!sub || sub.categoryId !== next.categoryId) {
            next.subcategoryId = null;
          }
        }
      }

      // If From account changes and To matched old From, clear To.
      if (
        partial.accountId !== undefined &&
        partial.accountId !== prev.accountId &&
        next.transferToAccountId != null &&
        next.transferToAccountId === partial.accountId
      ) {
        next.transferToAccountId = null;
      }

      // Account-wise masters: account change invalidates previous account's picks.
      if (
        partial.accountId !== undefined &&
        partial.accountId !== prev.accountId
      ) {
        const anyAccountWise = Object.values(masterScopes).some(
          (s) => s === 'account_wise',
        );
        if (anyAccountWise) {
          next.categoryId = null;
          next.subcategoryId = null;
          next.paymentModeId = null;
          next.payeeId = null;
          next.tagIds = [];
        }
      }

      return next;
    });
    setLocalError(null);
  }

  // Add-mode Link CTA (when unlinked) — TransactionLinkField registers when shown.
  const showLinkCta = initial == null && values.linkedTransactionId == null;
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
      if (result?.warning) {
        setPostSaveWarning(result.warning);
        return;
      }
      leaveAfterMutation(() => {
        if (onCancel) onCancel();
        else navigation.goBack();
      });
    } catch (e) {
      const message =
        e instanceof Error ? e.message : 'Could not save. Please try again.';
      setLocalError(message);
    }
  }

  function finishAfterPostSaveWarning() {
    setPostSaveWarning(null);
    leaveAfterMutation(() => {
      if (onCancel) onCancel();
      else navigation.goBack();
    });
  }

  function handleCancel() {
    leave.allowLeaveOnce();
    if (onCancel) onCancel();
    else navigation.goBack();
  }

  const displayError = localError ?? error;

  function dismissError() {
    setLocalError(null);
    onClearError?.();
  }

  const isTransfer = values.type === 'transfer';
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
  const linkExcludeTransactionId =
    initial?.id && !initial.id.includes(':') ? initial.id : null;

  function openLinkSearch() {
    if (saving) return;
    const qs = new URLSearchParams({ mode: 'link' });
    if (linkExcludeTransactionId) {
      qs.set('excludeId', linkExcludeTransactionId);
    }
    router.push(`/transactions/search?${qs.toString()}` as Href);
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
        {/* Type chips above hero */}
        <View style={styles.typeRow}>
          {TYPE_OPTIONS.map((opt) => {
            const selected = values.type === opt.key;
            const chipFlow =
              opt.key === 'income'
                ? moneyFlow.income
                : opt.key === 'expense'
                  ? moneyFlow.expense
                  : moneyFlow.transfer;
            return (
              <AppPressable
                key={opt.key}
                accessibilityRole="button"
                accessibilityState={{ selected }}
                disabled={saving}
                onPress={() => {
                  patch({ type: opt.key });
                  guided.completeStep('type', {
                    type: opt.key,
                    typeNeedsPick: false,
                  });
                }}
                style={[
                  styles.typeChip,
                  selected && {
                    backgroundColor: chipFlow.soft,
                    borderColor: chipFlow.border,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.typeChipLabel,
                    selected && { color: chipFlow.solid },
                  ]}
                >
                  {opt.label}
                </Text>
              </AppPressable>
            );
          })}
        </View>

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
          onDatePress={() => setDateOpenRequestId((n) => n + 1)}
          onTimePress={() => setTimeOpenRequestId((n) => n + 1)}
          onAccountPress={guided.requestAccountOpen}
          onTransferToPress={guided.requestTransferToOpen}
          onAccountGearPress={() => openManage(MANAGE_PATH.accounts)}
        />

        {/* Hidden sheet hosts for hero cells + guided type picker */}
        <View style={styles.hiddenHost} pointerEvents="none">
          <SelectField
            label="Type"
            hideClosedField
            openRequestId={guided.typeOpenRequestId}
            options={TYPE_OPTIONS.map((o) => ({
              value: o.key,
              label: o.label,
            }))}
            value={values.type}
            onChange={(next) => {
              if (next == null) return;
              const type = next as TransactionType;
              patch({ type });
              guided.completeStep('type', { type, typeNeedsPick: false });
            }}
            onDismissWithoutSelection={() => guided.dismissStep('type')}
            placeholder="Type"
            sheetTitle="What do you want to add?"
            disabled={saving}
            searchThreshold={99}
          />
          <DateField
            label="Date"
            required
            hideClosedField
            openRequestId={dateOpenRequestId}
            valueIso={values.transactionDate}
            dateDisplayFormat={dateDisplayFormat}
            accentColor={flow.solid}
            accentSoft={flow.soft}
            editable={!saving}
            onChangeIso={(transactionDate) => patch({ transactionDate })}
          />
          <TimeField
            label="Time"
            hideClosedField
            openRequestId={timeOpenRequestId}
            valueHm={values.transactionTime}
            timeDisplayFormat={timeDisplayFormat}
            accentColor={flow.solid}
            accentSoft={flow.soft}
            editable={!saving}
            onChangeHm={(transactionTime) => patch({ transactionTime })}
          />
          <SelectField
            label={isTransfer ? 'From account' : 'Account'}
            hideClosedField
            openRequestId={guided.accountOpenRequestId}
            options={accountOptions}
            value={values.accountId}
            onChange={(accountId) => {
              patch({ accountId });
              guided.completeStep('account', { accountId });
            }}
            onDismissWithoutSelection={() => guided.dismissStep('account')}
            placeholder={isTransfer ? 'From account' : 'Select account'}
            sheetTitle={isTransfer ? 'From account' : 'Choose account'}
            disabled={saving}
            searchThreshold={6}
          />
          <SelectField
            label="To account"
            hideClosedField
            openRequestId={guided.transferToOpenRequestId}
            options={transferToOptions}
            value={values.transferToAccountId}
            onChange={(transferToAccountId) => {
              patch({ transferToAccountId });
              guided.completeStep('transferTo', { transferToAccountId });
            }}
            onDismissWithoutSelection={() => guided.dismissStep('transferTo')}
            placeholder="To account"
            sheetTitle="To account"
            disabled={saving}
            searchThreshold={6}
          />
        </View>

        {/* Category · Subcategory (income/expense only; transfer From/To live in hero) */}
        {!isTransfer ? (
          <TransactionFieldGroup>
            <View style={styles.fieldBlock}>
              <FieldLabel
                label="Category"
                pairLabel="Subcategory"
                required
                onGearPress={() =>
                  openManage(MANAGE_PATH.categories, masterScopes.category)
                }
                gearAccessibilityLabel="Manage categories"
              />
              <View style={styles.pairChrome}>
                <SelectField
                  hideLabel
                  embedded
                  dense
                  wrapValue
                  options={categoryOptions}
                  value={values.categoryId}
                  onChange={onCategoryChange}
                  onDismissWithoutSelection={() =>
                    guided.dismissStep('category')
                  }
                  placeholder="Category"
                  sheetTitle="Category"
                  disabled={saving}
                  searchThreshold={6}
                  openRequestId={guided.categoryOpenRequestId}
                />
                <View style={styles.pairDivider} />
                <SelectField
                  hideLabel
                  embedded
                  dense
                  wrapValue
                  options={subOptions}
                  value={values.subcategoryId}
                  onChange={(subcategoryId) => {
                    patch({ subcategoryId });
                    guided.completeStep('subcategory', { subcategoryId });
                  }}
                  onDismissWithoutSelection={() =>
                    guided.dismissStep('subcategory')
                  }
                  placeholder="Subcategory"
                  allowNone
                  noneLabel="None"
                  sheetTitle="Subcategory"
                  disabled={subDisabled}
                  searchThreshold={6}
                  openRequestId={guided.subOpenRequestId}
                />
              </View>
            </View>
          </TransactionFieldGroup>
        ) : null}

        <TransactionFieldGroup>
          <RemarksField
            label="Remarks"
            value={values.remarks}
            onChangeText={(remarks) => patch({ remarks })}
            accountId={values.accountId}
            categoryId={isTransfer ? null : values.categoryId}
            placeholder="Notes…"
            editable={!saving}
            containerStyle={{ marginBottom: 0 }}
          />
        </TransactionFieldGroup>

        <TransactionFieldGroup>
          <SelectField
            label="Payment mode"
            dense
            wrapValue
            options={modeOptions}
            value={values.paymentModeId}
            onChange={(paymentModeId) => patch({ paymentModeId })}
            allowNone
            noneLabel="None"
            sheetTitle="Payment mode"
            disabled={saving}
            searchThreshold={6}
            onGearPress={() =>
              openManage(MANAGE_PATH.paymentModes, masterScopes.payment_mode)
            }
            gearAccessibilityLabel="Manage payment modes"
          />
          <SelectField
            label={payeeFieldLabel}
            dense
            wrapValue
            options={payeeOptions}
            value={values.payeeId}
            onChange={(payeeId) => patch({ payeeId })}
            allowNone
            noneLabel="None"
            sheetTitle="Payee"
            disabled={saving}
            searchThreshold={6}
            onGearPress={() =>
              openManage(MANAGE_PATH.payees, masterScopes.payee)
            }
            gearAccessibilityLabel="Manage payees"
          />
          <MultiSelectPillRow
            label="Tags"
            presentation="chips"
            dense
            options={tagOptions}
            values={values.tagIds}
            onChange={(tagIds) => patch({ tagIds })}
            disabled={saving}
            sheetTitle="Tags"
            chooseLabel="Choose tags"
            accentColor={flow.solid}
            accentSoft={flow.soft}
            onGearPress={() => openManage(MANAGE_PATH.tags, masterScopes.tag)}
            gearAccessibilityLabel="Manage tags"
          />
        </TransactionFieldGroup>

        <TransactionFieldGroup>
          {!isTransfer ? (
            <SelectField
              label="Cashback %"
              dense
              wrapValue
              options={cashbackSelectOptions}
              value={
                values.cashbackPercent.trim()
                  ? values.cashbackPercent.trim()
                  : null
              }
              onChange={(next) => patch({ cashbackPercent: next ?? '' })}
              allowNone
              noneLabel="None"
              placeholder="None"
              sheetTitle="Cashback %"
              disabled={saving}
              searchThreshold={6}
              valueAccent={cashbackAccent}
              onGearPress={() =>
                openManage(
                  MANAGE_PATH.cashbackRates,
                  masterScopes.cashback_rate,
                )
              }
              gearAccessibilityLabel="Manage cashback rates"
            />
          ) : null}

          {showLinkCta ? (
            <TransactionLinkCta
              onPress={openLinkSearch}
              disabled={saving}
            />
          ) : (
            <TransactionLinkField
              dense
              linkedTransactionId={values.linkedTransactionId}
              linkedTransactionLabel={values.linkedTransactionLabel}
              onChange={(id, label) =>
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
              excludeTransactionId={linkExcludeTransactionId}
              disabled={saving}
              currencySymbol={currencySymbol}
              dateDisplayFormat={dateDisplayFormat}
              amountDisplayFormat={amountDisplayFormat}
            />
          )}

          <AttachmentFormSection
            dense
            draft={attachmentDraft}
            onChange={handleAttachmentDraftChange}
            disabled={saving}
            onError={(message) => setLocalError(message)}
            onOpenItem={(item) => setViewerItem(item)}
            committedRef={attachmentsCommittedRef}
          />
        </TransactionFieldGroup>

        {attachedSmsBody ? (
          <TransactionFieldGroup>
            <TransactionSmsBlock
              body={attachedSmsBody}
              showRemove={!!onRemoveSms}
              onRemove={onRemoveSms}
            />
          </TransactionFieldGroup>
        ) : null}

        <TransactionFieldGroup>
          <TransactionReconciledRow
            value={values.isReconciled}
            readOnly={saving}
            onChange={(isReconciled) => patch({ isReconciled })}
          />
        </TransactionFieldGroup>
      </KeyboardAwareScroll>
      </View>

      {/* Shared form footer; solid so type wash stays out of the bar */}
      <FormFooter
        solid
        onCancel={handleCancel}
        onDelete={onDelete}
        onSave={() => void handleSubmit()}
        saveLabel={submitLabel}
        saving={saving}
        deleting={deleting}
      />

      <WarningDialog
        visible={displayError != null}
        mode="notice"
        tone="danger"
        title={localError != null ? 'Check your details' : 'Could not complete'}
        message={displayError ?? ''}
        onCancel={dismissError}
      />

      <WarningDialog
        visible={postSaveWarning != null}
        mode="notice"
        tone="warning"
        title="Transaction saved"
        message={postSaveWarning ?? ''}
        onCancel={finishAfterPostSaveWarning}
      />

      <UnsavedChangesDialog
        visible={leave.dialogVisible}
        onKeepEditing={leave.keepEditing}
        onDiscard={leave.discardAndLeave}
      />

      <AttachmentFullscreen
        visible={viewerItem != null}
        item={
          viewerItem
            ? {
                id: viewerItem.id,
                originalFilename: viewerItem.originalFilename,
                contentType: viewerItem.contentType,
                localUri: viewerItem.localUri,
                bytesPresent: true,
              }
            : null
        }
        context="form"
        planTier="subscribed"
        onClose={() => setViewerItem(null)}
        onDelete={(id) => {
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
        }}
        onError={(message) => setLocalError(message)}
      />

      {/* Outside KeyboardAwareScroll — Fabric-safe Modal host. */}
      <AmountCalculator
        visible={guided.calcOpen}
        seedValue={values.amount}
        amountDisplayFormat={amountDisplayFormat}
        currencySymbol={currencySymbol}
        onConfirm={(next) => {
          patch({ amount: next });
          guided.setCalcOpen(false);
          guided.completeStep('amount', { amount: next });
        }}
        onDiscard={() => {
          guided.setCalcOpen(false);
          guided.dismissStep('amount');
        }}
      />
    </View>
  );
}

import { transactionFormLayoutStyles as styles } from '@/ui/components/transactionFormLayoutStyles';
