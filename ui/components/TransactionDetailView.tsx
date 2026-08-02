/**
 * Read-only transaction detail — mirrors TransactionForm field order + chrome.
 */

import { useRouter, type Href } from 'expo-router';
import { ScrollView, Text, View } from 'react-native';
import { AppPressable } from '@/ui/components/AppPressable';

import {
  formatIsoForDisplay,
  type DateDisplayFormat,
  type TimeDisplayFormat,
} from '@/domain/dates';
import {
  formatBpAsPercent,
  formatSignedCashback,
  formatSignedMoneyMinor,
  minorToAmountInput,
  signedCashbackAmountMinor,
  type AmountDisplayFormat,
} from '@/domain/money';
import { transactionPrimaryAmountMinor } from '@/domain/transactions';
import type { Transaction, TransactionType } from '@/storage/local';
import { AmountField } from '@/ui/components/AmountField';
import { DateField } from '@/ui/components/DateField';
import { resolveAccountEmoji } from '@/ui/components/EmojiIcon';
import { FieldLabel } from '@/ui/components/FieldLabel';
import { LeadingEmoji } from '@/ui/components/LeadingEmoji';
import { MultiSelectPillRow } from '@/ui/components/MultiSelectPillRow';
import { SelectField, type SelectOption } from '@/ui/components/SelectField';
import { Subtext } from '@/ui/components/Subtext';
import { TextField } from '@/ui/components/TextField';
import { RemarksField } from '@/ui/components/RemarksField';
import { TimeField } from '@/ui/components/TimeField';
import { Toggle } from '@/ui/components/Toggle';
import { TransactionLinkField } from '@/ui/components/TransactionLinkField';
import { transactionFormLayoutStyles as styles } from '@/ui/components/transactionFormLayoutStyles';
import { ledgerKindLabel } from '@/ui/components/transactionLedgerRow';
import { payeeLabelForType } from '@/ui/components/buildTransactionInput';
import type { LinkedChildDisplay } from '@/ui/hooks/useTransactionDetail';
import { moneyColorRoleForSigned as moneyRole } from '@/ui/presentation';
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

function moneyTextColor(minor: number): string {
  const role = moneyRole(minor);
  if (role === 'positive') return colors.moneyPositive;
  if (role === 'negative') return colors.moneyNegative;
  return colors.textPrimary;
}

function primaryAccountId(tx: Transaction): string | null {
  if (tx.type === 'income') return tx.inflowAccountId;
  return tx.outflowAccountId;
}

