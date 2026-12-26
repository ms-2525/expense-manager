/**
 * App-wide emoji icon picker (accounts + masters).
 * Type/paste · clear · 28 quick picks. List-row preview lives on the name field.
 */

import { memo, useCallback, useRef } from 'react';
import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, Text, TextInput, View } from 'react-native';
import { AppPressable } from '@/ui/components/AppPressable';

import { useBufferedTextInput } from '@/ui/components/bufferedTextInput';
import { FieldLabel } from '@/ui/components/FieldLabel';
import { fieldInputPaddingX, fieldStyles } from '@/ui/components/fieldStyles';
import {
  emojiGlyphTextStyle,
  LeadingEmoji,
} from '@/ui/components/LeadingEmoji';
import { isLetterOrNumberIcon } from '@/ui/emoji/letterIcon';
import { normalizeMasterEmoji } from '@/ui/emoji/masterEmoji';
import { useMasterEmojiPicker } from '@/ui/emoji/useMasterEmojiPicker';
import { colors, fonts, fontSize, iconSize, radii, space } from '@/ui/theme/tokens';

export type EmojiIconFieldProps = {
  /** Stored emoji string, or empty when none. */
  value: string;
  /** Always receives a single emoji or '' after clear. */
  onChange: (emoji: string) => void;
  editable?: boolean;
  /** Hide the “Icon (any emoji)” label when parent already labels the section. */
  showLabel?: boolean;
  /**
   * Left preview well. Default false — name fields own the list-row preview.
   * Pass true only if a standalone icon control needs an in-field well.
   */
  showPreviewWell?: boolean;
};

/**
 * Commit path used for type/paste, picker, and clear — one normalizer.
 */
function commitEmoji(raw: string | null | undefined): string {
  return normalizeMasterEmoji(raw) ?? '';
}

export function EmojiIconField({
  value,
  onChange,
  editable = true,
  showLabel = true,
  showPreviewWell = false,
}: EmojiIconFieldProps) {
  // Controlled display is always the normalized single grapheme.
  const emoji = commitEmoji(value);
  const applyExternalRef = useRef<(text: string) => void>(() => {});
  const normalizingRef = useRef(false);
  const buffered = useBufferedTextInput(emoji, (raw) => {
    const next = commitEmoji(raw);
    if (next !== raw && !normalizingRef.current) {
      // Normalize in the native field too without controlling it through React.
      normalizingRef.current = true;
      applyExternalRef.current(next);
      normalizingRef.current = false;
      return;
    }
    onChange(next);
  });
  applyExternalRef.current = buffered.applyExternalText;
  const applyExternalText = buffered.applyExternalText;
  const pickEmoji = useCallback(
    (pick: string) => {
      applyExternalText(commitEmoji(pick));
    },
    [applyExternalText],
  );
  const clearEmoji = useCallback(() => {
    applyExternalText('');
  }, [applyExternalText]);
  const hasEmoji = emoji.length > 0;
  const monogram = hasEmoji && isLetterOrNumberIcon(emoji);
  // Live 28-slot MRU list (bumped only after a successful form save).
  const pickerEmojis = useMasterEmojiPicker();

  return (
    <View style={styles.wrap}>
      {showLabel ? <FieldLabel label="Icon" hint="any emoji" /> : null}

      {/* Control + picker share gap; label→field gap is only FieldLabel’s margin. */}
      <View style={styles.controlBlock}>
        <View style={[fieldStyles.shell, styles.fieldShell, !showPreviewWell && styles.fieldWithoutWell]}>
          {showPreviewWell ? (
            <View style={styles.well}>
              {hasEmoji ? (
                monogram ? (
                  <LeadingEmoji emoji={emoji} />
                ) : (
                  <Text style={styles.wellText}>{emoji}</Text>
                )
              ) : (
                <Text style={styles.wellEmpty}>—</Text>
              )}
            </View>
          ) : null}

          <TextInput
            ref={buffered.inputRef}
            defaultValue={buffered.defaultValue}
            onChangeText={buffered.onChangeText}
            placeholder="Type or paste e.g. 🏦"
            placeholderTextColor={colors.textMuted}
            editable={editable}
            // Empty: room for one multi-unit emoji. Once set: lock to that
            // character’s length so a second key never registers.
            maxLength={hasEmoji ? emoji.length : 8}
            autoCapitalize="none"
            autoCorrect={false}
            style={[
            fieldStyles.affordanceInput,
            styles.inputHeight,
            !showPreviewWell && styles.inputWithoutWell,
          ]}
            accessibilityLabel="Icon emoji"
          />

          {hasEmoji ? (
            <AppPressable
              accessibilityRole="button"
              accessibilityLabel="Remove icon"
              onPress={clearEmoji}
              disabled={!editable}
              hitSlop={6}
              style={({ pressed }) => [
                styles.clearBtn,
                pressed && styles.clearBtnPressed,
                !editable && styles.clearBtnDisabled,
              ]}
            >
              <View style={styles.clearIconBox}>
                <Ionicons name="close" size={iconSize.close} color={colors.moneyNegative} />
              </View>
            </AppPressable>
          ) : null}
        </View>

        <Text style={styles.pickerCaption}>Quick picks</Text>
        <EmojiQuickPicks
          emojis={pickerEmojis}
          selected={emoji}
          editable={editable}
          onPick={pickEmoji}
        />
      </View>
    </View>
  );
}

