/**
 * Shared filter chips — outline when idle, solid fill when selected.
 * Sideways-scroll: full label (`horizontalChipNoTruncate`) — do not cap width.
 * Default is single-select via `selectedKey` (Home types, Cards hub, Recurring).
 * Per-chip `selected` allows several filled chips (SMS inbox cycling row).
 * Analysis scope chips (account / flow / category / periods) are multi-independent
 * sheet triggers in AnalysisChrome, not this strip.
 */

import { Ionicons } from '@expo/vector-icons';
import {
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type TextStyle,
  type ViewStyle,
} from 'react-native';
import { AppPressable } from '@/ui/components/AppPressable';
import { horizontalChipNoTruncate } from '@/ui/components/horizontalChipNoTruncate';

import {
  colors,
  fontSize,
  fonts,
  iconSize,
  radii,
  space,
} from '@/ui/theme/tokens';

export type FilterChipTone = 'blue' | 'green' | 'amber' | 'red' | 'purple';

export type FilterChipItem = {
  key: string;
  label: string;
  /** Optional count badge (omit for label-only chips). */
  count?: number;
  /** Leading master emoji (Budget category picker). */
  emoji?: string | null;
  /** Accent family; default blue. */
  tone?: FilterChipTone;
  accessibilityLabel?: string;
  /**
   * Independent on/off (SMS inbox cycling chips). When set, wins over
   * `selectedKey` so several chips can be filled at once.
   */
  selected?: boolean;
  /** Trailing X — nested hit, does not fire `onPress` (Budget Categories pill). */
  onClear?: () => void;
  clearAccessibilityLabel?: string;
};

/** Per-chip `selected` wins; otherwise compare `key` to the strip's single-select. */
export function isFilterChipSelected(
  chip: Pick<FilterChipItem, 'key' | 'selected'>,
  selectedKey?: string,
): boolean {
  return chip.selected ?? chip.key === selectedKey;
}

type FilterChipStripProps = {
  chips: readonly FilterChipItem[];
  /** Single-select key. Ignored for chips that set `selected`. */
  selectedKey?: string;
  onSelect: (key: string) => void;
  style?: StyleProp<ViewStyle>;
  /** Extra style on the horizontal content row. */
  contentContainerStyle?: StyleProp<ViewStyle>;
  /**
   * Sit in the remaining width of a row (e.g. Home **Accounts:** + chips).
   * Cards / Settings keep the default full-width strip.
   */
  fill?: boolean;
};

type ChipToneColors = {
  border: string;
  bg: string;
  label: string;
  countBg: string;
  countText: string;
  borderOn: string;
  bgOn: string;
  labelOn: string;
  countBgOn: string;
  countTextOn: string;
};

const TONES: Record<FilterChipTone, ChipToneColors> = {
  blue: {
    border: 'rgba(28, 108, 255, 0.4)',
    bg: 'transparent',
    label: colors.primaryBright,
    countBg: 'rgba(28, 108, 255, 0.14)',
    countText: colors.primaryBright,
    borderOn: colors.primaryBright,
    bgOn: 'rgba(28, 108, 255, 0.92)',
    labelOn: '#ffffff',
    countBgOn: 'rgba(255, 255, 255, 0.22)',
    countTextOn: '#ffffff',
  },
  green: {
    border: 'rgba(61, 222, 122, 0.4)',
    bg: 'transparent',
    label: colors.moneyPositive,
    countBg: 'rgba(61, 222, 122, 0.14)',
    countText: colors.moneyPositive,
    borderOn: colors.moneyPositive,
    bgOn: 'rgba(26, 150, 80, 0.95)',
    labelOn: '#ffffff',
    countBgOn: 'rgba(255, 255, 255, 0.22)',
    countTextOn: '#ffffff',
  },
  amber: {
    border: 'rgba(246, 128, 2, 0.45)',
    bg: 'transparent',
    label: colors.accentOrange,
    countBg: 'rgba(246, 128, 2, 0.14)',
    countText: colors.accentOrange,
    borderOn: colors.accentOrange,
    bgOn: 'rgba(200, 100, 0, 0.95)',
    labelOn: '#ffffff',
    countBgOn: 'rgba(255, 255, 255, 0.22)',
    countTextOn: '#ffffff',
  },
  red: {
    border: 'rgba(255, 122, 138, 0.45)',
    bg: 'transparent',
    label: colors.moneyNegative,
    countBg: 'rgba(255, 122, 138, 0.14)',
    countText: colors.moneyNegative,
    borderOn: colors.moneyNegative,
    bgOn: 'rgba(200, 60, 75, 0.95)',
    labelOn: '#ffffff',
    countBgOn: 'rgba(255, 255, 255, 0.22)',
    countTextOn: '#ffffff',
  },
  /** Intelligence — Cards Trackers cycle + other tracker chips. */
  purple: {
    border: 'rgba(192, 132, 252, 0.4)',
    bg: 'transparent',
    label: colors.accentPurple,
    countBg: colors.accentPurpleSoft,
    countText: colors.accentPurple,
    borderOn: colors.accentPurple,
    bgOn: colors.accentPurple,
    labelOn: colors.background,
    countBgOn: 'rgba(255, 255, 255, 0.22)',
    countTextOn: colors.background,
  },
};

