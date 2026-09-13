import {
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

import { AppPressable } from '@/ui/components/AppPressable';
import { smsHelperText } from '@/ui/sms/smsHelperStyles';
import { SmsTitleWithCount } from '@/ui/sms/SmsTitleWithCount';
import {
  colors,
  fonts,
  fontSize,
  moneyFlow,
  radii,
  space,
} from '@/ui/theme/tokens';

export type SmsKeywordChipVariant =
  | 'expense'
  | 'income'
  | 'skip'
  | 'currency'
  | 'date'
  | 'neutral';

/**
 * Chip fills — same money / action hues as the rest of the app.
 * `date` is the ledger-dates purple (`accentPurple`, same as
 * `RelativeDayHint`) for the read-only date-format examples.
 */
export const smsKeywordChipPalette = {
  expense: {
    borderColor: moneyFlow.expense.border,
    backgroundColor: moneyFlow.expense.soft,
    textColor: colors.moneyNegative,
    xColor: colors.moneyNegative,
  },
  income: {
    borderColor: moneyFlow.income.border,
    backgroundColor: moneyFlow.income.soft,
    textColor: colors.moneyPositive,
    xColor: colors.moneyPositive,
  },
  skip: {
    borderColor: colors.slateA45,
    backgroundColor: colors.slateA12,
    textColor: colors.textMuted,
    xColor: colors.textMuted,
  },
  currency: {
    borderColor: colors.primaryA40,
    backgroundColor: colors.primaryA14,
    textColor: colors.primaryInk,
    xColor: colors.primaryInk,
  },
  /** Date-format examples — ledger-dates purple, not currency blue. */
  date: {
    borderColor: colors.purpleA40,
    backgroundColor: colors.accentPurpleSoft,
    textColor: colors.accentPurple,
    xColor: colors.accentPurple,
  },
  /** Account keywords — grey pill (prototype bare `.chip`). */
  neutral: {
    borderColor: colors.strokeStrong,
    backgroundColor: colors.whiteA08,
    textColor: colors.textSoft,
    xColor: colors.textSoft,
  },
} as const satisfies Record<
  SmsKeywordChipVariant,
  {
    borderColor: string;
    backgroundColor: string;
    textColor: string;
    xColor: string;
  }
>;

/**
 * Dashed + Add keyword row tint for one section — same wash/border/label
 * hues as that section's chips (expense red, income green, …).
 */
export function smsKeywordAddAccent(variant: SmsKeywordChipVariant) {
  const palette = smsKeywordChipPalette[variant];
  return {
    borderColor: palette.borderColor,
    backgroundColor: palette.backgroundColor,
    textColor: palette.textColor,
  };
}

type SmsKeywordChipProps = {
  label: string;
  variant?: SmsKeywordChipVariant;
  onRemove: () => void;
};

/**
 * Removable keyword pill.
 *
 * Chrome lives on an inner `View` (not the Pressable). Putting flexDirection /
 * border / background on Pressable alone was breaking Android layout: labels
 * and × wrapped onto separate rows and pills disappeared.
 */
export function SmsKeywordChip({
  label,
  variant = 'neutral',
  onRemove,
}: SmsKeywordChipProps) {
  const palette = smsKeywordChipPalette[variant];

  return (
    <AppPressable
      onPress={onRemove}
      accessibilityRole="button"
      accessibilityLabel={`Remove keyword ${label}`}
      style={({ pressed }) => [styles.chipHit, pressed && styles.chipPressed]}
    >
      <View
        style={[
          styles.chip,
          {
            borderColor: palette.borderColor,
            backgroundColor: palette.backgroundColor,
          },
        ]}
      >
        <Text
          style={[styles.chipText, { color: palette.textColor }]}
          numberOfLines={1}
        >
          {label}
        </Text>
        <Text style={[styles.chipX, { color: palette.xColor }]}>×</Text>
      </View>
    </AppPressable>
  );
}

/** Read-only pill (date format examples) — same chrome as keyword chips. */
export function SmsStaticChip({
  label,
  variant = 'currency',
}: {
  label: string;
  variant?: SmsKeywordChipVariant;
}) {
  const palette = smsKeywordChipPalette[variant];
  return (
    <View
      style={[
        styles.chip,
        styles.staticChip,
        {
          borderColor: palette.borderColor,
          backgroundColor: palette.backgroundColor,
        },
      ]}
      accessibilityLabel={label}
    >
      <Text
        style={[styles.chipText, { color: palette.textColor }]}
        numberOfLines={1}
      >
        {label}
      </Text>
    </View>
  );
}

type SmsKeywordChipWellProps = {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
};

export function SmsKeywordChipWell({ children, style }: SmsKeywordChipWellProps) {
  return <View style={[styles.well, style]}>{children}</View>;
}

type SmsSectionResetButtonProps = {
  onPress: () => void;
  accessibilityLabel: string;
  disabled?: boolean;
};

export function SmsSectionResetButton({
  onPress,
  accessibilityLabel,
  disabled = false,
}: SmsSectionResetButtonProps) {
  return (
    <AppPressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled }}
      style={({ pressed }) => [
        styles.addBtnHit,
        disabled && styles.resetBtnDisabled,
        pressed && !disabled && styles.addBtnPressed,
      ]}
    >
      <View style={[styles.resetBtn, disabled && styles.resetBtnViewDisabled]}>
        <Text
          style={[
            styles.resetBtnGlyph,
            disabled && styles.resetBtnGlyphDisabled,
          ]}
        >
          ↻
        </Text>
      </View>
    </AppPressable>
  );
}

