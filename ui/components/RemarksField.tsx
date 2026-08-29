/**
 * Remarks / Notes field with optional past-note suggestions.
 * Single place for transaction + recurring forms (and read-only detail).
 *
 * Layout: one-line floor (same density as other form shells); grows with
 * content as the user types or when a long value is loaded — no fixed 4-line box.
 *
 * Suggestions: same account + category, same token search as Search, after 1 char.
 * Tick inside the field keeps typed text and closes the list.
 * Blur / pick also closes the list.
 *
 * Tap target: the native multiline input is only the text line, so the well
 * is AppPressable + FORM_ACTION_PRESS_PROPS and focuses the input. Do not
 * unwrap back to View (padding / border / empty side would stop focusing).
 */

import { Ionicons } from '@expo/vector-icons';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  StyleSheet,
  Text,
  TextInput,
  View,
  type NativeSyntheticEvent,
  type StyleProp,
  type TextInputContentSizeChangeEventData,
  type TextStyle,
  type ViewStyle,
} from 'react-native';

import { filterNoteSuggestions } from '@/domain/transactions';
import {
  AppPressable,
  FORM_ACTION_PRESS_PROPS,
} from '@/ui/components/AppPressable';
import { FieldLabel } from '@/ui/components/FieldLabel';
import {
  fieldStyles,
  fieldValueTypography,
} from '@/ui/components/fieldStyles';
import { useFocusBelowInputScrollExtra } from '@/ui/components/KeyboardAwareScroll';
import { useRemarkSuggestions } from '@/ui/hooks/useRemarkSuggestions';
import { colors, fonts, fontSize, iconSize, radii, space } from '@/ui/theme/tokens';

/** One line of Manrope input text — matches field value density. */
const LINE_HEIGHT = 22;
/** Content height for a single empty/short line. */
const MIN_CONTENT_HEIGHT = LINE_HEIGHT;
/** Default grow cap so the form cannot be pushed endlessly. */
const DEFAULT_MAX_LINES = 8;

export type RemarksFieldProps = {
  label?: string;
  value: string;
  onChangeText: (text: string) => void;
  /** Required with categoryId for suggestions. */
  accountId?: string | null;
  categoryId?: string | null;
  placeholder?: string;
  editable?: boolean;
  /**
   * Max lines before the field scrolls instead of growing further.
   * Default 8. (Legacy `numberOfLines` still accepted as this cap.)
   */
  maxLines?: number;
  /** @deprecated Use `maxLines` — kept so existing call sites keep working. */
  numberOfLines?: number;
  style?: StyleProp<TextStyle>;
  containerStyle?: StyleProp<ViewStyle>;
};

