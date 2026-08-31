/**
 * Presentational chrome shared by TransactionForm + TransactionDetailView.
 * Option A layout only — no domain / save logic.
 */

import { Ionicons } from '@expo/vector-icons';
import { type ReactNode } from 'react';
import {
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type TextStyle,
  type ViewStyle,
} from 'react-native';

import { AppPressable } from '@/ui/components/AppPressable';
import { ClosedAffordanceField } from '@/ui/components/ClosedAffordanceField';
import { FieldAffordanceWell } from '@/ui/components/FieldAffordanceWell';
import { FieldLabel } from '@/ui/components/FieldLabel';
import { pickerSheetStyles } from '@/ui/components/pickerSheetStyles';
import { transactionFormLayoutStyles as styles } from '@/ui/components/transactionFormLayoutStyles';
import { colors, fonts, fontSize, iconSize, space } from '@/ui/theme/tokens';

export function TransactionFieldGroup({
  children,
  style,
}: {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  return <View style={[styles.group, style]}>{children}</View>;
}

/** Pass as `style` on the Remarks `TransactionFieldGroup` (suggestion overlay). */
export const remarksFieldGroupStyle = styles.remarksFieldGroup;

export function TransactionTypeHeaderWash({ tint }: { tint: string }) {
  return (
    <View style={styles.headerWashRoot}>
      <View style={styles.headerWashBase} />
      <View style={[styles.headerWashTint, { backgroundColor: tint }]} />
    </View>
  );
}

function HeroCell({
  label,
  labelHint,
  required,
  children,
  style,
  lastCol,
  lastRow,
  accessibilityLabel,
  onPress,
  onGearPress,
  gearAccessibilityLabel,
}: {
  label: string;
  /** FieldLabel bracket hint — e.g. relative days from today on Date. */
  labelHint?: ReactNode;
  required?: boolean;
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  lastCol?: boolean;
  lastRow?: boolean;
  accessibilityLabel?: string;
  onPress?: () => void;
  onGearPress?: () => void;
  gearAccessibilityLabel?: string;
}) {
  return (
    <View
      style={[
        styles.cell,
        !lastCol && styles.cellBorderRight,
        !lastRow && styles.cellBorderBottom,
        style,
      ]}
    >
      {/* Title row above hit layer so gear stays tappable. */}
      <View style={styles.heroTitleRow} pointerEvents="box-none">
        <View style={styles.heroTitleLabel} pointerEvents="none">
          <FieldLabel
            label={label}
            required={required}
            hint={labelHint}
            hintBullet={labelHint != null}
            hintColor={labelHint != null ? colors.accentPurple : undefined}
          />
        </View>
        {onGearPress ? (
          <AppPressable
            accessibilityRole="button"
            accessibilityLabel={gearAccessibilityLabel ?? `Manage ${label}`}
            onPress={onGearPress}
            hitSlop={8}
            style={styles.heroGearHit}
          >
            <Ionicons
              name="settings-outline"
              size={iconSize.chevron}
              color={colors.textMuted}
            />
          </AppPressable>
        ) : null}
      </View>
      <View pointerEvents="none">{children}</View>
      {onPress ? (
        <AppPressable
          accessibilityRole="button"
          accessibilityLabel={accessibilityLabel ?? label}
          onPress={onPress}
          style={styles.heroHit}
        />
      ) : null}
    </View>
  );
}

function HeroIconValue({
  emoji,
  value,
  valueStyle,
  dropdown = false,
}: {
  emoji?: string | null;
  value: string;
  valueStyle?: StyleProp<TextStyle>;
  dropdown?: boolean;
}) {
  const glyph = emoji?.trim() ? emoji.trim() : null;
  const empty = !value.trim();
  return (
    <View style={styles.iconValueRow}>
      <View style={styles.iconValueMiddle}>
        {glyph ? <Text style={styles.valueEmoji}>{glyph}</Text> : null}
        <Text
          style={[
            styles.valueFlex,
            valueStyle,
            empty && styles.valueMuted,
          ]}
        >
          {/* No numberOfLines — one line when short, wrap + grow when long. */}
          {empty ? '—' : value}
        </Text>
      </View>
      {dropdown ? (
        <Ionicons
          name="chevron-down"
          size={iconSize.chevron}
          color={colors.textMuted}
          style={styles.rowChevron}
        />
      ) : null}
    </View>
  );
}

/** Account / From / To value + optional right-aligned running balance. */
function HeroAccountValueWithBalance({
  emoji,
  value,
  dropdown,
  runningBalanceLabel,
}: {
  emoji?: string | null;
  value: string;
  dropdown?: boolean;
  runningBalanceLabel?: string | null;
}) {
  const balanceCaption = runningBalanceLabel?.trim() || null;
  return (
    <View style={styles.accountValueWithBalance}>
      <View style={styles.accountValueMain}>
        <HeroIconValue
          emoji={emoji}
          value={value}
          dropdown={dropdown}
          valueStyle={styles.heroValue}
        />
      </View>
      {balanceCaption ? (
        <Text
          style={styles.accountRunningBalance}
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.7}
          accessibilityLabel={`Balance after ${balanceCaption}`}
        >
          {balanceCaption}
        </Text>
      ) : null}
    </View>
  );
}