const LABEL_SIZE = 14;
const COUNT_SIZE = 11;
const PAD_V = 6;
const PAD_H = 10;
const STRIP_GAP = 7;
const CHIP_GAP = 5;
const COUNT_MIN_W = 20;
const EMOJI_BOX = 18;

type FilterChipProps = {
  chip: FilterChipItem;
  selected: boolean;
  onPress: () => void;
  /** Extra type on the label. Omit for default FilterChip size. */
  labelStyle?: StyleProp<TextStyle>;
};

/** One FilterChipStrip chip — use this for a single cycling well, not a second kit. */
export function FilterChip({
  chip,
  selected,
  onPress,
  labelStyle,
}: FilterChipProps) {
  const tone = TONES[chip.tone ?? 'blue'];
  const a11y =
    chip.accessibilityLabel ??
    (chip.count != null ? `${chip.label}, ${chip.count}` : chip.label);
  const emoji = chip.emoji?.trim() ? chip.emoji : null;
  const labelColor = selected ? tone.labelOn : tone.label;
  return (
    <AppPressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      accessibilityLabel={a11y}
      onPress={onPress}
      style={({ pressed }) => [
        horizontalChipNoTruncate.chip,
        pressed && styles.pressed,
      ]}
    >
      <View
        style={[
          styles.chip,
          horizontalChipNoTruncate.chip,
          selected && styles.chipOn,
          {
            borderColor: selected ? tone.borderOn : tone.border,
            backgroundColor: selected ? tone.bgOn : tone.bg,
          },
        ]}
      >
        {emoji ? (
          <View style={styles.emojiBox} collapsable={false}>
            <Text style={styles.emoji} allowFontScaling={false}>
              {emoji}
            </Text>
          </View>
        ) : null}
        <Text
          style={[
            styles.label,
            horizontalChipNoTruncate.label,
            selected && styles.labelOn,
            labelStyle,
            { color: labelColor },
          ]}
          numberOfLines={1}
        >
          {chip.label}
        </Text>
        {chip.count != null ? (
          <View
            style={[
              styles.count,
              {
                backgroundColor: selected ? tone.countBgOn : tone.countBg,
              },
            ]}
          >
            <Text
              style={[
                styles.countText,
                {
                  color: selected ? tone.countTextOn : tone.countText,
                },
              ]}
            >
              {chip.count}
            </Text>
          </View>
        ) : null}
        {chip.onClear ? (
          <AppPressable
            accessibilityRole="button"
            accessibilityLabel={
              chip.clearAccessibilityLabel ?? `Clear ${chip.label}`
            }
            onPress={(e) => {
              e.stopPropagation();
              chip.onClear?.();
            }}
            hitSlop={6}
            style={styles.clearHit}
          >
            <Ionicons name="close" size={iconSize.close} color={labelColor} />
          </AppPressable>
        ) : null}
      </View>
    </AppPressable>
  );
}

export function FilterChipStrip({
  chips,
  selectedKey,
  onSelect,
  style,
  contentContainerStyle,
  fill = false,
}: FilterChipStripProps) {
  return (
    <View style={[styles.section, fill && styles.sectionFill, style]}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        nestedScrollEnabled
        keyboardShouldPersistTaps="handled"
        style={[styles.scroll, fill && styles.scrollFill]}
        contentContainerStyle={[styles.strip, contentContainerStyle]}
      >
        {chips.map((chip) => (
          <FilterChip
            key={chip.key}
            chip={chip}
            selected={isFilterChipSelected(chip, selectedKey)}
            onPress={() => onSelect(chip.key)}
          />
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    marginBottom: space[4],
  },
  sectionFill: {
    flex: 1,
    minWidth: 0,
    marginBottom: 0,
  },
  scroll: {
    flexGrow: 0,
    flexShrink: 0,
  },
  scrollFill: {
    flexShrink: 1,
    minWidth: 0,
  },
  strip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: STRIP_GAP,
    paddingVertical: space[2],
  },
  pressed: {
    opacity: 0.85,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: CHIP_GAP,
    paddingVertical: PAD_V,
    paddingHorizontal: PAD_H,
    borderRadius: radii.pill,
    borderWidth: 1,
  },
  emojiBox: {
    width: EMOJI_BOX,
    height: EMOJI_BOX,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    flexShrink: 0,
  },
  emoji: {
    fontSize: fontSize.sm,
    lineHeight: fontSize.sm + 2,
    textAlign: 'center',
    ...(Platform.OS === 'android' ? { includeFontPadding: false } : null),
  },
  clearHit: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: space[2],
    flexShrink: 0,
  },
  chipOn: {
    borderWidth: 2,
    paddingVertical: PAD_V - 1,
    paddingHorizontal: PAD_H - 1,
  },
  label: {
    fontFamily: fonts.semibold,
    fontSize: LABEL_SIZE,
  },
  labelOn: {
    fontFamily: fonts.bold,
  },
  count: {
    minWidth: COUNT_MIN_W,
    paddingHorizontal: 5,
    paddingVertical: 2,
    borderRadius: radii.pill,
    alignItems: 'center',
  },
  countText: {
    fontFamily: fonts.bold,
    fontSize: COUNT_SIZE,
    fontVariant: ['tabular-nums'],
  },
});
