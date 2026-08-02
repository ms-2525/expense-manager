import { useEffect, useRef, useState } from 'react';
import {
  StyleSheet,
  Text,
  TextInput,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

import { AppPressable } from '@/ui/components/AppPressable';
import { useSuppressPreKeyboardFocusScroll } from '@/ui/components/KeyboardAwareScroll';
import { smsHelperText } from '@/ui/sms/smsHelperStyles';
import { SmsTitleWithCount } from '@/ui/sms/SmsTitleWithCount';
import {
  colors,
  fonts,
  fontSize,
  radii,
  space,
} from '@/ui/theme/tokens';

export type SmsKeywordChipVariant =
  | 'expense'
  | 'income'
  | 'skip'
  | 'currency'
  | 'neutral';

/**
 * Chip fills — prototype sms-helper palette.
 * Soft fills are a bit stronger than bare moneyFlow.* so pills read on navy.
 * Exported so read-only date-format chips share the same currency look.
 */
export const smsKeywordChipPalette = {
  expense: {
    borderColor: 'rgba(255, 122, 138, 0.45)',
    backgroundColor: 'rgba(255, 122, 138, 0.16)',
    textColor: '#ffb0ba',
    xColor: '#ffb0ba',
  },
  income: {
    borderColor: 'rgba(61, 222, 122, 0.45)',
    backgroundColor: 'rgba(61, 222, 122, 0.16)',
    textColor: '#9af0c0',
    xColor: '#9af0c0',
  },
  skip: {
    borderColor: 'rgba(127, 139, 164, 0.45)',
    backgroundColor: 'rgba(127, 139, 164, 0.12)',
    textColor: colors.textMuted,
    xColor: colors.textMuted,
  },
  currency: {
    borderColor: 'rgba(28, 108, 255, 0.4)',
    backgroundColor: 'rgba(28, 108, 255, 0.14)',
    textColor: colors.primaryBright,
    xColor: colors.primaryBright,
  },
  /** Account keywords — grey pill (prototype bare `.chip`). */
  neutral: {
    borderColor: colors.strokeStrong,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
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

type SmsSectionAddButtonProps = {
  onPress: () => void;
  accessibilityLabel: string;
};

export function SmsSectionAddButton({
  onPress,
  accessibilityLabel,
}: SmsSectionAddButtonProps) {
  return (
    <AppPressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      style={({ pressed }) => [styles.addBtnHit, pressed && styles.addBtnPressed]}
    >
      <View style={styles.addBtn}>
        <Text style={styles.addBtnGlyph}>+</Text>
      </View>
    </AppPressable>
  );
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

type SmsInlineKeywordAddProps = {
  value: string;
  onChangeText: (text: string) => void;
  onSubmit: () => void;
  onBlur?: () => void;
  placeholder?: string;
};

export function SmsInlineKeywordAdd({
  value,
  onChangeText,
  onSubmit,
  onBlur,
  placeholder = 'Add keyword',
}: SmsInlineKeywordAddProps) {
  const inputRef = useRef<TextInput>(null);
  const suppressPreKeyboardFocusScroll = useSuppressPreKeyboardFocusScroll();

  // Lock scroll before focus so Android does not jump once, then again when the
  // keyboard opens — KeyboardAwareScroll scrolls once on keyboardDidShow.
  useEffect(() => {
    const release = suppressPreKeyboardFocusScroll();
    const frame = requestAnimationFrame(() => {
      inputRef.current?.focus();
    });
    return () => {
      cancelAnimationFrame(frame);
      release();
    };
  }, [suppressPreKeyboardFocusScroll]);

  return (
    <TextInput
      ref={inputRef}
      value={value}
      onChangeText={onChangeText}
      placeholder={placeholder}
      placeholderTextColor={colors.textMuted}
      returnKeyType="done"
      onSubmitEditing={onSubmit}
      onBlur={onBlur}
      style={styles.inlineInput}
      accessibilityLabel="New keyword"
    />
  );
}

type SmsKeywordSectionHeaderProps = {
  title: string;
  count: number;
  onAdd: () => void;
  addAccessibilityLabel: string;
  onReset?: () => void;
  resetAccessibilityLabel?: string;
  resetDisabled?: boolean;
};

export function SmsKeywordSectionHeader({
  title,
  count,
  onAdd,
  addAccessibilityLabel,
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
      <SmsSectionAddButton
        onPress={onAdd}
        accessibilityLabel={addAccessibilityLabel}
      />
    </View>
  );
}

export function useInlineKeywordAdd(onAdd: (keyword: string) => void) {
  const [adding, setAdding] = useState(false);
  const [draft, setDraft] = useState('');

  function startAdding() {
    setAdding(true);
  }

  function cancelAdding() {
    setAdding(false);
    setDraft('');
  }

  function submit() {
    const trimmed = draft.trim();
    if (!trimmed) {
      cancelAdding();
      return;
    }
    onAdd(trimmed);
    setDraft('');
    setAdding(false);
  }

  return {
    adding,
    draft,
    setDraft,
    startAdding,
    cancelAdding,
    submit,
  };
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
    backgroundColor: 'rgba(0, 0, 0, 0.22)',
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
  addBtn: {
    width: 28,
    height: 28,
    borderRadius: 9,
    borderWidth: 1,
    borderColor: 'rgba(28, 108, 255, 0.45)',
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addBtnPressed: {
    opacity: 0.85,
  },
  addBtnGlyph: {
    fontFamily: fonts.bold,
    fontSize: fontSize.lg,
    lineHeight: fontSize.lg + 2,
    color: colors.primaryBright,
    marginTop: -1,
    includeFontPadding: false,
  },
  /**
   * Reset-to-defaults — same footprint as `+`, white outline (not orange).
   * Distinct from primary-blue add so the two actions read clearly side by side.
   */
  resetBtn: {
    width: 28,
    height: 28,
    borderRadius: 9,
    borderWidth: 1.5,
    borderColor: 'rgba(255, 255, 255, 0.72)',
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  resetBtnDisabled: {
    opacity: 0.42,
  },
  resetBtnViewDisabled: {
    borderColor: 'rgba(255, 255, 255, 0.28)',
    backgroundColor: 'rgba(255, 255, 255, 0.03)',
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
  inlineInput: {
    minWidth: 120,
    flexGrow: 1,
    flexShrink: 1,
    alignSelf: 'stretch',
    fontFamily: fonts.medium,
    fontSize: fontSize.sm,
    color: colors.textPrimary,
    paddingVertical: space[6],
    paddingHorizontal: space[10],
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.fieldBorder,
    backgroundColor: 'rgba(0, 8, 20, 0.45)',
  },
});
