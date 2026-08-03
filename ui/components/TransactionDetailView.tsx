/**
 * Read-only transaction detail — mirrors TransactionForm field order + Option A chrome.
 */

import { useNavigation, useRouter, type Href } from 'expo-router';
import { useLayoutEffect } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { AppPressable } from '@/ui/components/AppPressable';

import {
  formatHmForDisplay,
  formatIsoForDisplay,
  type DateDisplayFormat,
  type TimeDisplayFormat,
} from '@/domain/dates';
import {
  formatAmountFieldDisplay,
  formatPercentLabel,
  formatSignedCashback,
  formatSignedMoneyMinor,
  minorToAmountInput,
  signedCashbackAmountMinor,
  type AmountDisplayFormat,
} from '@/domain/money';
import { transactionPrimaryAmountMinor } from '@/domain/transactions';
import type { Transaction, TransactionType } from '@/storage/local';
import { resolveAccountEmoji } from '@/ui/components/EmojiIcon';
import { FieldLabel } from '@/ui/components/FieldLabel';
import { LeadingEmoji } from '@/ui/components/LeadingEmoji';
import { MultiSelectPillRow } from '@/ui/components/MultiSelectPillRow';
import { SelectField, type SelectOption } from '@/ui/components/SelectField';
import { Subtext } from '@/ui/components/Subtext';
import { RemarksField } from '@/ui/components/RemarksField';
import {
  TransactionFieldGroup,
  TransactionFormHero,
  TransactionReconciledRow,
  TransactionSmsBlock,
  TransactionTypeHeaderWash,
} from '@/ui/components/transactionFormChrome';
import { transactionFormLayoutStyles as styles } from '@/ui/components/transactionFormLayoutStyles';
import { ledgerKindLabel } from '@/ui/components/transactionLedgerRow';
import { payeeLabelForType } from '@/ui/components/buildTransactionInput';
import { TransactionLinkField } from '@/ui/components/TransactionLinkField';
import type { LinkedChildDisplay } from '@/ui/hooks/useTransactionDetail';
import {
  transactionPrimaryAmountColorRole,
  type MoneyColorRole,
} from '@/ui/presentation';
import { formatTransactionLinkLabel } from '@/ui/presentation/transactionLinkLabels';
import { resolveMasterEmoji } from '@/ui/emoji/masterEmoji';
import { AttachmentReadSection } from '@/ui/attachments/AttachmentReadSection';
import { colors, moneyFlow } from '@/ui/theme/tokens';

type TransactionDetailViewProps = {
  transaction: Transaction;
  linkedChildren: LinkedChildDisplay[];
  linkedOriginal: Transaction | null;
  accountName: string | null;
  accountIcon: string | null;
  accountType: string | null;
  transferToName: string | null;
  transferToIcon: string | null;
  transferToType: string | null;
  categoryName: string | null;
  categoryIcon: string | null;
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
  /** When set, show read-only attachments strip. */
  attachmentUserId?: string | null;
};

const TYPE_OPTIONS: { key: TransactionType; label: string }[] = [
  { key: 'expense', label: 'Expense' },
  { key: 'income', label: 'Income' },
  { key: 'transfer', label: 'Transfer' },
];

const noop = () => {};

function moneyTextColor(role: MoneyColorRole): string {
  if (role === 'positive') return colors.moneyPositive;
  if (role === 'negative') return colors.moneyNegative;
  return colors.textPrimary;
}

function primaryAmountTextColor(
  type: TransactionType,
  primaryAmountMinor: number,
): string {
  return moneyTextColor(
    transactionPrimaryAmountColorRole(type, primaryAmountMinor),
  );
}

function primaryAccountId(tx: Transaction): string | null {
  if (tx.type === 'income') return tx.inflowAccountId;
  return tx.outflowAccountId;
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
): SelectOption[] {
  if (!id || !label?.trim()) return [];
  return [{ value: id, label: label.trim() }];
}

