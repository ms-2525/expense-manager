/**
 * Remarks / Notes field with optional past-note suggestions.
 * Single place for transaction + recurring forms (and read-only detail).
 *
 * Layout: one-line floor (same density as other form shells); grows with
 * content as the user types or when a long value is loaded — no fixed 4-line box.
 *
 * Suggestions: same account + category, same token search as Search, after 1 char.
 * Panel is **absolute on the well’s top edge** (`bottom: '100%'`) so it grows
 * **up** (in-flow above the well hid it under the keyboard). Best match is last
 * (nearest the field); weaker matches sit further up. Hidden until the user
 * edits remarks (type/delete); focus alone or a pre-filled edit form does not
 * open the list. Inner list is RNGH `ScrollView` (exclusive pan) so scrolling
 * the panel does not move the form — do **not** disable parent KeyboardAwareScroll
 * (`scrollEnabled={false}` also kills this nested list on Android). Pin the best
 * match to the well only until the user drags; do not `scrollToEnd` on every
 * content-size tick. Tick overlays the well (out of flow) so showing
 * suggestions cannot shrink the input (Android IME ghost keys) or grow the field.
 * Blur / pick also closes the list. Host `TransactionFieldGroup` must use
 * `remarksFieldGroupStyle` or Android clips the overlay to the group.
 *
 * Tap target: same as TextField — `View` shell, padding on the input so the
 * tap hits the native field and the keyboard stays up. Do **not** wrap the
 * notes TextInput in AppPressable / FORM_ACTION_PRESS_PROPS (GH Pressable
 * steals the tap on Android Fabric; the IME opens then collapses). Measure
 * layer keeps padding 0 so contentHeight is line height only.
 */

import { Ionicons } from '@expo/vector-icons';
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ComponentRef,
} from 'react';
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
import { ScrollView as SuggestionScrollView } from 'react-native-gesture-handler';

import {
  filterNoteSuggestions,
  noteSuggestionsForAboveInputPanel,
} from '@/domain/transactions';
import { AppPressable } from '@/ui/components/AppPressable';
import { useBufferedTextInput } from '@/ui/components/bufferedTextInput';
import { FieldLabel } from '@/ui/components/FieldLabel';
import {
  fieldStyles,
  fieldValueTypography,
} from '@/ui/components/fieldStyles';
import { useRemarkSuggestions } from '@/ui/hooks/useRemarkSuggestions';
import { colors, fonts, fontSize, iconSize, radii, space } from '@/ui/theme/tokens';

/** One line of Manrope input text — matches field value density. */
const LINE_HEIGHT = 22;
/** Content height for a single empty/short line. */
const MIN_CONTENT_HEIGHT = LINE_HEIGHT;
/** Default grow cap so the form cannot be pushed endlessly. */
const DEFAULT_MAX_LINES = 8;
/** ~3.5 two-line rows visible in the panel above the input; scroll for the rest. */
const SUGGESTION_PANEL_MAX_HEIGHT = 240;
/** Vertical pad on the notes input — same token as `fieldStyles.valueInput`. */
const INPUT_PAD_V = space[12];
/**
 * One-line well (and accept-tick) height. Padding lives on the input so the
 * tap hits the native field; the tick must not grow this floor.
 */
