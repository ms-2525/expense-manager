import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import {Text,
  View,
} from 'react-native';
import { AppPressable } from '@/ui/components/AppPressable';

import { type AmountDisplayFormat } from '@/domain/money';
import { AmountCalculator } from '@/ui/components/AmountCalculator';
import { FieldLabel } from '@/ui/components/FieldLabel';
import { fieldStyles } from '@/ui/components/fieldStyles';
import { colors, iconSize } from '@/ui/theme/tokens';

type AmountFieldProps = {
  label: string;
  value: string;
  amountDisplayFormat: AmountDisplayFormat;
  currencySymbol?: string;
  hint?: string;
  required?: boolean;
  editable?: boolean;
  /**
   * Calculator icon color (e.g. moneyFlow income/expense/transfer solid).
   * Defaults to primary blue on account / neutral forms.
   */
  accentColor?: string;
  onChangeValue: (next: string) => void;
  /**
   * Prefer this from forms that live under KeyboardAwareScrollView:
   * parent mounts a single AmountCalculator outside the scroll tree.
   * (Calculator also portals to app root; host-outside-scroll remains tidy.)
   */
  onRequestCalculator?: () => void;
};

/**
 * Amount display row — tap opens the calculator (PRD §9.2c).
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
  accentColor = colors.primaryBright,
  onChangeValue,
  onRequestCalculator,
}: AmountFieldProps) {
  const [calcOpen, setCalcOpen] = useState(false);
  // All amount formats use two decimals; third preset only drops comma grouping.
  const display = value.trim() ? value : '0.00';
  const empty = !value.trim();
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
    <View style={fieldStyles.wrap}>
      <FieldLabel label={label} hint={hint} required={required} />
      <AppPressable
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${currencySymbol}${display}. Open calculator`}
        accessibilityState={{ disabled: !editable }}
        disabled={!editable}
        onPress={openCalculator}
        style={[fieldStyles.shell, !editable && fieldStyles.shellDisabled]}
      >
        <Text style={fieldStyles.adornmentLeading}>{currencySymbol}</Text>
        <Text
          style={[fieldStyles.valueTextFlex, empty && fieldStyles.valueMuted]}
          numberOfLines={1}
        >
          {display}
        </Text>
        <Ionicons
          name="calculator-outline"
          size={iconSize.calculator}
          color={accentColor}
          accessibilityElementsHidden
          importantForAccessibility="no"
        />
      </AppPressable>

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