/** Memoized grid so typing does not re-render 28 quick-pick cells. */
const EmojiQuickPicks = memo(function EmojiQuickPicks({
  emojis,
  selected,
  editable,
  onPick,
}: {
  emojis: string[];
  selected: string;
  editable: boolean;
  onPick: (emoji: string) => void;
}) {
  return (
    <View style={styles.picker}>
      {emojis.map((pick) => {
        const isSelected = selected === pick;
        return (
          <AppPressable
            key={pick}
            accessibilityRole="button"
            accessibilityLabel={`Choose ${pick}`}
            accessibilityState={{ selected: isSelected }}
            disabled={!editable}
            onPress={() => onPick(pick)}
            style={[styles.pickCell, isSelected && styles.pickCellSelected]}
          >
            <Text style={styles.pickEmoji}>{pick}</Text>
          </AppPressable>
        );
      })}
    </View>
  );
});

const styles = StyleSheet.create({
  wrap: {
    marginBottom: space[8],
  },
  controlBlock: {
    gap: space[8],
  },
  fieldShell: {
    height: space[52],
    minHeight: space[52],
    paddingHorizontal: 0,
    paddingRight: space[8],
    overflow: 'hidden',
  },
  /** No well: normal TextField-style left inset only (52px well not reserved). */
  fieldWithoutWell: {
    paddingLeft: fieldInputPaddingX,
  },
  well: {
    width: space[52],
    height: space[52],
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primarySoft,
    borderRightWidth: 3,
    borderRightColor: colors.primaryInk,
  },
  wellText: {
    ...emojiGlyphTextStyle,
    textAlign: 'center',
  },
  wellEmpty: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.lg,
    color: colors.textMuted,
    lineHeight: fontSize['2xl'],
  },
  inputHeight: {
    height: space[52],
  },
  /** No well: text starts at field left inset only. */
  inputWithoutWell: {
    paddingLeft: 0,
    paddingRight: fieldInputPaddingX,
  },
  /**
   * Floating × chip — 36px tall inside 52px field → 8px gap top & bottom.
   * Field paddingRight is also 8px → same gap on the right.
   */
  clearBtn: {
    width: space[36],
    height: space[36],
    borderRadius: radii.sm,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.dangerSoft,
  },
  clearIconBox: {
    width: 22,
    height: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  clearBtnPressed: {
    opacity: 0.75,
  },
  clearBtnDisabled: {
    opacity: 0.4,
  },
  pickerCaption: {
    fontFamily: fonts.regular,
    fontSize: fontSize.sm,
    color: colors.textMuted,
    marginTop: space[2],
    textAlign: 'center',
  },
  picker: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: space[6],
    width: '100%',
  },
  pickCell: {
    // Room for fontSize.emoji + padding.
    width: space[44],
    height: space[44],
    borderRadius: radii.sm,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surfaceHighlight,
    borderWidth: 1,
    borderColor: colors.strokeStrong,
  },
  pickCellSelected: {
    borderColor: colors.primaryInk,
    backgroundColor: colors.primarySoft,
  },
  pickEmoji: {
    ...emojiGlyphTextStyle,
    textAlign: 'center',
  },
});