export function RemarksField({
  label = 'Remarks',
  value,
  onChangeText,
  accountId = null,
  categoryId = null,
  placeholder = 'Notes…',
  editable = true,
  maxLines,
  numberOfLines,
  style,
  containerStyle,
}: RemarksFieldProps) {
  const lineCap = maxLines ?? numberOfLines ?? DEFAULT_MAX_LINES;
  const maxContentHeight = LINE_HEIGHT * Math.max(1, lineCap);

  const suggestionsEnabled = editable && !!accountId && !!categoryId;
  const pastNotes = useRemarkSuggestions(
    accountId,
    categoryId,
    suggestionsEnabled,
  );

  const [listHidden, setListHidden] = useState(false);
  const [contentHeight, setContentHeight] = useState(MIN_CONTENT_HEIGHT);
  const [focused, setFocused] = useState(false);
  const [dropdownHeight, setDropdownHeight] = useState(0);
  const blurCloseTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const inputRef = useRef<TextInput>(null);
  const setFocusBelowInputExtra = useFocusBelowInputScrollExtra();

  const suggestions = suggestionsEnabled
    ? filterNoteSuggestions(value, pastNotes, 1)
    : [];
  const showList = suggestions.length > 0 && !listHidden;
  const atMax = contentHeight >= maxContentHeight - 0.5;

  // Keep suggestion list above the soft keyboard (KeyboardAwareScroll offset).
  useEffect(() => {
    const extra =
      focused && showList && dropdownHeight > 0
        ? dropdownHeight + space[6]
        : 0;
    setFocusBelowInputExtra(extra);
  }, [dropdownHeight, focused, setFocusBelowInputExtra, showList]);

  useEffect(
    () => () => {
      setFocusBelowInputExtra(0);
    },
    [setFocusBelowInputExtra],
  );

  // Empty value collapses back to one line.
  useEffect(() => {
    if (!value.trim()) {
      setContentHeight(MIN_CONTENT_HEIGHT);
    }
  }, [value]);

  const applyContentHeight = useCallback(
    (next: number) => {
      if (!Number.isFinite(next) || next <= 0) return;
      const clamped = Math.min(
        maxContentHeight,
        Math.max(MIN_CONTENT_HEIGHT, Math.ceil(next)),
      );
      setContentHeight((prev) => (prev === clamped ? prev : clamped));
    },
    [maxContentHeight],
  );

  const onContentSizeChange = useCallback(
    (e: NativeSyntheticEvent<TextInputContentSizeChangeEventData>) => {
      applyContentHeight(e.nativeEvent.contentSize.height);
    },
    [applyContentHeight],
  );

  function clearBlurTimer() {
    if (blurCloseTimer.current) {
      clearTimeout(blurCloseTimer.current);
      blurCloseTimer.current = null;
    }
  }

  function hideList() {
    clearBlurTimer();
    setListHidden(true);
  }

  function handleChange(next: string) {
    clearBlurTimer();
    setListHidden(false);
    onChangeText(next);
  }

  function handleBlur() {
    clearBlurTimer();
    setFocused(false);
    setDropdownHeight(0);
    blurCloseTimer.current = setTimeout(() => {
      setListHidden(true);
      blurCloseTimer.current = null;
    }, 180);
  }

  function handleFocus() {
    clearBlurTimer();
    setFocused(true);
    if (suggestions.length > 0) setListHidden(false);
  }

  function focusInput() {
    if (!editable) return;
    inputRef.current?.focus();
  }

  function acceptTyped() {
    hideList();
  }

  function pick(note: string) {
    hideList();
    onChangeText(note);
  }

  return (
    <View style={[fieldStyles.wrap, containerStyle]}>
      <FieldLabel label={label} />
      <View style={styles.fieldStack}>
        <AppPressable
          accessible={false}
          {...FORM_ACTION_PRESS_PROPS}
          onPress={editable ? focusInput : undefined}
          style={[
            fieldStyles.shell,
            styles.shell,
            // Detail uses editable={false} — keep full value color (no grey shell).
          ]}
        >
          <View style={styles.inputSlot}>
            <TextInput
              ref={inputRef}
              value={value}
              onChangeText={handleChange}
              onBlur={handleBlur}
              onFocus={handleFocus}
              onContentSizeChange={onContentSizeChange}
              placeholder={placeholder}
              placeholderTextColor={colors.textMuted}
              editable={editable}
              multiline
              scrollEnabled={atMax}
              // Android: omit fixed numberOfLines so height is driven by style.
              style={[
                styles.input,
                { height: contentHeight },
                style,
              ]}
            />
            {/*
              Mirror the value at the input width so pre-filled / read-only remarks
              grow before the first keystroke (onContentSizeChange can lag on load).
            */}
            <Text
              accessibilityElementsHidden
              importantForAccessibility="no-hide-descendants"
              pointerEvents="none"
              style={[styles.input, styles.measureLayer]}
              onLayout={(e) => applyContentHeight(e.nativeEvent.layout.height)}
            >
              {value.length > 0 ? value : ' '}
            </Text>
          </View>
          {showList ? (
            <AppPressable
              accessibilityRole="button"
              accessibilityLabel="Keep typed notes and hide suggestions"
              onPressIn={clearBlurTimer}
              onPress={acceptTyped}
              style={styles.tickBtn}
            >
              <Ionicons
                name="checkmark-circle"
                size={iconSize.calculatorKey}
                color={colors.moneyPositive}
              />
            </AppPressable>
          ) : null}
        </AppPressable>
        {showList ? (
          <View
            style={styles.dropdown}
            onLayout={(e) => {
              const h = e.nativeEvent.layout.height;
              setDropdownHeight((prev) => (prev === h ? prev : h));
            }}
          >
            {suggestions.map((s) => (
              <AppPressable
                key={s}
                accessibilityRole="button"
                accessibilityLabel={`Use note: ${s}`}
                onPressIn={clearBlurTimer}
                onPress={() => pick(s)}
                style={styles.row}
              >
                <Text style={styles.rowText} numberOfLines={2}>
                  {s}
                </Text>
              </AppPressable>
            ))}
          </View>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  fieldStack: {
    position: 'relative',
    zIndex: 2,
  },
  /**
   * Same one-line floor as other form shells (minHeight 52 from fieldStyles.shell).
   * Grows with the input; no fixed multi-line box.
   */
  shell: {
    alignItems: 'flex-start',
    paddingVertical: space[12],
    height: undefined,
    maxHeight: undefined,
  },
  inputSlot: {
    flex: 1,
    minWidth: 0,
    position: 'relative',
  },
  input: {
    flexGrow: 1,
    flexShrink: 1,
    minWidth: 0,
    padding: 0,
    margin: 0,
    textAlignVertical: 'top',
    includeFontPadding: false,
    /** Same value chrome as Select/TextField (weight, size, color, letterSpacing). */
    ...fieldValueTypography,
    lineHeight: LINE_HEIGHT,
  },
  measureLayer: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    opacity: 0,
    height: undefined,
    maxHeight: undefined,
  },
  tickBtn: {
    marginLeft: space[8],
    marginTop: 0,
    padding: space[2],
  },
  dropdown: {
    marginTop: space[6],
    borderRadius: radii.md,
    backgroundColor: colors.surfaceHighlight,
    borderWidth: 1,
    borderColor: colors.fieldBorder,
    overflow: 'hidden',
  },
  row: {
    paddingVertical: space[12],
    paddingHorizontal: space[14],
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.strokeStrong,
  },
  rowText: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.base,
    color: colors.textPrimary,
  },
});
