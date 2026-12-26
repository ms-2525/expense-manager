/**
 * Read-only transaction detail — mirrors TransactionForm field order + Option A chrome.
 */

import { useNavigation, useRouter, type Href } from 'expo-router';
import { useLayoutEffect, useMemo } from 'react';
import { ScrollView, Text, View } from 'react-native';

import {
  formatHmForDisplay,
  formatIsoForDisplay,
  type DateDisplayFormat,
  type TimeDisplayFormat,
} from '@/domain/dates';
import {
  formatAmountFieldDisplay,
  formatPercentLabel,
  formatRunningBalanceCaption,
  formatSignedCashback,
  formatSignedMoneyMinor,
  formSignedCashbackMinor,
  minorToAmountInput,
  type AmountDisplayFormat,
} from '@/domain/money';
import {
  linkedNetAmountMinor,
  transactionPrimaryAccountId,
  transactionPrimaryAmountMinor,
} from '@/domain/transactions';
import {
  cashbackWellLabel,
  resolveRewardPointValuePaise,
} from '@/features/rewardConversion';
import type { GlobalRecentTransaction, Transaction, TransactionType } from '@/storage/local';
import { resolveAccountEmoji } from '@/ui/components/EmojiIcon';
import { FieldLabel } from '@/ui/components/FieldLabel';
import { RelativeDayHint } from '@/ui/components/RelativeDayHint';
import { GlobalTransactionLedgerCard } from '@/ui/components/GlobalTransactionLedgerCard';
import { MultiSelectPillRow } from '@/ui/components/MultiSelectPillRow';
import { SelectField, type SelectOption } from '@/ui/components/SelectField';
import { RemarksField } from '@/ui/components/RemarksField';
import {
  TransactionFieldGroup,
  TransactionFormHero,
  TransactionReconciledRow,
  TransactionSmsBlock,
  TransactionTypeHeaderWash,
} from '@/ui/components/transactionFormChrome';
import { transactionFormLayoutStyles as styles } from '@/ui/components/transactionFormLayoutStyles';
import { payeeLabelForType } from '@/ui/components/buildTransactionInput';
import { TransactionLinkField } from '@/ui/components/TransactionLinkField';
import {
  cashbackValueAccent,
  moneyColor,
  moneyColorRoleForSigned,
  transactionPrimaryAmountColorRole,
} from '@/ui/presentation';
import { formatTransactionLinkLabel } from '@/ui/presentation/transactionLinkLabels';
import { resolveMasterEmoji } from '@/ui/emoji/masterEmoji';
import { AttachmentReadSection } from '@/ui/attachments/AttachmentReadSection';
import { ViewOnlyHintStrip } from '@/ui/components/ViewOnlyHintStrip';
import { colors, layout, moneyFlow } from '@/ui/theme/tokens';

type TransactionDetailViewProps = {
  transaction: Transaction;
  linkedChildren: GlobalRecentTransaction[];
  linkedOriginal: GlobalRecentTransaction | null;
  accountName: string | null;
  accountIcon: string | null;
  accountType: string | null;
  transferToName: string | null;
  transferToIcon: string | null;
  transferToType: string | null;
  categoryName: string | null;
  categoryIcon: string | null;
  /** Expense + investment category → show Inv badge on category field. */
  categoryIsInvestment?: boolean;
  subcategoryName: string | null;
  subcategoryIcon: string | null;
  paymentModeName: string | null;
  paymentModeIcon: string | null;
  payeeName: string | null;
  payeeIcon: string | null;
  tagNames: string[];
  currencySymbol: string;
  dateDisplayFormat: DateDisplayFormat;
  timeDisplayFormat: TimeDisplayFormat;
  amountDisplayFormat: AmountDisplayFormat;
  /** Primary / From account balance after this line (Account field). */
  balanceAfterMinor?: number | null;
  /** Transfer To account balance after this line (To account field). */
  transferToBalanceAfterMinor?: number | null;
  /** When set, show read-only attachments strip. */
  attachmentUserId?: string | null;
  /**
   * Only editable control on detail — instant save handled by parent.
   * When omitted, Reconciled stays locked.
   */
  onReconciledChange?: (next: boolean) => void;
  /** Override the default “Tap Edit” strip (archived pot has no Edit). */
  viewOnlyHint?: string;
};

const TYPE_OPTIONS: { key: TransactionType; label: string }[] = [
  { key: 'expense', label: 'Expense' },
  { key: 'income', label: 'Income' },
  { key: 'transfer', label: 'Transfer' },
];

