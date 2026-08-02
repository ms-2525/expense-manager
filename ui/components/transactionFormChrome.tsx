/**
 * Presentational chrome shared by TransactionForm + TransactionDetailView.
 * Option A layout only — no domain / save logic.
 */

import { Ionicons } from '@expo/vector-icons';
import { type ReactNode } from 'react';
import { Text, View, type StyleProp, type TextStyle, type ViewStyle } from 'react-native';

import { AppPressable } from '@/ui/components/AppPressable';
import { FieldLabel } from '@/ui/components/FieldLabel';
import { transactionFormLayoutStyles as styles } from '@/ui/components/transactionFormLayoutStyles';
import { colors, iconSize } from '@/ui/theme/tokens';

export function TransactionFieldGroup({ children }: { children: ReactNode }) {
  return <View style={styles.group}>{children}</View>;
}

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
          <FieldLabel label={label} required={required} />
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
              size={18}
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
          {empty ? '—' : value}
        </Text>
      </View>
      {dropdown ? (
        <Ionicons
          name="chevron-down"
          size={18}
          color={colors.textMuted}
          style={styles.rowChevron}
        />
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
  dateLabel: string;
  timeLabel: string;
  accountLabel: string;
  accountEmoji?: string | null;
  /** Transfer only — show To account row even when empty. */
  showTransferTo?: boolean;
  transferToLabel?: string;
  transferToEmoji?: string | null;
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
 * Spreadsheet hero: Amount · Date|Time · Account (+ To on transfer).
 * Presses open the same tools as the body fields (calculator / sheets).
 */
export function TransactionFormHero({
  borderColor,
  softWash,
  accentSolid,
  amountDisplay,
  amountEmpty,
  currencySymbol,
  dateLabel,
  timeLabel,
  accountLabel,
  accountEmoji,
  showTransferTo = false,
  transferToLabel = '',
  transferToEmoji = null,
  editable = true,
  onAmountPress,
  onDatePress,
  onTimePress,
  onAccountPress,
  onTransferToPress,
  onAccountGearPress,
}: TransactionFormHeroProps) {
  const amountText = amountEmpty
    ? `${currencySymbol}0`
    : `${currencySymbol}${amountDisplay}`;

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
              { color: accentSolid },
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
          label="Date"
          required
          style={styles.dateCell}
          lastCol={false}
          lastRow={false}
          accessibilityLabel={`Date ${dateLabel}`}
          onPress={editable ? onDatePress : undefined}
        >
          <View style={styles.whenRow}>
            <Ionicons
              name="calendar-outline"
              size={iconSize.calendar}
              color={accentSolid}
            />
            <Text style={styles.whenText} numberOfLines={1}>
              {dateLabel}
            </Text>
          </View>
        </HeroCell>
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
            <Text style={styles.whenText} numberOfLines={1}>
              {timeLabel || '—'}
            </Text>
          </View>
        </HeroCell>
      </View>

      <HeroCell
        label="Account"
        required
        lastCol
        lastRow={!showTransferTo}
        accessibilityLabel={`Account ${accountLabel}`}
        onPress={editable ? onAccountPress : undefined}
        onGearPress={editable ? onAccountGearPress : undefined}
        gearAccessibilityLabel="Manage accounts"
      >
        <HeroIconValue
          emoji={accountEmoji}
          value={accountLabel}
          dropdown={editable}
          valueStyle={styles.heroValue}
        />
      </HeroCell>

      {showTransferTo ? (
        <HeroCell
          label="To account"
          required
          lastCol
          lastRow
          accessibilityLabel={`To account ${transferToLabel || 'none'}`}
          onPress={editable ? onTransferToPress : undefined}
        >
          <HeroIconValue
            emoji={transferToEmoji}
            value={transferToLabel}
            dropdown={editable}
            valueStyle={styles.heroValue}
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
        <FieldLabel label="Reconciled" />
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
            <Ionicons name="checkmark" size={16} color={colors.textPrimary} />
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
      <AppPressable
        accessibilityRole="button"
        accessibilityLabel="Link transaction"
        accessibilityState={{ disabled: !!disabled }}
        disabled={disabled}
        onPress={onPress}
        style={({ pressed }) => [
          styles.linkTxnBtn,
          pressed && !disabled && styles.linkTxnBtnPressed,
          disabled && { opacity: 0.45 },
        ]}
      >
        <Ionicons name="link-outline" size={18} color={colors.primaryBright} />
        <Text style={styles.linkTxnBtnLabel}>Link transaction</Text>
      </AppPressable>
    </View>
  );
}