function accountDisplayLabel(
  icon: string | null,
  type: string | null,
  name: string | null,
): string | null {
  const trimmed = name?.trim();
  if (!trimmed) return null;
  return `${resolveAccountEmoji(icon, type)} ${trimmed}`;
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
              { color: moneyTextColor(amountMinor) },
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
  const flow =
    transaction.type === 'income'
      ? moneyFlow.income
      : transaction.type === 'expense'
        ? moneyFlow.expense
        : moneyFlow.transfer;

  const amountMinor = transactionPrimaryAmountMinor(transaction);
  const amountInput = minorToAmountInput(
    Math.abs(amountMinor),
    amountDisplayFormat,
  );
  const isTransfer = transaction.type === 'transfer';
  const accountId = primaryAccountId(transaction);
  const accountLabel = accountDisplayLabel(
    accountIcon,
    accountType,
    accountName,
  );
  const fromLabel = isTransfer
    ? accountLabel
    : masterDisplayLabel(categoryIcon, categoryName);
  const toLabel = isTransfer
    ? accountDisplayLabel(transferToIcon, transferToType, transferToName)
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

  return (
    <View style={styles.root}>
      <ScrollView
        style={[styles.flex, { backgroundColor: flow.screenTint }]}
        contentContainerStyle={styles.scroll}
        keyboardShouldPersistTaps="always"
        showsVerticalScrollIndicator={false}
      >
        <SelectField
          label="Account"
          required
          options={singleOption(accountId, accountLabel)}
          value={accountId}
          onChange={noop}
          placeholder="Select account"
          disabled
        />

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

        <View style={styles.pairWrap}>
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
              options={singleOption(
                isTransfer ? accountId : transaction.categoryId,
                fromLabel,
              )}
              value={isTransfer ? accountId : transaction.categoryId}
              onChange={noop}
              placeholder={isTransfer ? 'From' : 'Category'}
              disabled
            />
            <View style={styles.pairDivider} />
            <SelectField
              hideLabel
              embedded
              dense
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
              disabled
            />
          </View>
        </View>

        <AmountField
          label="Amount"
          required
          value={amountInput}
          amountDisplayFormat={amountDisplayFormat}
          currencySymbol={currencySymbol}
          accentColor={flow.solid}
          editable={false}
          onChangeValue={noop}
        />

        <View style={styles.dateTimeRow}>
          <DateField
            label="Date"
            required
            compact
            style={styles.dateCol}
            valueIso={transaction.transactionDate}
            dateDisplayFormat={dateDisplayFormat}
            accentColor={flow.solid}
            accentSoft={flow.soft}
            editable={false}
            onChangeIso={noop}
          />
          <TimeField
            label="Time"
            compact
            style={styles.timeCol}
            valueHm={transaction.transactionTime}
            timeDisplayFormat={timeDisplayFormat}
            accentColor={flow.solid}
            accentSoft={flow.soft}
            editable={false}
            onChangeHm={noop}
          />
        </View>

        <RemarksField
          label="Remarks"
          value={transaction.remarks ?? ''}
          onChangeText={noop}
          accountId={accountId}
          categoryId={isTransfer ? null : transaction.categoryId}
          placeholder="Notes…"
          numberOfLines={4}
          style={styles.remarks}
          editable={false}
        />

        {transaction.smsBody ? (
          <View style={styles.smsBox}>
            <FieldLabel label="SMS" />
            <Text style={styles.smsBody}>{transaction.smsBody}</Text>
          </View>
        ) : null}

        <View style={styles.halfRow}>
          <View style={styles.half}>
            <SelectField
              label="Payment mode"
              options={singleOption(transaction.paymentModeId, modeLabel)}
              value={transaction.paymentModeId}
              onChange={noop}
              allowNone
              noneLabel="None"
              disabled
            />
          </View>
          <View style={styles.half}>
            <SelectField
              label={payeeFieldLabel}
              options={singleOption(transaction.payeeId, payeeLabel)}
              value={transaction.payeeId}
              onChange={noop}
              allowNone
              noneLabel="None"
              disabled
            />
          </View>
        </View>

        <MultiSelectPillRow
          label="Tags"
          options={tagOptions}
          values={transaction.tagIds}
          onChange={noop}
          disabled
          sheetTitle="Tags"
          chooseLabel="Choose tags"
          accentColor={flow.solid}
          accentSoft={flow.soft}
        />

        {!isTransfer ? (
          <View style={styles.cashbackBlock}>
            <TextField
              label="Cashback %"
              hint={
                liveCashback ? `Cashback Amt: ${liveCashback.text}` : undefined
              }
              hintBullet={liveCashback != null}
              hintColor={
                liveCashback
                  ? liveCashback.positive
                    ? colors.moneyPositive
                    : colors.moneyNegative
                  : undefined
              }
              value={
                cashbackBp > 0 ? formatBpAsPercent(cashbackBp) : ''
              }
              onChangeText={noop}
              placeholder="e.g. 1.75"
              editable={false}
              suffix="%"
              dense
              containerStyle={styles.cashbackField}
            />
          </View>
        ) : null}

        <TransactionLinkField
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

        <View style={styles.reconcileRow}>
          <View style={styles.reconcileLabel}>
            <FieldLabel label="Matched to statement" />
          </View>
          <Toggle
            value={transaction.isReconciled}
            onValueChange={noop}
            disabled
          />
        </View>

        {attachmentUserId ? (
          <AttachmentReadSection
            userId={attachmentUserId}
            transactionId={transaction.id}
          />
        ) : null}

        {linkedChildren.length > 0 ? (
          <View>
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
          </View>
        ) : null}
      </ScrollView>
    </View>
  );
}
