/**
 * Read-only transaction detail (PRD §10.8.1).
 * Layout mirrors TransactionForm field order + §28 form chrome.
 */

import { useRouter, type Href } from 'expo-router';
import { type ReactNode } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { AppPressable } from '@/ui/components/AppPressable';

import {
  formatHmForDisplay,
  formatIsoForDisplay,
  type DateDisplayFormat,
  type TimeDisplayFormat,
} from '@/domain/dates';
import {
  formatBpAsPercent,
  formatSignedCashback,
  minorToAmountInput,
  signedCashbackAmountMinor,
  type AmountDisplayFormat,
} from '@/domain/money';
import { transactionPrimaryAmountMinor } from '@/domain/transactions';
import type { Transaction, TransactionType } from '@/storage/local';
import { Button } from '@/ui/components/Button';
import { resolveAccountEmoji } from '@/ui/components/EmojiIcon';
import { FieldLabel } from '@/ui/components/FieldLabel';
import { fieldStyles } from '@/ui/components/fieldStyles';
import { LeadingEmoji } from '@/ui/components/LeadingEmoji';
import { Subtext } from '@/ui/components/Subtext';
import type { LinkedChildDisplay } from '@/ui/hooks/useTransactionDetail';
import { moneyColorRoleForSigned as moneyRole } from '@/ui/presentation';
import { formatTransactionLinkLabel } from '@/ui/presentation/transactionLinkLabels';
import { ledgerKindLabel } from '@/ui/components/transactionLedgerRow';
import { resolveMasterEmoji } from '@/ui/emoji/masterEmoji';
import {
  colors,
  fonts,
  fontSize,
  layout,
  moneyFlow,
  radii,
  space,
} from '@/ui/theme/tokens';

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
  onAddRefund?: () => void;
};

const TYPE_OPTIONS: { key: TransactionType; label: string }[] = [
  { key: 'expense', label: 'Expense' },
  { key: 'income', label: 'Income' },
  { key: 'transfer', label: 'Transfer' },
];

