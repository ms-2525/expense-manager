/**
 * Shared Settings UI for single-select display preferences
 * (date format / amount format / optional secondary section e.g. time).
 *
 * Layout: live preview + original grouped radio list (not card grid).
 */

import type { ReactNode } from 'react';
import {ScrollView, StyleSheet, Text, View } from 'react-native';
import { AppPressable } from '@/ui/components/AppPressable';
import { MotionView } from '@/ui/motion';

import {
  colors,
  fonts,
  fontSize,
  layout,
  radii,
  space,
  textStyles,
} from '@/ui/theme/tokens';

export type DisplayFormatOption = {
  id: string;
  title: string;
  sample: string;
};

export type DisplayFormatPickerProps = {
  intro: string;
  previewCaption?: string;
  previewValue: string;
  /**
   * Optional second preview line (e.g. time under date).
   * Always rendered on its own line — never shares a wrap with `previewValue`.
   */
  previewSecondary?: string;
  previewHint?: string;
  options: readonly DisplayFormatOption[];
  selectedId: string;
  onSelect: (id: string) => void;
  saving?: boolean;
  error?: string | null;
  /** Extra content inside the same ScrollView (e.g. time-format section). */
  children?: ReactNode;
};

export function DisplayFormatPicker({
  intro,
  previewCaption = 'Live preview',
  previewValue,
  previewSecondary,
  previewHint,
  options,
  selectedId,
  onSelect,
  saving = false,
  error = null,
  children,
}: DisplayFormatPickerProps) {
  return (
    <ScrollView
      contentContainerStyle={styles.scroll}
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
      removeClippedSubviews={false}
    >
      <View style={styles.previewCard}>
        <Text style={styles.previewCaption}>{previewCaption}</Text>
        <Text
          style={styles.previewValue}
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.7}
        >
          {previewValue}
        </Text>
        {previewSecondary ? (
          <Text
            style={styles.previewSecondary}
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.75}
          >
            {previewSecondary}
          </Text>
        ) : null}
        {previewHint ? (
          <Text style={styles.previewHint}>{previewHint}</Text>
        ) : null}
      </View>

      <Text style={styles.intro}>{intro}</Text>

      <View style={styles.group}>
        {options.map((opt, index) => {
          const selected = opt.id === selectedId;
          return (
            <View key={opt.id}>
              {index > 0 ? <View style={styles.divider} /> : null}
              <AppPressable
                accessibilityRole="radio"
                accessibilityState={{ selected, disabled: saving }}
                accessibilityLabel={`${opt.title}. ${opt.sample}`}
                disabled={saving}
                onPress={() => onSelect(opt.id)}
                style={({ pressed }) => pressed && styles.formatRowPressed}
              >
                <View
                  style={[
                    styles.formatRow,
                    selected && styles.formatRowSelected,
                  ]}
                >
                  <View style={styles.formatText}>
                    <Text style={styles.formatTitle}>{opt.title}</Text>
                    <Text style={styles.formatSample}>{opt.sample}</Text>
                  </View>
                  <View style={styles.radioSlot}>
                    <View
                      style={[styles.radio, selected && styles.radioSelected]}
                    >
                      {selected ? <View style={styles.radioDot} /> : null}
                    </View>
                  </View>
                </View>
              </AppPressable>
            </View>
          );
        })}
      </View>

      {children}

      {error ? (
        <MotionView>
          <Text style={styles.error}>{error}</Text>
        </MotionView>
      ) : null}
    </ScrollView>
  );
}