const ONE_LINE_WELL_HEIGHT = space[52];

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

  const [remarksEdited, setRemarksEdited] = useState(false);
  const [listDismissed, setListDismissed] = useState(false);
  const [contentHeight, setContentHeight] = useState(MIN_CONTENT_HEIGHT);
  const blurCloseTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const buffered = useBufferedTextInput(value, onChangeText);
  const suggestionListRef =
    useRef<ComponentRef<typeof SuggestionScrollView>>(null);
  /** Once the user drags this open list, stop snapping to the best-match end. */
  const userMovedListRef = useRef(false);

  const suggestions = useMemo(
    () =>
      suggestionsEnabled ? filterNoteSuggestions(value, pastNotes) : [],
    [suggestionsEnabled, value, pastNotes],
  );
  const panelSuggestions = useMemo(
    () => noteSuggestionsForAboveInputPanel(suggestions),
    [suggestions],
  );
  const suggestionKey = panelSuggestions.join('\u0001');
  const showList =
    panelSuggestions.length > 0 && remarksEdited && !listDismissed;
  const inputHeight = Math.max(
    contentHeight + 2 * INPUT_PAD_V,
    ONE_LINE_WELL_HEIGHT,
  );
  const atMax = contentHeight >= maxContentHeight - 0.5;

  const pinBestMatchToField = useCallback(() => {
    if (userMovedListRef.current) return;
    suggestionListRef.current?.scrollToEnd({ animated: false });
  }, []);

  // Best match is last (nearest the field). Pin after layout/content size so a
  // tall list does not show weaker rows against the well (scrollY starts at 0).
  // Re-pin only when the actual notes change — not on every parent re-render.
  useLayoutEffect(() => {
    if (!showList) {
      userMovedListRef.current = false;
      return;
    }
    userMovedListRef.current = false;
    pinBestMatchToField();
  }, [pinBestMatchToField, showList, suggestionKey]);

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
    setListDismissed(true);
  }

  function handleChange(next: string) {
    clearBlurTimer();
    setRemarksEdited(true);
    setListDismissed(false);
    buffered.onChangeText(next);
  }

  function handleBlur() {
    clearBlurTimer();
    blurCloseTimer.current = setTimeout(() => {
      setRemarksEdited(false);
      setListDismissed(false);
      blurCloseTimer.current = null;
    }, 180);
  }

  function handleFocus() {
    clearBlurTimer();
  }

  function acceptTyped() {
    hideList();
  }

  function pick(note: string) {
    hideList();
    buffered.applyExternalText(note);
  }

  function handleSuggestionDrag() {
    userMovedListRef.current = true;
  }

  return (
    <View
      style={[
        fieldStyles.wrap,
        showList ? styles.wrapRaised : null,
        containerStyle,
      ]}
    >
      <FieldLabel label={label} />
      <View style={styles.fieldStack} collapsable={false}>
        <View
          style={[
            fieldStyles.shell,
            styles.shell,
            // Detail uses editable={false} — keep full value color (no grey shell).
          ]}
        >
          <View style={styles.inputSlot}>
            <TextInput
              ref={buffered.inputRef}
              defaultValue={buffered.defaultValue}
              onChangeText={handleChange}
              onBlur={handleBlur}
              onFocus={handleFocus}
              onContentSizeChange={onContentSizeChange}
              placeholder={placeholder}
              placeholderTextColor={colors.textMuted}
              editable={editable}
              multiline
              blurOnSubmit={false}
              scrollEnabled={atMax}
              // Android: omit fixed numberOfLines so height is driven by style.
              style={[
                styles.input,
                { height: inputHeight },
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
              hitSlop={8}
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
        </View>
        {showList ? (
          <SuggestionScrollView
            ref={suggestionListRef}
            testID="remarks-suggestions"
            style={styles.dropdownScroll}
            keyboardShouldPersistTaps="handled"
            nestedScrollEnabled
            bounces={false}
            overScrollMode="never"
            showsVerticalScrollIndicator
            onScrollBeginDrag={handleSuggestionDrag}
            onContentSizeChange={pinBestMatchToField}
          >
            {panelSuggestions.map((s, index) => (
              <AppPressable
                key={s}
                accessibilityRole="button"
                accessibilityLabel={`Use note: ${s}`}
                onPressIn={clearBlurTimer}
                onPress={() => pick(s)}
                style={[
                  styles.row,
                  index === 0 ? styles.rowFirst : null,
                ]}
              >
                <Text style={styles.rowText} numberOfLines={2}>
                  {s}
                </Text>
              </AppPressable>
            ))}
          </SuggestionScrollView>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  /** Group zIndex lives on `remarksFieldGroupStyle`; this only unclips the wrap. */
  wrapRaised: {
    overflow: 'visible',
  },
  fieldStack: {
    position: 'relative',
    zIndex: 2,
    overflow: 'visible',
  },
  /**
   * Same one-line floor as other form shells (minHeight 52 from fieldStyles.shell).
   * Grows with the input; no fixed multi-line box. Padding is on the input
   * (TextField `valueInput`), not this shell — a Pressable wrap is not needed.
   * Tick is absolute so showing suggestions does not shrink the input (Android IME).
   */
  shell: {
    position: 'relative',
    alignItems: 'flex-start',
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
    margin: 0,
    paddingHorizontal: 0,
    paddingVertical: INPUT_PAD_V,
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
    paddingVertical: 0,
  },
  tickBtn: {
    position: 'absolute',
    right: 0,
    top: 0,
    height: ONE_LINE_WELL_HEIGHT,
    justifyContent: 'center',
    alignItems: 'center',
    flexShrink: 0,
    overflow: 'hidden',
  },
  /**
   * Bottom of the panel sits on the top of the value well; height follows
   * rows (up to max) so extra matches grow **up**, not down over the field.
   */
  dropdownScroll: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: '100%',
    maxHeight: SUGGESTION_PANEL_MAX_HEIGHT,
    marginBottom: space[6],
    zIndex: 10,
    elevation: 12,
    borderRadius: radii.md,
    backgroundColor: colors.surfaceHighlight,
    borderWidth: 1,
    borderColor: colors.fieldBorder,
  },
  row: {
    paddingVertical: space[12],
    paddingHorizontal: space[14],
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.strokeStrong,
  },
  rowFirst: {
    borderTopWidth: 0,
  },
  rowText: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.base,
    color: colors.textPrimary,
  },
});
