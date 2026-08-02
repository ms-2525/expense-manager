/**
 * Add / Edit transaction form (PRD §10.4b / §28 · ticket 05a layout).
 * Layout only — conversion via buildTransactionInput; storage via parent.
 */

import { useNavigation, useRouter, type Href } from 'expo-router';
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type MutableRefObject,
} from 'react';
import { Keyboard, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppPressable } from '@/ui/components/AppPressable';

import {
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
  formatBpAsPercent,
  formatPercentLabel,
  formatSignedCashback,
  minorToAmountInput,
  parseAmountToMinor,
  parsePercentToBp,
  signedCashbackAmountMinor,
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
import { transactionPrimaryAmountMinor } from '@/domain/transactions';
import { AmountCalculator } from '@/ui/components/AmountCalculator';
import { AmountField } from '@/ui/components/AmountField';
import {
  buildTransactionInput,
  payeeLabelForType,
  type TransactionFormValues,
} from '@/ui/components/buildTransactionInput';
import { DateField } from '@/ui/components/DateField';
import { TimeField } from '@/ui/components/TimeField';
import { resolveAccountEmoji } from '@/ui/components/EmojiIcon';
import { FieldLabel } from '@/ui/components/FieldLabel';
import {
  FormFooter,
  formFooterScrollClearance,
} from '@/ui/components/formFooterStyles';
import { KeyboardAwareScroll } from '@/ui/components/KeyboardAwareScroll';
import { MultiSelectPillRow } from '@/ui/components/MultiSelectPillRow';
import { OverflowPillRow } from '@/ui/components/OverflowPillRow';
import { SelectField, type SelectOption } from '@/ui/components/SelectField';
import { TextField } from '@/ui/components/TextField';
import { RemarksField } from '@/ui/components/RemarksField';
import { Toggle } from '@/ui/components/Toggle';
import { TransactionLinkField } from '@/ui/components/TransactionLinkField';
import { UnsavedChangesDialog } from '@/ui/components/UnsavedChangesDialog';
import { WarningDialog } from '@/ui/components/WarningDialog';
import { resolveMasterEmoji } from '@/ui/emoji/masterEmoji';
import {
  AttachmentFormSection,
} from '@/ui/attachments/AttachmentFormSection';
import { AttachmentFullscreen } from '@/ui/attachments/AttachmentFullscreen';
import {
  attachmentDraftFingerprint,
  type AttachmentDraftItem,
} from '@/domain/attachments';

import { leaveAfterMutation } from '@/ui/navigation/leaveAfterMutation';
import { formatTransactionLinkLabel } from '@/ui/presentation/transactionLinkLabels';
import { snapshotsEqual } from '@/ui/navigation/snapshotsEqual';
import {
  useUnsavedLeaveGuard,
  type UnsavedLeaveGuardApi,
} from '@/ui/navigation/useUnsavedLeaveGuard';
import {
  colors,
  fonts,
  fontSize,
  layout,
  moneyFlow,
  radii,
  space,
} from '@/ui/theme/tokens';

export type { TransactionFormValues } from '@/ui/components/buildTransactionInput';
export { buildTransactionInput } from '@/ui/components/buildTransactionInput';

/** Settings manage lists opened from title gears (list root, not create modal). */
const MANAGE_PATH = {
  accounts: '/settings/accounts',
  categories: '/settings/categories',
  paymentModes: '/settings/payment-modes',
  payees: '/settings/payees',
  tags: '/settings/tags',
  cashbackRates: '/settings/cashback-rates',
} as const;

const DEFAULT_SCOPES: Record<MasterType, MasterScope> = {
  category: 'global',
  subcategory: 'global',
  payment_mode: 'global',
  tag: 'global',
  payee: 'global',
  cashback_rate: 'global',
};

function manageHref(
  path: string,
  scope: MasterScope,
  accountId: string | null,
): Href {
  if (scope === 'account_wise' && accountId) {
    return `${path}?accountId=${encodeURIComponent(accountId)}` as Href;
  }
  return path as Href;
}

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
  const [localError, setLocalError] = useState<string | null>(null);
  const [postSaveWarning, setPostSaveWarning] = useState<string | null>(null);
  const [calcOpen, setCalcOpen] = useState(false);
  const [subOpenRequestId, setSubOpenRequestId] = useState(0);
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

  const flow =
    values.type === 'income'
      ? moneyFlow.income
      : values.type === 'expense'
        ? moneyFlow.expense
        : moneyFlow.transfer;
  const tint = flow.screenTint;

  function openManage(
    path: (typeof MANAGE_PATH)[keyof typeof MANAGE_PATH],
    scope: MasterScope = 'global',
  ) {
    router.push(manageHref(path, scope, masterOwnerAccountId));
  }

  /** After category pick: open subcategory sheet when that parent has children. */
  function onCategoryChange(categoryId: string | null) {
    patch({ categoryId });
    if (
      categoryId &&
      scopedSubs.some((s) => s.categoryId === categoryId)
    ) {
      setSubOpenRequestId((n) => n + 1);
    }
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

  return (
    <View style={styles.root}>
      {/* Type wash on the form body only — footer stays solid navy (no tint). */}
      <KeyboardAwareScroll
        style={[styles.flex, { backgroundColor: tint }]}
        contentContainerStyle={styles.scroll}
        // Sticky FormFooter sits outside the scroll; clear dock + pads + safe area.
        extraScrollHeight={footerScrollClearance}
      >
        {/* 1. Account — always labeled Account; gear → Settings Accounts */}
        <SelectField
          label="Account"
          required
          options={accountOptions}
          value={values.accountId}
          onChange={(accountId) => patch({ accountId })}
          placeholder="Select account"
          sheetTitle="Choose account"
          disabled={saving}
          searchThreshold={6}
          onGearPress={() => openManage(MANAGE_PATH.accounts)}
          gearAccessibilityLabel="Manage accounts"
        />

        {/* 2. Type chips — fixed position (do not move when type changes) */}
        <View style={styles.typeRow}>
          {TYPE_OPTIONS.map((opt) => {
            const selected = values.type === opt.key;
            const flow =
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
                onPress={() => patch({ type: opt.key })}
                style={[
                  styles.typeChip,
                  selected && {
                    backgroundColor: flow.soft,
                    borderColor: flow.border,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.typeChipLabel,
                    selected && { color: flow.solid },
                  ]}
                >
                  {opt.label}
                </Text>
              </AppPressable>
            );
          })}
        </View>

        {/* 3. Shared seamless box — Category·Sub or From·To */}
        <View style={styles.pairWrap}>
          <FieldLabel
            label={isTransfer ? 'From' : 'Category'}
            pairLabel={isTransfer ? 'To' : 'Subcategory'}
            required
            onGearPress={() =>
              openManage(
                isTransfer ? MANAGE_PATH.accounts : MANAGE_PATH.categories,
                isTransfer ? 'global' : masterScopes.category,
              )
            }
            gearAccessibilityLabel={
              isTransfer ? 'Manage accounts' : 'Manage categories'
            }
          />
          <View style={styles.pairChrome}>
            {isTransfer ? (
              <>
                <SelectField
                  hideLabel
                  embedded
                  dense
                  options={accountOptions}
                  value={values.accountId}
                  onChange={() => {
                    /* From is a disabled mirror of Account above */
                  }}
                  placeholder="From"
                  sheetTitle="From"
                  disabled
                />
                <View style={styles.pairDivider} />
                <SelectField
                  hideLabel
                  embedded
                  dense
                  options={transferToOptions}
                  value={values.transferToAccountId}
                  onChange={(transferToAccountId) =>
                    patch({ transferToAccountId })
                  }
                  placeholder="To"
                  sheetTitle="To account"
                  disabled={saving}
                  searchThreshold={6}
                />
              </>
            ) : (
              <>
                <SelectField
                  hideLabel
                  embedded
                  dense
                  options={categoryOptions}
                  value={values.categoryId}
                  onChange={onCategoryChange}
                  placeholder="Category"
                  sheetTitle="Category"
                  disabled={saving}
                  searchThreshold={6}
                />
                <View style={styles.pairDivider} />
                <SelectField
                  hideLabel
                  embedded
                  dense
                  options={subOptions}
                  value={values.subcategoryId}
                  onChange={(subcategoryId) => patch({ subcategoryId })}
                  placeholder="Subcategory"
                  allowNone
                  noneLabel="None"
                  sheetTitle="Subcategory"
                  disabled={subDisabled}
                  searchThreshold={6}
                  openRequestId={subOpenRequestId}
                />
              </>
            )}
          </View>
        </View>

        {/* 4–5. Amount and Date — full width, separate rows */}
        <AmountField
          label="Amount"
          required
          value={values.amount}
          amountDisplayFormat={amountDisplayFormat}
          currencySymbol={currencySymbol}
          accentColor={flow.solid}
          editable={!saving}
          onChangeValue={(amount) => patch({ amount })}
          onRequestCalculator={() => setCalcOpen(true)}
        />

        {/* Date (calendar left) · Time (clock right) — shared type accent */}
        <View style={styles.dateTimeRow}>
          <DateField
            label="Date"
            required
            compact
            style={styles.dateCol}
            valueIso={values.transactionDate}
            dateDisplayFormat={dateDisplayFormat}
            accentColor={flow.solid}
            accentSoft={flow.soft}
            editable={!saving}
            onChangeIso={(transactionDate) => patch({ transactionDate })}
          />
          <TimeField
            label="Time"
            compact
            style={styles.timeCol}
            valueHm={values.transactionTime}
            timeDisplayFormat={timeDisplayFormat}
            accentColor={flow.solid}
            accentSoft={flow.soft}
            editable={!saving}
            onChangeHm={(transactionTime) => patch({ transactionTime })}
          />
        </View>

        {/* 6. Remarks — above payment mode / payee */}
        <RemarksField
          label="Remarks"
          value={values.remarks}
          onChangeText={(remarks) => patch({ remarks })}
          accountId={values.accountId}
          categoryId={isTransfer ? null : values.categoryId}
          placeholder="Notes…"
          numberOfLines={4}
          style={styles.remarks}
          editable={!saving}
        />

        {attachedSmsBody ? (
          <View style={styles.smsBox}>
            <FieldLabel label="SMS" />
            <Text style={styles.smsBody}>{attachedSmsBody}</Text>
            {onRemoveSms ? (
              <AppPressable
                onPress={onRemoveSms}
                accessibilityRole="button"
                accessibilityLabel="Remove SMS from transaction"
                style={({ pressed }) => [
                  styles.removeSmsBtn,
                  pressed && styles.removeSmsBtnPressed,
                ]}
              >
                <Text style={styles.removeSmsText}>Remove SMS</Text>
              </AppPressable>
            ) : null}
          </View>
        ) : null}

        {/* 7. Payment mode | Payee side by side */}
        <View style={styles.halfRow}>
          <View style={styles.half}>
            <SelectField
              label="Payment mode"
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
          </View>
          <View style={styles.half}>
            <SelectField
              label={payeeFieldLabel}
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
          </View>
        </View>

        {/* 8. Tags — icon well + display chips (flow accent; border-color divider) */}
        <MultiSelectPillRow
          label="Tags"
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

        {/* 9. Cashback % — expense/income only; chips from master + free type */}
        {!isTransfer ? (
          <View style={styles.cashbackBlock}>
            <TextField
              label="Cashback %"
              hint={
                liveCashback
                  ? `Cashback Amt: ${liveCashback.text}`
                  : undefined
              }
              hintBullet={liveCashback != null}
              hintColor={
                liveCashback
                  ? liveCashback.positive
                    ? colors.moneyPositive
                    : colors.moneyNegative
                  : undefined
              }
              value={values.cashbackPercent}
              onChangeText={(cashbackPercent) => patch({ cashbackPercent })}
              placeholder="e.g. 1.75"
              keyboardType="decimal-pad"
              editable={!saving}
              suffix="%"
              dense
              containerStyle={styles.cashbackField}
              onGearPress={() =>
                openManage(
                  MANAGE_PATH.cashbackRates,
                  masterScopes.cashback_rate,
                )
              }
              gearAccessibilityLabel="Manage cashback rates"
            />
            {cashbackRateOptions.length > 0 ? (
              <OverflowPillRow
                options={cashbackRateOptions}
                value={
                  values.cashbackPercent.trim()
                    ? values.cashbackPercent.trim()
                    : null
                }
                onChange={(next) =>
                  patch({ cashbackPercent: next ?? '' })
                }
                allowNone
                noneLabel="None"
                // 4 rates + None on one line; further rates only via …
                maxVisible={4}
                disabled={saving}
                searchThreshold={10}
              />
            ) : null}
          </View>
        ) : null}

        {/* Link + reconcile (ticket 07) */}
        <TransactionLinkField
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
          excludeTransactionId={initial?.id ?? null}
          disabled={saving}
          currencySymbol={currencySymbol}
          dateDisplayFormat={dateDisplayFormat}
          amountDisplayFormat={amountDisplayFormat}
        />
        <View style={styles.reconcileRow}>
          <View style={styles.reconcileLabel}>
            <FieldLabel label="Matched to statement" />
          </View>
          <Toggle
            value={values.isReconciled}
            onValueChange={(isReconciled) => patch({ isReconciled })}
            disabled={saving}
          />
        </View>

        <AttachmentFormSection
          draft={attachmentDraft}
          onChange={handleAttachmentDraftChange}
          disabled={saving}
          onError={(message) => setLocalError(message)}
          onOpenItem={(item) => setViewerItem(item)}
          committedRef={attachmentsCommittedRef}
        />
      </KeyboardAwareScroll>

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
        visible={calcOpen}
        seedValue={values.amount}
        amountDisplayFormat={amountDisplayFormat}
        currencySymbol={currencySymbol}
        onConfirm={(next) => {
          patch({ amount: next });
          setCalcOpen(false);
        }}
        onDiscard={() => setCalcOpen(false)}
      />
    </View>
  );
}

import { transactionFormLayoutStyles as styles } from '@/ui/components/transactionFormLayoutStyles';