/** Secondary radio group for multi-section format screens (e.g. date + time). */
export function DisplayFormatSection({
  title,
  intro,
  options,
  selectedId,
  onSelect,
  saving = false,
}: {
  title: string;
  intro?: string;
  options: readonly DisplayFormatOption[];
  selectedId: string;
  onSelect: (id: string) => void;
  saving?: boolean;
}) {
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {intro ? <Text style={styles.intro}>{intro}</Text> : null}
      <View style={styles.group}>
        {options.map((opt, index) => {
          const selected = opt.id === selectedId;
          return (
            <View key={opt.id}>
              {index > 0 ? <View style={styles.divider} /> : null}
              <AppPressable
                accessibilityRole="radio"
                accessibilityState={{ selected, disabled: saving }}
                accessibilityLabel={`${opt.title}. ${opt.sample}`}
                disabled={saving}
                onPress={() => onSelect(opt.id)}
                style={({ pressed }) => pressed && styles.formatRowPressed}
              >
                <View
                  style={[
                    styles.formatRow,
                    selected && styles.formatRowSelected,
                  ]}
                >
                  <View style={styles.formatText}>
                    <Text style={styles.formatTitle}>{opt.title}</Text>
                    <Text style={styles.formatSample}>{opt.sample}</Text>
                  </View>
                  <View style={styles.radioSlot}>
                    <View
                      style={[styles.radio, selected && styles.radioSelected]}
                    >
                      {selected ? <View style={styles.radioDot} /> : null}
                    </View>
                  </View>
                </View>
              </AppPressable>
            </View>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  scroll: {
    paddingTop: space[16],
    paddingBottom: layout.screenBottomPadding,
  },
  section: {
    marginTop: space[24],
  },
  sectionTitle: {
    fontFamily: fonts.bold,
    fontSize: fontSize.lg,
    color: colors.textPrimary,
    marginBottom: space[8],
    marginHorizontal: space[4],
  },
  /** Display-section accent (orange) — matches Settings → Display group. */
  previewCard: {
    borderRadius: radii.card,
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.accentOrangeSoft,
    paddingVertical: space[20],
    paddingHorizontal: space[16],
    alignItems: 'center',
    gap: space[8],
    marginBottom: space[16],
  },
  previewCaption: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.sm,
    color: colors.accentOrange,
    letterSpacing: 0.3,
    textTransform: 'uppercase',
  },
  previewValue: {
    fontFamily: fonts.bold,
    fontSize: fontSize['5xl'],
    lineHeight: 34,
    color: colors.textPrimary,
    textAlign: 'center',
    letterSpacing: -0.4,
  },
  /** Time (or other secondary) — same size as primary; always its own line. */
  previewSecondary: {
    fontFamily: fonts.bold,
    fontSize: fontSize['5xl'],
    lineHeight: 34,
    color: colors.textPrimary,
    textAlign: 'center',
    letterSpacing: -0.4,
  },
  previewHint: {
    ...textStyles.subtext,
    textAlign: 'center',
    lineHeight: 18,
  },
  intro: {
    marginBottom: space[16],
    marginHorizontal: space[4],
    fontFamily: fonts.regular,
    fontSize: fontSize.md,
    lineHeight: space[20],
    color: colors.textMuted,
  },
  group: {
    borderRadius: radii.card,
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.strokeStrong,
    overflow: 'hidden',
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: colors.strokeStrong,
    alignSelf: 'stretch',
  },
  formatRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: space[16],
    paddingHorizontal: space[16],
    gap: space[12],
  },
  formatRowSelected: {
    backgroundColor: colors.accentOrangeSoft,
  },
  formatRowPressed: {
    opacity: 0.9,
  },
  formatText: {
    flex: 1,
    minWidth: 0,
    justifyContent: 'center',
  },
  /**
   * Primary line (e.g. DD-MM-YYYY): 3px larger than subtext sample (12 → 15).
   * See `textStyles.titleAboveSubtext` / `textStyles.subtext`.
   */
  formatTitle: {
    ...textStyles.titleAboveSubtext,
    fontFamily: fonts.bold,
    lineHeight: 20,
  },
  formatSample: {
    ...textStyles.subtext,
    marginTop: space[4],
    lineHeight: 18,
  },
  radioSlot: {
    width: space[32],
    flexShrink: 0,
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
  },
  radio: {
    width: space[22],
    height: space[22],
    borderRadius: radii.pill,
    borderWidth: 1.5,
    borderColor: colors.strokeStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioSelected: {
    borderColor: colors.accentOrange,
  },
  radioDot: {
    width: space[10],
    height: space[10],
    borderRadius: radii.pill,
    backgroundColor: colors.accentOrange,
  },
  error: {
    marginTop: space[16],
    marginHorizontal: space[4],
    fontFamily: fonts.medium,
    fontSize: fontSize.sm,
    color: colors.moneyNegative,
  },
});