export type TransactionFormHeroProps = {
  borderColor: string;
  softWash: string;
  accentSolid: string;
  amountDisplay: string;
  amountEmpty: boolean;
  currencySymbol: string;
  /**
   * Amount figure colour (e.g. refund expense green). Defaults to type accent.
   * Calculator icon still uses accentSolid.
   */
  amountColor?: string;
  dateLabel: string;
  /** FieldLabel bracket on Date — e.g. relative days from today. */
  dateLabelHint?: ReactNode;
  /** Closed field title for the date cell (default "Date"). Recurring uses "Start". */
  dateFieldLabel?: string;
  timeLabel?: string;
  /**
   * When true, hide the Time half of the date row (recurring templates — start date only).
   */
  hideTime?: boolean;
  accountLabel: string;
  accountEmoji?: string | null;
  /** Transfer only — show To account row even when empty. */
  showTransferTo?: boolean;
  transferToLabel?: string;
  transferToEmoji?: string | null;
  /** Account / From running-balance caption, e.g. "(₹1,234.00)". */
  runningBalanceLabel?: string | null;
  /** Transfer To running-balance caption. */
  transferToRunningBalanceLabel?: string | null;
  /** Chevrons + editable press targets. */
  editable?: boolean;
  onAmountPress?: () => void;
  onDatePress?: () => void;
  onTimePress?: () => void;
  onAccountPress?: () => void;
  onTransferToPress?: () => void;
  onAccountGearPress?: () => void;
};

/**
 * Spreadsheet hero: Amount · Date|Time · Account (+ From/To account on transfer).
 * Presses open the same tools as the body fields (calculator / sheets).
 * Recurring templates: `hideTime` + `dateFieldLabel="Start"` for start-date-only.
 */
export function TransactionFormHero({
  borderColor,
  softWash,
  accentSolid,
  amountDisplay,
  amountEmpty,
  currencySymbol,
  amountColor,
  dateLabel,
  dateLabelHint,
  dateFieldLabel = 'Date',
  timeLabel = '',
  hideTime = false,
  accountLabel,
  accountEmoji,
  showTransferTo = false,
  transferToLabel = '',
  transferToEmoji = null,
  runningBalanceLabel = null,
  transferToRunningBalanceLabel = null,
  editable = true,
  onAmountPress,
  onDatePress,
  onTimePress,
  onAccountPress,
  onTransferToPress,
  onAccountGearPress,
}: TransactionFormHeroProps) {
  // Keep "₹-629.00" readable: sign stays on the number, not after the symbol.
  const amountText = amountEmpty
    ? `${currencySymbol}0`
    : amountDisplay.startsWith('-')
      ? `-${currencySymbol}${amountDisplay.slice(1)}`
      : `${currencySymbol}${amountDisplay}`;
  const figureColor = amountColor ?? accentSolid;
  // Transfer: pair labels From account · To account (income/expense stay Account).
  const fromAccountFieldLabel = showTransferTo ? 'From account' : 'Account';
  const fromBalanceCaption = runningBalanceLabel?.trim() || null;
  const toBalanceCaption = transferToRunningBalanceLabel?.trim() || null;
  const accountA11y = fromBalanceCaption
    ? `${fromAccountFieldLabel} ${accountLabel}. Balance after ${fromBalanceCaption}`
    : `${fromAccountFieldLabel} ${accountLabel}`;
  const transferToA11y = toBalanceCaption
    ? `To account ${transferToLabel || 'none'}. Balance after ${toBalanceCaption}`
    : `To account ${transferToLabel || 'none'}`;

  return (
    <View style={[styles.hero, { borderColor }]}>
      <View
        pointerEvents="none"
        style={[styles.heroWash, { backgroundColor: softWash }]}
      />

      <View style={[styles.cell, styles.cellBorderBottom, styles.amountCell]}>
        <View pointerEvents="none" style={styles.amountRowInner}>
          <Text style={styles.amountLabel}>AMOUNT</Text>
          <Text style={styles.amountRequired} accessibilityLabel="required">
            *
          </Text>
          <Text
            style={[
              styles.amountText,
              { color: figureColor },
              amountEmpty && styles.amountEmpty,
            ]}
            numberOfLines={1}
          >
            {amountText}
          </Text>
          <Ionicons
            name="calculator-outline"
            size={iconSize.calculator}
            color={accentSolid}
            accessibilityElementsHidden
            importantForAccessibility="no"
          />
        </View>
        {editable && onAmountPress ? (
          <AppPressable
            accessibilityRole="button"
            accessibilityLabel={`Amount ${amountText}. Open calculator`}
            onPress={onAmountPress}
            style={styles.heroHit}
          />
        ) : null}
      </View>

      <View style={styles.tableRow}>
        <HeroCell
          label={dateFieldLabel}
          labelHint={dateLabelHint}
          required
          style={hideTime ? styles.dateCellFull : styles.dateCell}
          lastCol={hideTime}
          lastRow={false}
          accessibilityLabel={`${dateFieldLabel} ${dateLabel}`}
          onPress={editable ? onDatePress : undefined}
        >
          <View style={styles.whenRow}>
            <Ionicons
              name="calendar-outline"
              size={iconSize.calendar}
              color={accentSolid}
            />
            <Text style={styles.whenText}>{dateLabel}</Text>
          </View>
        </HeroCell>
        {hideTime ? null : (
          <HeroCell
            label="Time"
            style={styles.timeCell}
            lastCol
            lastRow={false}
            accessibilityLabel={`Time ${timeLabel || 'none'}`}
            onPress={editable ? onTimePress : undefined}
          >
            <View style={styles.whenRow}>
              <Ionicons
                name="time-outline"
                size={iconSize.calendar}
                color={accentSolid}
              />
              <Text style={styles.whenText}>{timeLabel || '—'}</Text>
            </View>
          </HeroCell>
        )}
      </View>

      <HeroCell
        label={fromAccountFieldLabel}
        required
        lastCol
        lastRow={!showTransferTo}
        accessibilityLabel={accountA11y}
        onPress={editable ? onAccountPress : undefined}
        onGearPress={editable ? onAccountGearPress : undefined}
        gearAccessibilityLabel="Manage accounts"
      >
        <HeroAccountValueWithBalance
          emoji={accountEmoji}
          value={accountLabel}
          dropdown={editable}
          runningBalanceLabel={fromBalanceCaption}
        />
      </HeroCell>

      {showTransferTo ? (
        <HeroCell
          label="To account"
          required
          lastCol
          lastRow
          accessibilityLabel={transferToA11y}
          onPress={editable ? onTransferToPress : undefined}
        >
          <HeroAccountValueWithBalance
            emoji={transferToEmoji}
            value={transferToLabel}
            dropdown={editable}
            runningBalanceLabel={toBalanceCaption}
          />
        </HeroCell>
      ) : null}
    </View>
  );
}