function moneyTextColor(minor: number): string {
  const role = moneyRole(minor);
  if (role === 'positive') return colors.moneyPositive;
  if (role === 'negative') return colors.moneyNegative;
  return colors.textPrimary;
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

function accountDisplayLabel(
  icon: string | null,
  type: string | null,
  name: string | null,
): string | null {
  const trimmed = name?.trim();
  if (!trimmed) return null;
  return `${resolveAccountEmoji(icon, type)} ${trimmed}`;
}

function ReadOnlyShell({
  children,
  onPress,
  accessibilityLabel,
}: {
  children: ReactNode;
  onPress?: () => void;
  accessibilityLabel?: string;
}) {
  if (onPress) {
    return (
      <AppPressable
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
        onPress={onPress}
        style={({ pressed }) => [
          fieldStyles.shell,
          styles.readOnlyShell,
          pressed && styles.readOnlyPressed,
        ]}
      >
        {children}
      </AppPressable>
    );
  }
  return (
    <View style={[fieldStyles.shell, styles.readOnlyShell]}>{children}</View>
  );
}

function ReadOnlyField({
  label,
  pairLabel,
  value,
  hint,
  hintBullet,
  hintColor,
  onPress,
  accessibilityLabel,
  dense = false,
}: {
  label: string;
  pairLabel?: string;
  value: string | null | undefined;
  hint?: string;
  hintBullet?: boolean;
  /** Optional color for the title hint (e.g. signed cashback). */
  hintColor?: string;
  onPress?: () => void;
  accessibilityLabel?: string;
  dense?: boolean;
}) {
  const trimmed = value?.trim();
  if (!trimmed) return null;
  return (
    <View style={[fieldStyles.wrap, dense && fieldStyles.wrapDense]}>
      <FieldLabel
        label={label}
        pairLabel={pairLabel}
        hint={hint}
        hintBullet={hintBullet}
        hintColor={hintColor}
      />
      <ReadOnlyShell onPress={onPress} accessibilityLabel={accessibilityLabel}>
        <Text style={fieldStyles.valueTextFlex} numberOfLines={onPress ? 3 : undefined}>
          {trimmed}
        </Text>
      </ReadOnlyShell>
    </View>
  );
}

function ReadOnlyEmbeddedRow({ value }: { value: string | null | undefined }) {
  const trimmed = value?.trim();
  return (
    <View style={styles.embeddedRow}>
      <Text
        style={[
          fieldStyles.valueTextFlex,
          !trimmed && fieldStyles.valueMuted,
        ]}
        numberOfLines={1}
      >
        {trimmed || '—'}
      </Text>
    </View>
  );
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
  onAddRefund,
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
  const dateLabel = formatIsoForDisplay(
    transaction.transactionDate,
    dateDisplayFormat,
  );
  const timeLabel = transaction.transactionTime
    ? formatHmForDisplay(transaction.transactionTime, timeDisplayFormat)
    : null;

  const isTransfer = transaction.type === 'transfer';
  const accountLabel = accountDisplayLabel(
    accountIcon,
    accountType,
    accountName,
  );
  const fromLabel = isTransfer
    ? accountDisplayLabel(accountIcon, accountType, accountName)
    : masterDisplayLabel(categoryIcon, categoryName);
  const toLabel = isTransfer
    ? accountDisplayLabel(transferToIcon, transferToType, transferToName)
    : masterDisplayLabel(subcategoryIcon, subcategoryName);
  const modeLabel = masterDisplayLabel(paymentModeIcon, paymentModeName);
  const payeeLabel = masterDisplayLabel(payeeIcon, payeeName);
  const payeeFieldLabel =
    transaction.type === 'income' ? 'Received from' : 'Paid to';
  const tagsLabel = tagNames.length > 0 ? tagNames.join(', ') : null;
  // Same signed cashback display as TransactionForm (expense keeps sign; income flips).
  const cashbackBp = transaction.cashbackPercentBp ?? 0;
  const cashbackMinor =
    cashbackBp > 0 && amountMinor !== 0 && !isTransfer
      ? signedCashbackAmountMinor(amountMinor, cashbackBp, transaction.type)
      : 0;
  const cashbackDisplay =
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

  return (
    <View style={styles.root}>
      <ScrollView
        style={[styles.flex, { backgroundColor: flow.screenTint }]}
        contentContainerStyle={styles.scroll}
        keyboardShouldPersistTaps="always"
        showsVerticalScrollIndicator={false}
        bounces={false}
      >
        <ReadOnlyField
          label="Account"
          value={accountLabel}
          accessibilityLabel={`Account: ${accountName ?? ''}`}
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
          />
          <View style={styles.pairChrome}>
            <ReadOnlyEmbeddedRow value={fromLabel} />
            <View style={styles.pairDivider} />
            <ReadOnlyEmbeddedRow value={toLabel} />
          </View>
        </View>

        <View style={fieldStyles.wrap}>
          <FieldLabel label="Amount" />
          <View style={[fieldStyles.shell, styles.readOnlyShell]}>
            <Text style={fieldStyles.adornmentLeading}>{currencySymbol}</Text>
            <Text
              style={[
                fieldStyles.valueTextFlex,
                { color: moneyTextColor(amountMinor) },
              ]}
            >
              {amountInput}
            </Text>
          </View>
        </View>

        <View style={styles.dateTimeRow}>
          <View style={styles.dateCol}>
            <ReadOnlyField label="Date" value={dateLabel} dense />
          </View>
          <View style={styles.timeCol}>
            <ReadOnlyField label="Time" value={timeLabel ?? '—'} dense />
          </View>
        </View>

        <ReadOnlyField label="Remarks" value={transaction.remarks} />

        <View style={styles.halfRow}>
          <View style={styles.half}>
            <ReadOnlyField label="Payment mode" value={modeLabel} dense />
          </View>
          <View style={styles.half}>
            <ReadOnlyField
              label={payeeFieldLabel}
              value={payeeLabel}
              dense
            />
          </View>
        </View>

        {tagsLabel ? (
          <ReadOnlyField label="Tags" value={tagsLabel} />
        ) : null}

        {!isTransfer && cashbackBp > 0 ? (
          <ReadOnlyField
            label="Cashback %"
            hint={
              cashbackDisplay
                ? `Cashback Amt: ${cashbackDisplay.text}`
                : undefined
            }
            hintBullet={cashbackDisplay != null}
            hintColor={
              cashbackDisplay
                ? cashbackDisplay.positive
                  ? colors.moneyPositive
                  : colors.moneyNegative
                : undefined
            }
            value={`${formatBpAsPercent(cashbackBp)}%`}
          />
        ) : null}

        <View style={styles.reconcileRow}>
          <View style={styles.reconcileLabel}>
            <FieldLabel label="Matched to statement" />
          </View>
          <View style={styles.reconcileValue}>
            <Text style={styles.reconcileText}>
              {transaction.isReconciled ? 'Yes' : 'No'}
            </Text>
          </View>
        </View>

        {linkedOriginalLabel ? (
          <ReadOnlyField
            label="Linked transaction"
            value={linkedOriginalLabel}
            onPress={() =>
              router.push(`/transactions/${linkedOriginal!.id}` as Href)
            }
            accessibilityLabel={`Open linked transaction ${linkedOriginalLabel}`}
          />
        ) : null}

        {linkedChildren.length > 0 ? (
          <View style={fieldStyles.wrap}>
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

        {onAddRefund ? (
          <Button
            label="Link a transaction"
            variant="success"
            onPress={onAddRefund}
            style={styles.linkBtn}
          />
        ) : null}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.background,
  },
  flex: { flex: 1 },
  scroll: {
    paddingHorizontal: layout.screenHorizontalPadding,
    paddingTop: space[12],
    paddingBottom: space[24],
  },
  readOnlyShell: {
    opacity: 1,
  },
  readOnlyPressed: {
    opacity: 0.88,
  },
  typeRow: {
    flexDirection: 'row',
    gap: space[8],
    marginBottom: space[16],
  },
  typeChip: {
    flex: 1,
    minHeight: 44,
    borderRadius: radii.pill,
    borderWidth: 1.5,
    borderColor: colors.strokeStrong,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  typeChipLabel: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.body,
    color: colors.textMuted,
  },
  pairWrap: {
    marginBottom: space[16],
  },
  pairChrome: {
    borderRadius: radii.md,
    borderWidth: 1.5,
    borderColor: colors.fieldBorder,
    backgroundColor: 'rgba(0, 8, 20, 0.45)',
    overflow: 'hidden',
  },
  pairDivider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: colors.strokeStrong,
    marginHorizontal: space[14],
  },
  embeddedRow: {
    minHeight: space[52],
    paddingHorizontal: layout.fieldInputPaddingHorizontal,
    alignItems: 'center',
    flexDirection: 'row',
  },
  dateTimeRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: space[10],
    marginBottom: space[16],
  },
  dateCol: {
    flex: 1.35,
    minWidth: 0,
  },
  timeCol: {
    flex: 1,
    minWidth: 0,
    maxWidth: 148,
  },
  halfRow: {
    flexDirection: 'row',
    gap: space[10],
    alignItems: 'flex-start',
    marginBottom: space[16],
  },
  half: {
    flex: 1,
    minWidth: 0,
  },
  reconcileRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space[12],
    marginBottom: space[16],
  },
  reconcileLabel: {
    flex: 1,
    minWidth: 0,
  },
  reconcileValue: {
    minHeight: space[36],
    paddingHorizontal: space[14],
    borderRadius: radii.pill,
    borderWidth: 1.5,
    borderColor: colors.strokeStrong,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  reconcileText: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.body,
    color: colors.textPrimary,
  },
  linkedList: {
    gap: space[10],
  },
  linkedCard: {
    borderRadius: radii.md,
    borderWidth: 1.5,
    borderColor: colors.strokeStrong,
    backgroundColor: colors.surface,
    overflow: 'hidden',
  },
  linkedPressed: {
    opacity: 0.88,
  },
  linkedRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: space[10],
    paddingVertical: space[10],
    paddingRight: space[10],
    paddingLeft: space[10],
  },
  linkedStory: {
    flex: 1,
    minWidth: 0,
    borderLeftWidth: 3,
    paddingLeft: space[10],
    gap: space[4],
  },
  linkedKind: {
    fontFamily: fonts.extrabold,
    fontSize: fontSize['2xs'],
    textTransform: 'uppercase',
    letterSpacing: 0.45,
  },
  linkedMeta: {
    fontFamily: fonts.medium,
    fontSize: fontSize.sm,
    color: colors.textMuted,
  },
  linkedTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[4],
    minWidth: 0,
  },
  linkedGlyph: {
    fontSize: fontSize.lg,
    lineHeight: fontSize.lg + 2,
  },
  linkedTitle: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.body,
    color: colors.textPrimary,
    flexShrink: 1,
  },
  linkedNotes: {
    marginTop: space[2],
  },
  linkedAmountCol: {
    alignItems: 'flex-end',
    flexShrink: 0,
    minWidth: 72,
    maxWidth: '42%',
    paddingTop: space[2],
  },
  linkedAmount: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.md,
    textAlign: 'right',
  },
  linkBtn: {
    marginBottom: space[16],
  },
});