const noop = () => {};

function primaryAmountTextColor(
  type: TransactionType,
  primaryAmountMinor: number,
): string {
  return moneyColor(
    transactionPrimaryAmountColorRole(type, primaryAmountMinor),
  );
}



function masterDisplayLabel(
  icon: string | null | undefined,
  name: string | null | undefined,
): string | null {
  const trimmed = name?.trim();
  if (!trimmed) return null;
  const emoji = resolveMasterEmoji(icon);
  return emoji ? `${emoji} ${trimmed}` : trimmed;
}

function singleOption(
  id: string | null,
  label: string | null,
  badgeLabel?: string,
): SelectOption[] {
  if (!id || !label?.trim()) return [];
  return [
    {
      value: id,
      label: label.trim(),
      ...(badgeLabel ? { badgeLabel } : {}),
    },
  ];
}

export function TransactionDetailView({
  transaction,
  linkedChildren,
  linkedOriginal,
  accountName,
  accountIcon,
  accountType,
  transferToName,
  transferToIcon,
  transferToType,
  categoryName,
  categoryIcon,
  categoryIsInvestment = false,
  subcategoryName,
  subcategoryIcon,
  paymentModeName,
  paymentModeIcon,
  payeeName,
  payeeIcon,
  tagNames,
  currencySymbol,
  dateDisplayFormat,
  timeDisplayFormat,
  amountDisplayFormat,
  balanceAfterMinor = null,
  transferToBalanceAfterMinor = null,
  attachmentUserId = null,
  onReconciledChange,
  viewOnlyHint,
}: TransactionDetailViewProps) {
  const router = useRouter();
  const navigation = useNavigation();
  const flow =
    transaction.type === 'income'
      ? moneyFlow.income
      : transaction.type === 'expense'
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

  const amountMinor = transactionPrimaryAmountMinor(transaction);
  // Keep the stored sign (refund expense is negative) — form edit path does too.
  const amountInput = minorToAmountInput(amountMinor, amountDisplayFormat);
  const amountFmt = formatAmountFieldDisplay(
    amountInput,
    amountDisplayFormat,
  );
  const amountFigureColor = primaryAmountTextColor(
    transaction.type,
    amountMinor,
  );
  const isTransfer = transaction.type === 'transfer';
  const accountId = transactionPrimaryAccountId(transaction);
  const accountEmoji = accountName?.trim()
    ? resolveAccountEmoji(accountIcon, accountType)
    : null;
  const transferToEmoji =
    isTransfer && transferToName?.trim()
      ? resolveAccountEmoji(transferToIcon, transferToType)
      : null;

  const fromLabel = masterDisplayLabel(categoryIcon, categoryName);
  const toLabel = masterDisplayLabel(subcategoryIcon, subcategoryName);
  const modeLabel = masterDisplayLabel(paymentModeIcon, paymentModeName);
  const payeeLabel = masterDisplayLabel(payeeIcon, payeeName);
  const payeeFieldLabel = payeeLabelForType(transaction.type);

  const cashbackBp = transaction.cashbackPercentBp;
  const cashbackMinor = formSignedCashbackMinor(
    amountMinor,
    cashbackBp,
    transaction.type,
    resolveRewardPointValuePaise(transaction.rewardPointValuePaise),
  );
  const liveCashback =
    cashbackMinor != null
      ? formatSignedCashback(
          cashbackMinor,
          currencySymbol,
          amountDisplayFormat,
        )
      : null;

  const cashbackPercentLabel =
    cashbackBp == null ? '' : formatPercentLabel(cashbackBp);
  /** Stored snapshot — the exact number behind this row's cashback. */
  const cashbackWell =
    cashbackBp == null
      ? null
      : cashbackWellLabel(cashbackBp, transaction.rewardPointValuePaise);
  const cashbackAccent = cashbackValueAccent(liveCashback);

  const linkedOriginalLabel = linkedOriginal
    ? formatTransactionLinkLabel(
        {
          displayId: linkedOriginal.displayId,
          transactionDate: linkedOriginal.transactionDate,
          amountMinor: transactionPrimaryAmountMinor(linkedOriginal),
          remarks: linkedOriginal.remarks,
          type: linkedOriginal.type,
        },
        currencySymbol,
        amountDisplayFormat,
        dateDisplayFormat,
      )
    : null;

  const linkedPartners = useMemo(() => {
    const rows: GlobalRecentTransaction[] = [];
    if (linkedOriginal) rows.push(linkedOriginal);
    for (const child of linkedChildren) {
      if (!rows.some((r) => r.id === child.id)) rows.push(child);
    }
    return rows;
  }, [linkedOriginal, linkedChildren]);

  const netMinor =
    linkedPartners.length > 0
      ? linkedNetAmountMinor(transaction, linkedPartners)
      : null;
  const netFormatted =
    netMinor != null
      ? formatSignedMoneyMinor(netMinor, currencySymbol, amountDisplayFormat)
      : null;
  const netColor =
    netMinor != null
      ? moneyColor(moneyColorRoleForSigned(netMinor))
      : colors.textPrimary;

  const tagOptions = transaction.tagIds.map((id, index) => ({
    value: id,
    label: tagNames[index] ?? id,
  }));

  // Profile date format + weekday (same SSOT as DateField closed display).
  const dateLabel = transaction.transactionDate
    ? formatIsoForDisplay(transaction.transactionDate, dateDisplayFormat)
    : '';
  const timeLabel = formatHmForDisplay(
    transaction.transactionTime,
    timeDisplayFormat,
  );

  const runningBalanceLabel =
    balanceAfterMinor != null
      ? formatRunningBalanceCaption(
          balanceAfterMinor,
          currencySymbol,
          amountDisplayFormat,
        )
      : null;
  const transferToRunningBalanceLabel =
    transferToBalanceAfterMinor != null
      ? formatRunningBalanceCaption(
          transferToBalanceAfterMinor,
          currencySymbol,
          amountDisplayFormat,
        )
      : null;

  return (
    <View style={[styles.root, { backgroundColor: tint }]}>
      <ViewOnlyHintStrip message={viewOnlyHint} />
      <ScrollView
        style={[styles.flex, { backgroundColor: tint }]}
        contentContainerStyle={[
          styles.scroll,
          { paddingBottom: layout.screenBottomPadding },
        ]}
        keyboardShouldPersistTaps="always"
        showsVerticalScrollIndicator={false}
        overScrollMode="never"
      >
        <View style={styles.typeRow}>
          {TYPE_OPTIONS.map((opt) => {
            const selected = transaction.type === opt.key;
            const chipFlow =
              opt.key === 'income'
                ? moneyFlow.income
                : opt.key === 'expense'
                  ? moneyFlow.expense
                  : moneyFlow.transfer;
            return (
              <View
                key={opt.key}
                style={[
                  styles.typeChip,
                  selected && {
                    backgroundColor: chipFlow.soft,
                    borderColor: chipFlow.border,
                  },
                  !selected && { opacity: 0.45 },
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
              </View>
            );
          })}
        </View>

        <TransactionFormHero
          borderColor={flow.border}
          softWash={flow.soft}
          accentSolid={flow.solid}
          amountDisplay={amountFmt.text}
          amountEmpty={amountFmt.empty}
          amountColor={
            isTransfer || amountMinor === 0 ? flow.solid : amountFigureColor
          }
          currencySymbol={currencySymbol}
          dateLabel={dateLabel}
          dateLabelHint={
            transaction.transactionDate ? (
              <RelativeDayHint iso={transaction.transactionDate} />
            ) : undefined
          }
          timeLabel={timeLabel}
          accountLabel={accountName?.trim() ?? ''}
          accountEmoji={accountEmoji}
          showTransferTo={isTransfer}
          transferToLabel={transferToName?.trim() ?? ''}
          transferToEmoji={transferToEmoji}
          runningBalanceLabel={runningBalanceLabel}
          transferToRunningBalanceLabel={transferToRunningBalanceLabel}
          editable={false}
        />

        {/* Category · Subcategory (income/expense only; transfer From/To live in hero) */}
        {!isTransfer ? (
          <TransactionFieldGroup>
            <View style={styles.fieldBlock}>
              <FieldLabel
                label="Category"
                pairLabel="Subcategory"
                required
              />
              <View style={styles.pairChrome}>
                <SelectField
                  hideLabel
                  embedded
                  dense
                  wrapValue
                  options={singleOption(
                    transaction.categoryId,
                    fromLabel,
                    transaction.type === 'expense' && categoryIsInvestment
                      ? 'Inv'
                      : undefined,
                  )}
                  value={transaction.categoryId}
                  onChange={noop}
                  placeholder="Category"
                  readOnly
                />
                <View style={styles.pairDivider} />
                <SelectField
                  hideLabel
                  embedded
                  dense
                  wrapValue
                  options={singleOption(transaction.subcategoryId, toLabel)}
                  value={transaction.subcategoryId}
                  onChange={noop}
                  placeholder="Subcategory"
                  allowNone
                  noneLabel="None"
                  readOnly
                />
              </View>
            </View>
          </TransactionFieldGroup>
        ) : null}

        <TransactionFieldGroup>
          <RemarksField
            label="Remarks"
            value={transaction.remarks ?? ''}
            onChangeText={noop}
            accountId={accountId}
            categoryId={isTransfer ? null : transaction.categoryId}
            placeholder="Notes…"
            editable={false}
            containerStyle={{ marginBottom: 0 }}
          />
        </TransactionFieldGroup>

        <TransactionFieldGroup>
          <SelectField
            label="Payment mode"
            dense
            wrapValue
            options={singleOption(transaction.paymentModeId, modeLabel)}
            value={transaction.paymentModeId}
            onChange={noop}
            allowNone
            noneLabel="None"
            readOnly
          />
          <SelectField
            label={payeeFieldLabel}
            dense
            wrapValue
            options={singleOption(transaction.payeeId, payeeLabel)}
            value={transaction.payeeId}
            onChange={noop}
            allowNone
            noneLabel="None"
            readOnly
          />
          <MultiSelectPillRow
            label="Tags"
            presentation="chips"
            dense
            options={tagOptions}
            values={transaction.tagIds}
            onChange={noop}
            disabled
            sheetTitle="Tags"
            chooseLabel="Choose tags"
            accentColor={flow.solid}
            accentSoft={flow.soft}
          />
        </TransactionFieldGroup>

        <TransactionFieldGroup>
          {!isTransfer ? (
            <SelectField
              label="Cashback %"
              dense
              wrapValue
              options={
                cashbackPercentLabel
                  ? [{ value: 'cashback', label: cashbackPercentLabel }]
                  : []
              }
              value={cashbackPercentLabel ? 'cashback' : null}
              onChange={noop}
              allowNone
              noneLabel="None"
              readOnly
              valueAccent={cashbackAccent}
              closedValueLabel={cashbackWell ?? undefined}
            />
          ) : null}

          <TransactionLinkField
            dense
            readOnly
            linkedTransactionId={transaction.linkedTransactionId}
            linkedTransactionLabel={linkedOriginalLabel}
            onChange={noop}
            onOpenLinked={
              linkedOriginal
                ? () =>
                    router.push(
                      `/transactions/${linkedOriginal.id}` as Href,
                    )
                : undefined
            }
            excludeTransactionId={transaction.id}
            currencySymbol={currencySymbol}
            dateDisplayFormat={dateDisplayFormat}
            amountDisplayFormat={amountDisplayFormat}
          />

          {attachmentUserId ? (
            <AttachmentReadSection
              dense
              userId={attachmentUserId}
              transactionId={transaction.id}
            />
          ) : null}
        </TransactionFieldGroup>

        {transaction.smsBody ? (
          <TransactionFieldGroup>
            <TransactionSmsBlock body={transaction.smsBody} />
          </TransactionFieldGroup>
        ) : null}

        <TransactionFieldGroup>
          <TransactionReconciledRow
            value={transaction.isReconciled}
            readOnly={onReconciledChange == null}
            onChange={onReconciledChange ?? noop}
          />
        </TransactionFieldGroup>

        {linkedPartners.length > 0 ? (
          <TransactionFieldGroup>
            <FieldLabel label="Linked transactions" />
            <View style={styles.linkedList}>
              {linkedPartners.map((partner) => (
                <GlobalTransactionLedgerCard
                  key={partner.id}
                  item={partner}
                  currencySymbol={currencySymbol}
                  amountDisplayFormat={amountDisplayFormat}
                  applyScreenInset={false}
                  dateLabel={
                    partner.transactionDate
                      ? formatIsoForDisplay(
                          partner.transactionDate,
                          dateDisplayFormat,
                        )
                      : null
                  }
                  onPress={() =>
                    router.push(`/transactions/${partner.id}` as Href)
                  }
                />
              ))}
            </View>
            {netFormatted ? (
              <View style={styles.reconcileRow}>
                <View style={styles.reconcileTitle}>
                  <FieldLabel label="Net amount" />
                </View>
                <Text
                  style={[styles.netAmount, { color: netColor }]}
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.7}
                >
                  {netFormatted.text}
                </Text>
              </View>
            ) : null}
          </TransactionFieldGroup>
        ) : null}
      </ScrollView>
    </View>
  );
}