export function TransactionReconciledRow({
  value,
  readOnly,
  onChange,
}: {
  value: boolean;
  readOnly?: boolean;
  onChange: (next: boolean) => void;
}) {
  return (
    <View style={styles.reconcileRow}>
      <View style={styles.reconcileTitle}>
        <FieldLabel
          label="Reconciled"
          /** Bold is FieldLabel default; white when checked. */
          color={value ? colors.textPrimary : undefined}
        />
      </View>
      <AppPressable
        accessibilityRole="checkbox"
        accessibilityState={{ checked: value, disabled: !!readOnly }}
        disabled={readOnly}
        onPress={() => onChange(!value)}
        style={styles.checkboxHit}
        hitSlop={8}
      >
        <View style={[styles.checkbox, value && styles.checkboxOn]}>
          {value ? (
            <Ionicons name="checkmark" size={iconSize.chevron} color={colors.textPrimary} />
          ) : null}
        </View>
      </AppPressable>
    </View>
  );
}

export function TransactionSmsBlock({
  body,
  showRemove,
  onRemove,
}: {
  body: string;
  showRemove?: boolean;
  onRemove?: () => void;
}) {
  return (
    <View style={styles.fieldBlock}>
      <FieldLabel label="SMS" />
      <View style={[styles.fieldWell, styles.smsWell]}>
        <Text style={styles.smsBody}>{body}</Text>
        {showRemove && onRemove ? (
          <AppPressable
            onPress={onRemove}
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
    </View>
  );
}

/**
 * Add-mode empty link — same file-picker chrome as Attach (icon well + value).
 */
export function TransactionLinkCta({
  onPress,
  disabled,
}: {
  onPress: () => void;
  disabled?: boolean;
}) {
  return (
    <View style={styles.fieldBlock}>
      <FieldLabel label="Link to another transaction" />
      <ClosedAffordanceField
        accessibilityLabel="Link transaction"
        disabled={disabled}
        onPress={onPress}
      >
        <FieldAffordanceWell icon="link-outline" side="left" />
        <View style={pickerSheetStyles.closedValue}>
          <Text style={pickerSheetStyles.closedValueText} numberOfLines={1}>
            Link transaction
          </Text>
        </View>
      </ClosedAffordanceField>
    </View>
  );
}
