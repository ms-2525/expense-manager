/**
 * Removable active-filter pills under `/transactions/search` (browse + link).
 * One strip for both hosts — do not fork link-mode chrome.
 * Full label, one line; the row scrolls (`horizontalChipNoTruncate`).
 *
 * Android: bank/account emoji glyphs are taller than most master emoji and can
 * inflate a minHeight pill so `radii.pill` (9999) paints a thick/broken stroke.
 * Fixed height + half-height radius + clipped emoji box keeps borders clean.
 */

import { Ionicons } from '@expo/vector-icons';
import { Platform, ScrollView, StyleSheet, Text, View } from 'react-native';

import { AppPressable } from '@/ui/components/AppPressable';
import { horizontalChipNoTruncate } from '@/ui/components/horizontalChipNoTruncate';
import type { ActiveFilterChip } from '@/ui/presentation/transactionSearchLabels';
import { colors, fontSize, fonts, iconSize, space } from '@/ui/theme/tokens';

/** Keep in sync with padding math below — half = border radius. */
const CHIP_HEIGHT = 34;
const CHIP_RADIUS = CHIP_HEIGHT / 2;
const EMOJI_BOX = 18;

type TransactionSearchActiveChipStripProps = {
  chips: readonly ActiveFilterChip[];
  onRemove: (chip: ActiveFilterChip) => void;
};

export function TransactionSearchActiveChipStrip({
  chips,
  onRemove,
}: TransactionSearchActiveChipStripProps) {
  if (chips.length === 0) return null;

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={styles.row}
      style={styles.scroll}
    >
      {chips.map((chip) => (
        <View
          key={chip.key}
          style={[styles.chip, horizontalChipNoTruncate.chip]}
          collapsable={false}
        >
          {chip.emoji ? (
            <View style={styles.emojiBox} collapsable={false}>
              <Text style={styles.emoji} allowFontScaling={false}>
                {chip.emoji}
              </Text>
            </View>
          ) : null}
          <Text
            style={[styles.label, horizontalChipNoTruncate.label]}
            numberOfLines={1}
          >
            {chip.label}
          </Text>
          <AppPressable
            accessibilityRole="button"
            accessibilityLabel={`Remove ${chip.label}`}
            onPress={() => onRemove(chip)}
            hitSlop={6}
            style={styles.remove}
          >
            <Ionicons name="close" size={iconSize.close} color={colors.textSoft} />
          </AppPressable>
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: {
    flexGrow: 0,
    marginBottom: space[8],
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[8],
    // Room so 1px borders are not clipped by the horizontal ScrollView.
    paddingVertical: space[4],
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[6],
    height: CHIP_HEIGHT,
    paddingLeft: space[10],
    paddingRight: space[6],
    borderRadius: CHIP_RADIUS,
    backgroundColor: colors.primarySoft,
    borderWidth: 1,
    borderColor: colors.primaryBright,
    overflow: 'hidden',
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
  label: {
    fontFamily: fonts.medium,
    fontSize: fontSize.sm,
    lineHeight: fontSize.sm + 4,
    ...(Platform.OS === 'android'
      ? { includeFontPadding: false, textAlignVertical: 'center' as const }
      : null),
    color: colors.primaryBright,
  },
  remove: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: space[2],
    flexShrink: 0,
  },
});
