import { Ionicons } from '@expo/vector-icons';
import { useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { AppPressable } from '@/ui/components/AppPressable';

import {
  formatAmountFieldDisplay,
  formatSignedMoneyMinor,
  parseAmountToMinor,
  type AmountDisplayFormat,
} from '@/domain/money';
import { AmountCalculator } from '@/ui/components/AmountCalculator';
import { FieldLabel } from '@/ui/components/FieldLabel';
import { fieldStyles } from '@/ui/components/fieldStyles';
import { colors, iconSize, space } from '@/ui/theme/tokens';

type AmountFieldProps = {
  label: string;
  value: string;
  /** Settings amount format — drives closed display + calculator chrome. */
  amountDisplayFormat: AmountDisplayFormat;
  currencySymbol?: string;
  hint?: string;
  required?: boolean;
  editable?: boolean;
  /** When true, omit bottom margin (row owns spacing). */
  compact?: boolean;
  /**
   * Shown when `value` is empty. Default `0.00` (required form amounts).
   * Filter min/max uses `Any`.
   */
  emptyDisplay?: string;
  /**
   * Calculator icon color (e.g. moneyFlow income/expense/transfer solid).
   * Defaults to primary blue on account / neutral forms.
   */
  accentColor?: string;
  /**
   * Closed amount colour. Empty stays muted. Used when the figure is a
   * signed balance (green plus, red minus).
   */
  valueColor?: string;
  /**
   * Closed display uses the same +/− and currency as a balance
   * (`+₹500.00`). The stored value stays the plain amount string.
   */
  signed?: boolean;
  onChangeValue: (next: string) => void;
  /**
   * Show a close-circle on the field (search-field chrome) that writes `''`.
   * Hidden while empty. Calculator stays the tap target for the amount.
   */
  clearable?: boolean;
  /**
   * Prefer this from forms that live under KeyboardAwareScrollView:
   * parent mounts a single AmountCalculator outside the scroll tree.
   * (Calculator also portals to app root; host-outside-scroll remains tidy.)
   */
  onRequestCalculator?: () => void;
};

/**
 * Amount display row — tap opens the calculator (PRD §9.2c).
 * Closed value always uses Settings amount format (Indian / Western / none).
 * No system decimal keyboard as primary entry.
 */
export function AmountField({
  label,
  value,
  amountDisplayFormat,
  currencySymbol = '₹',
  hint,
  required = false,
  editable = true,
  compact = false,
  emptyDisplay = '0.00',
  accentColor = colors.primaryInk,
  valueColor,
  signed = false,
  onChangeValue,
  clearable = false,
  onRequestCalculator,
}: AmountFieldProps) {
  const [calcOpen, setCalcOpen] = useState(false);
  const { text: display, empty } = useMemo(
    () =>
      formatAmountFieldDisplay(value, amountDisplayFormat, emptyDisplay),
    [value, amountDisplayFormat, emptyDisplay],
  );
  const signedText = useMemo(() => {
    if (!signed || empty) return null;
    try {
      return formatSignedMoneyMinor(
        parseAmountToMinor(value.trim(), amountDisplayFormat),
        currencySymbol,
        amountDisplayFormat,
      ).text;
    } catch {
      return null;
    }
  }, [signed, empty, value, currencySymbol, amountDisplayFormat]);
  const shown = signedText ?? display;
  const hostExternally = onRequestCalculator != null;

  function openCalculator() {
    if (!editable) return;
    if (onRequestCalculator) {
      onRequestCalculator();
      return;
    }
    setCalcOpen(true);
  }

  return (
    <View style={[fieldStyles.wrap, compact && fieldStyles.wrapDense]}>
      <FieldLabel label={label} hint={hint} required={required} />
      <View style={[fieldStyles.shell, !editable && fieldStyles.shellDisabled]}>
        <AppPressable
          accessibilityRole="button"
          accessibilityLabel={`${label}: ${signedText ?? `${currencySymbol}${display}`}. Open calculator`}
          accessibilityState={{ disabled: !editable }}
          disabled={!editable}
          onPress={openCalculator}
          style={styles.amountHit}
        >
          {signedText == null ? (
            <Text
              style={[
                fieldStyles.adornmentLeading,
                !empty && valueColor != null && { color: valueColor },
              ]}
            >
              {currencySymbol}
            </Text>
          ) : null}
          <Text
            style={[
              fieldStyles.valueTextFlex,
              empty ? fieldStyles.valueMuted : valueColor != null && { color: valueColor },
            ]}
            numberOfLines={1}
          >
            {shown}
          </Text>
          <Ionicons
            name="calculator-outline"
            size={iconSize.calculator}
            color={accentColor}
            accessibilityElementsHidden
            importantForAccessibility="no"
          />
        </AppPressable>
        {clearable && !empty && editable ? (
          <AppPressable
            accessibilityRole="button"
            accessibilityLabel={`Clear ${label}`}
            onPress={() => onChangeValue('')}
            hitSlop={8}
            style={styles.clearHit}
          >
            <Ionicons
              name="close-circle"
              size={iconSize.close}
              color={colors.textMuted}
            />
          </AppPressable>
        ) : null}
      </View>

      {/* Self-host when no form-level calculator; visible drives exit animation. */}
      {!hostExternally ? (
        <AmountCalculator
          visible={calcOpen}
          seedValue={value}
          amountDisplayFormat={amountDisplayFormat}
          currencySymbol={currencySymbol}
          onConfirm={(next) => {
            onChangeValue(next);
            setCalcOpen(false);
          }}
          onDiscard={() => setCalcOpen(false)}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  amountHit: {
    flex: 1,
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'center',
  },
  clearHit: {
    marginLeft: space[8],
    flexShrink: 0,
  },
});