function LinkedLedgerCard({
  child,
  currencySymbol,
  amountDisplayFormat,
  dateDisplayFormat,
  onPress,
}: {
  child: LinkedChildDisplay;
  currencySymbol: string;
  amountDisplayFormat: AmountDisplayFormat;
  dateDisplayFormat: DateDisplayFormat;
  onPress: () => void;
}) {
  const tx = child.transaction;
  const amountMinor = transactionPrimaryAmountMinor(tx);
  const amount = formatSignedMoneyMinor(
    amountMinor,
    currencySymbol,
    amountDisplayFormat,
  );
  const date = formatIsoForDisplay(tx.transactionDate, dateDisplayFormat, {
    withWeekday: false,
  });
  const remark = tx.remarks?.trim();
  const flow =
    tx.type === 'income'
      ? moneyFlow.income
      : tx.type === 'expense'
        ? moneyFlow.expense
        : moneyFlow.transfer;
  const catEmoji = resolveMasterEmoji(child.categoryIcon);
  const catName = child.categoryName?.trim() ?? '';

  return (
    <AppPressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.linkedCard, pressed && styles.linkedPressed]}
    >
      <View style={styles.linkedRow}>
        <View style={[styles.linkedStory, { borderLeftColor: flow.solid }]}>
          <Text style={[styles.linkedKind, { color: flow.solid }]}>
            {ledgerKindLabel(tx.type)}
          </Text>
          <Text style={styles.linkedMeta} numberOfLines={1}>
            {tx.displayId} · {date}
          </Text>
          {catName ? (
            <View style={styles.linkedTitleRow}>
              {catEmoji ? (
                <LeadingEmoji emoji={catEmoji} style={styles.linkedGlyph} />
              ) : null}
              <Text style={styles.linkedTitle} numberOfLines={1}>
                {catName}
              </Text>
            </View>
          ) : null}
          {remark ? (
            <Subtext style={styles.linkedNotes} numberOfLines={2}>
              {remark}
            </Subtext>
          ) : null}
        </View>
        <View style={styles.linkedAmountCol}>
          <Text
            style={[
              styles.linkedAmount,
              { color: primaryAmountTextColor(tx.type, amountMinor) },
            ]}
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.7}
          >
            {amount.text}
          </Text>
        </View>
      </View>
    </AppPressable>
  );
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
  attachmentUserId = null,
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
  const accountId = primaryAccountId(transaction);
  const accountEmoji = accountName?.trim()
    ? resolveAccountEmoji(accountIcon, accountType)
    : null;
  const transferToEmoji =
    isTransfer && transferToName?.trim()
      ? resolveAccountEmoji(transferToIcon, transferToType)
      : null;

  const fromLabel = isTransfer
    ? accountName?.trim()
      ? `${resolveAccountEmoji(accountIcon, accountType)} ${accountName.trim()}`
      : null
    : masterDisplayLabel(categoryIcon, categoryName);
  const toLabel = isTransfer
    ? transferToName?.trim()
      ? `${resolveAccountEmoji(transferToIcon, transferToType)} ${transferToName.trim()}`
      : null
    : masterDisplayLabel(subcategoryIcon, subcategoryName);
  const modeLabel = masterDisplayLabel(paymentModeIcon, paymentModeName);
  const payeeLabel = masterDisplayLabel(payeeIcon, payeeName);
  const payeeFieldLabel = payeeLabelForType(transaction.type);

  const cashbackBp = transaction.cashbackPercentBp ?? 0;
  const cashbackMinor =
    cashbackBp > 0 && amountMinor !== 0 && !isTransfer
      ? signedCashbackAmountMinor(amountMinor, cashbackBp, transaction.type)
      : 0;
  const liveCashback =
    cashbackMinor !== 0
      ? formatSignedCashback(
          cashbackMinor,
          currencySymbol,
          amountDisplayFormat,
        )
      : null;

  const cashbackPercentLabel =
    cashbackBp > 0 ? formatPercentLabel(cashbackBp) : '';
  const cashbackAccent = liveCashback
    ? {
        text: liveCashback.text,
        color: liveCashback.positive
          ? colors.moneyPositive
          : colors.moneyNegative,
      }
    : undefined;

  const linkedOriginalLabel = linkedOriginal
    ? formatTransactionLinkLabel(
        {
          displayId: linkedOriginal.displayId,
          transactionDate: linkedOriginal.transactionDate,
          amountMinor: transactionPrimaryAmountMinor(linkedOriginal),
          remarks: linkedOriginal.remarks,
        },
        currencySymbol,
        amountDisplayFormat,
        dateDisplayFormat,
      )
    : null;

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

  return (
    <View style={styles.root}>
      <ScrollView
        style={[styles.flex, { backgroundColor: tint }]}
        contentContainerStyle={styles.scroll}
        keyboardShouldPersistTaps="always"
        showsVerticalScrollIndicator={false}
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
          timeLabel={timeLabel}
          accountLabel={accountName?.trim() ?? ''}
          accountEmoji={accountEmoji}
          showTransferTo={isTransfer}
          transferToLabel={transferToName?.trim() ?? ''}
          transferToEmoji={transferToEmoji}
          editable={false}
        />

        <TransactionFieldGroup>
          <View style={styles.fieldBlock}>
            <FieldLabel
              label={isTransfer ? 'From' : 'Category'}
              pairLabel={isTransfer ? 'To' : 'Subcategory'}
              required
            />
            <View style={styles.pairChrome}>
              <SelectField
                hideLabel
                embedded
                dense
                wrapValue
                options={singleOption(
                  isTransfer ? accountId : transaction.categoryId,
                  fromLabel,
                )}
                value={isTransfer ? accountId : transaction.categoryId}
                onChange={noop}
                placeholder={isTransfer ? 'From' : 'Category'}
                readOnly
              />
              <View style={styles.pairDivider} />
              <SelectField
                hideLabel
                embedded
                dense
                wrapValue
                options={singleOption(
                  isTransfer
                    ? transaction.inflowAccountId
                    : transaction.subcategoryId,
                  toLabel,
                )}
                value={
                  isTransfer
                    ? transaction.inflowAccountId
                    : transaction.subcategoryId
                }
                onChange={noop}
                placeholder={isTransfer ? 'To' : 'Subcategory'}
                allowNone={!isTransfer}
                noneLabel="None"
                readOnly
              />
            </View>
          </View>
        </TransactionFieldGroup>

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
            readOnly
            onChange={noop}
          />
        </TransactionFieldGroup>

        {linkedChildren.length > 0 ? (
          <TransactionFieldGroup>
            <FieldLabel label="Linked transactions" />
            <View style={styles.linkedList}>
              {linkedChildren.map((child) => (
                <LinkedLedgerCard
                  key={child.transaction.id}
                  child={child}
                  currencySymbol={currencySymbol}
                  amountDisplayFormat={amountDisplayFormat}
                  dateDisplayFormat={dateDisplayFormat}
                  onPress={() =>
                    router.push(
                      `/transactions/${child.transaction.id}` as Href,
                    )
                  }
                />
              ))}
            </View>
          </TransactionFieldGroup>
        ) : null}
      </ScrollView>
    </View>
  );
}