type SmsKeywordSectionHeaderProps = {
  title: string;
  count: number;
  onReset?: () => void;
  resetAccessibilityLabel?: string;
  resetDisabled?: boolean;
};

export function SmsKeywordSectionHeader({
  title,
  count,
  onReset,
  resetAccessibilityLabel,
  resetDisabled = false,
}: SmsKeywordSectionHeaderProps) {
  return (
    <View style={styles.header}>
      <SmsTitleWithCount
        title={title}
        count={count}
        style={styles.headerTitle}
      />
      {onReset ? (
        <SmsSectionResetButton
          onPress={onReset}
          accessibilityLabel={
            resetAccessibilityLabel ?? `Reset ${title} to defaults`
          }
          disabled={resetDisabled}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  well: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'flex-start',
    alignContent: 'flex-start',
    gap: space[6],
    paddingHorizontal: space[10],
    paddingTop: space[10],
    paddingBottom: space[8],
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.strokeStrong,
    backgroundColor: colors.veilA22,
    minHeight: 44,
  },
  /** Hit target only — no layout chrome (avoids Android Pressable flex bugs). */
  chipHit: {
    // Shrink-wrap to pill; required so wrap well places chips side-by-side.
    alignSelf: 'flex-start',
    maxWidth: '100%',
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'nowrap',
    gap: space[4],
    borderRadius: radii.pill,
    borderWidth: 1,
    paddingLeft: space[10],
    paddingRight: space[8],
    paddingVertical: space[6],
    maxWidth: '100%',
  },
  chipPressed: {
    opacity: 0.8,
  },
  chipText: {
    ...smsHelperText.chip,
    flexShrink: 1,
  },
  chipX: {
    fontFamily: fonts.bold,
    fontSize: fontSize.sm,
    lineHeight: fontSize.sm + 2,
    opacity: 0.7,
    flexShrink: 0,
    marginLeft: 1,
  },
  addBtnHit: {
    flexShrink: 0,
  },
  addBtnPressed: {
    opacity: 0.85,
  },
  /**
   * Reset-to-defaults — white outline (not orange).
   */
  resetBtn: {
    width: 28,
    height: 28,
    borderRadius: radii.sm,
    borderWidth: 1.5,
    borderColor: colors.whiteA72,
    backgroundColor: colors.whiteA05,
    alignItems: 'center',
    justifyContent: 'center',
  },
  resetBtnDisabled: {
    opacity: 0.42,
  },
  resetBtnViewDisabled: {
    borderColor: colors.whiteA28,
    backgroundColor: colors.whiteA05,
  },
  resetBtnGlyph: {
    fontFamily: fonts.bold,
    fontSize: fontSize.md,
    lineHeight: fontSize.md + 2,
    color: colors.textPrimary,
    includeFontPadding: false,
    marginTop: -1,
  },
  resetBtnGlyphDisabled: {
    color: colors.textMuted,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[8],
    marginBottom: space[4],
  },
  headerTitle: {
    flex: 1,
    minWidth: 0,
  },
  staticChip: {
    alignSelf: 'flex-start',
    paddingRight: space[10],
  },
});
