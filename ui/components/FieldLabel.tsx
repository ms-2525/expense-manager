import { Ionicons } from '@expo/vector-icons';
import { type ComponentProps, type ReactNode } from 'react';
import {StyleSheet, Text, View } from 'react-native';
import { AppPressable } from '@/ui/components/AppPressable';

import { colors, fonts, fontSize, iconSize, space } from '@/ui/theme/tokens';

type IoniconName = ComponentProps<typeof Ionicons>['name'];

type FieldLabelProps = {
  label: string;
  /**
   * Optional second name after a middle-dot, e.g. label=`Category` pairLabel=`Subcategory`
   * → `CATEGORY * · SUBCATEGORY`. The required mark stays on `label` only.
   */
  pairLabel?: string;
  /**
   * Shown in brackets after the field name, e.g. (optional) or
   * (Cashback Amt: +₹50.00). May be a string or nested Text (e.g. bold day count).
   */
  hint?: ReactNode;
  /** Optional color for the full hint including brackets. */
  hintColor?: string;
  /**
   * When true, prefix a middle-dot before the brackets (title color, not hint color):
   * `LABEL • (Cashback Amt: +₹50.00)`.
   */
  hintBullet?: boolean;
  /** Shows a red * after the primary label (before pairLabel / hint). */
  required?: boolean;
  /**
   * Optional label color override (default muted). e.g. white when a
   * related control is on (Reconciled checked).
   */
  color?: string;
  /**
   * Optional settings gear on the title line (master pickers on transaction form).
   * Does not affect title→control gap (`marginBottom` on this row only).
   */
  onGearPress?: () => void;
  gearAccessibilityLabel?: string;
  /**
   * Optional leading title action **immediately left of** the gear
   * (cashback rates report is the first consumer). Same 32×32 hit as the gear.
   */
  onLeadingPress?: () => void;
  leadingIcon?: IoniconName;
  leadingAccessibilityLabel?: string;
};

/**
 * Field title with optional required mark, bullet, and helper in brackets.
 * Name stays uppercase; helper stays normal case for readability.
 *
 * Single source for form field titles:
 * - type → `fontSize.fieldLabel`
 * - gap under the title (to the control) → `marginBottom` on this row only
 *
 * Do not add parent `gap` / extra margin between a `FieldLabel` and its field —
 * wrap label + control so only this margin defines the spacing.
 */
export function FieldLabel({
  label,
  pairLabel,
  hint,
  hintColor,
  hintBullet = false,
  required = false,
  color,
  onGearPress,
  gearAccessibilityLabel,
  onLeadingPress,
  leadingIcon,
  leadingAccessibilityLabel,
}: FieldLabelProps) {
  return (
    <View style={styles.row}>
      <View style={styles.titleBlock}>
        <Text style={[styles.label, color != null && { color }]}>{label}</Text>
        {required ? (
          <Text
            style={styles.required}
            accessibilityLabel="required"
          >
            *
          </Text>
        ) : null}
        {pairLabel ? (
          <>
            <Text style={styles.pairDot}> · </Text>
            <Text style={styles.label}>{pairLabel}</Text>
          </>
        ) : null}
        {hint ? (
          <>
            {hintBullet ? (
              <Text style={styles.hintBullet}> • </Text>
            ) : (
              <Text style={styles.hintSpacer}> </Text>
            )}
            <Text style={[styles.hint, hintColor ? { color: hintColor } : null]}>
              ({hint})
            </Text>
          </>
        ) : null}
      </View>
      {onLeadingPress || onGearPress ? (
        <View style={styles.trailingActions}>
          {onLeadingPress ? (
            <AppPressable
              accessibilityRole="button"
              accessibilityLabel={leadingAccessibilityLabel ?? label}
              onPress={onLeadingPress}
              hitSlop={10}
              style={styles.gearBtn}
            >
              <Ionicons
                name={leadingIcon ?? 'pricetag-outline'}
                size={iconSize.chevron}
                color={colors.textMuted}
              />
            </AppPressable>
          ) : null}
          {onGearPress ? (
            <AppPressable
              accessibilityRole="button"
              accessibilityLabel={
                gearAccessibilityLabel ??
                `Manage ${pairLabel ? `${label} ${pairLabel}` : label}`
              }
              onPress={onGearPress}
              hitSlop={10}
              style={styles.gearBtn}
            >
              <Ionicons
                name="settings-outline"
                size={iconSize.chevron}
                color={colors.textMuted}
              />
            </AppPressable>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    flexWrap: 'nowrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space[8],
    /** Label → control gap (was space[6]; half for denser forms). */
    marginBottom: space[3],
  },
  titleBlock: {
    flex: 1,
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'baseline',
    minWidth: 0,
  },
  label: {
    fontFamily: fonts.bold,
    fontSize: fontSize.fieldLabel,
    letterSpacing: 0.6,
    textTransform: 'uppercase',
    color: colors.textMuted,
  },
  /** Middle-dot between pair names — same color as the title. */
  pairDot: {
    fontFamily: fonts.bold,
    fontSize: fontSize.fieldLabel,
    letterSpacing: 0.6,
    color: colors.textMuted,
  },
  required: {
    fontFamily: fonts.bold,
    fontSize: fontSize.fieldLabel,
    color: colors.moneyNegative,
    marginLeft: 2,
  },
  /** Middle-dot before brackets — title color (not muted hint gray). */
  hintBullet: {
    fontFamily: fonts.bold,
    fontSize: fontSize.fieldLabel,
    letterSpacing: 0.6,
    color: colors.textMuted,
  },
  hintSpacer: {
    fontSize: fontSize.sm,
  },
  hint: {
    fontFamily: fonts.regular,
    fontSize: fontSize.sm,
    color: colors.textSecondary,
    letterSpacing: 0,
    textTransform: 'none',
  },
  trailingActions: {
    flexDirection: 'row',
    flexWrap: 'nowrap',
    alignItems: 'center',
  },
  gearBtn: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: -space[4],
    marginBottom: -space[4],
  },
});
