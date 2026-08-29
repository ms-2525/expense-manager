/**
 * Shared CenteredOverlay picker list chrome (SelectField, MultiSelectPillRow, …).
 * Single source for sheet title, search, option rows, and Cancel/Apply/Done footer.
 */

import { Ionicons } from '@expo/vector-icons';
import {
  Children,
  cloneElement,
  isValidElement,
  type ReactElement,
  type ReactNode,
} from 'react';
import {
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { AppPressable } from '@/ui/components/AppPressable';

import { colors, fonts, fontSize, iconSize, layout, radii, space } from '@/ui/theme/tokens';

/**
 * Option-row budget for list maxHeight (pad + label + selected border + margin).
 * 56 clips on Android (font padding + 1.5 selected border) — do not drop back.
 */
export const SELECT_SHEET_ROW_HEIGHT = 60;

/** Extra on ≤6-option lists so the last row cannot clip. Required for the 3-row type sheet. */
export const SELECT_SHEET_SHORT_LIST_FIT_SLACK = 12;

const SELECT_SHEET_SHORT_LIST_MAX_COUNT = 6;
const SELECT_SHEET_SHORT_LIST_MIN_HEIGHT = 160;
/** Short lists stay compact; long lists expand toward most of the screen. */
const SELECT_SHEET_SHORT_LIST_CAP = 360;
/** Fraction of window height long pickers may use for the option list. */
const SELECT_SHEET_LONG_LIST_FRACTION = 0.72;

/**
 * Dynamic maxHeight for centered picker option lists.
 * Few options → short cap (sheet stays compact). Many options → taller list so
 * more rows fit on one screen before scrolling (account / category pickers).
 */
export function selectSheetListMaxHeight(
  optionCount: number,
  windowHeight: number,
): number {
  const count = Math.max(optionCount, 0);
  const short = count <= SELECT_SHEET_SHORT_LIST_MAX_COUNT;
  const contentH =
    Math.max(count, 1) * SELECT_SHEET_ROW_HEIGHT +
    (short ? SELECT_SHEET_SHORT_LIST_FIT_SLACK : 0);
  const longCap = Math.max(
    SELECT_SHEET_SHORT_LIST_CAP,
    Math.round(windowHeight * SELECT_SHEET_LONG_LIST_FRACTION),
  );
  if (short) {
    return Math.min(
      SELECT_SHEET_SHORT_LIST_CAP,
      Math.max(contentH, SELECT_SHEET_SHORT_LIST_MIN_HEIGHT),
    );
  }
  return Math.min(Math.max(contentH, SELECT_SHEET_SHORT_LIST_CAP), longCap);
}

export const selectSheetStyles = StyleSheet.create({
  /**
   * CenteredOverlay `bodyStyle` when the whole card is one outer ScrollView
   * (period pickers, analysis filters, short lists). Horizontal pad is fine
   * here — the indicator tracks the ScrollView edge, not the padded content.
   */
  sheet: {
    paddingTop: space[16],
    paddingBottom: space[16],
    paddingHorizontal: layout.screenHorizontalPadding,
  },
  sheetTitle: {
    fontFamily: fonts.bold,
    fontSize: fontSize.xl,
    color: colors.textPrimary,
    marginBottom: space[12],
  },
  /** Title + optional Manage gear (open picker sheet). */
  sheetTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space[8],
    marginBottom: space[12],
  },
  /** Tags sheet: tighter gap before the hint line. */
  sheetTitleRowWithHint: {
    marginBottom: space[4],
  },
  sheetTitleText: {
    flex: 1,
    fontFamily: fonts.bold,
    fontSize: fontSize.xl,
    color: colors.textPrimary,
    minWidth: 0,
  },
  sheetTitleGearBtn: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sheetHint: {
    fontFamily: fonts.regular,
    fontSize: fontSize.sm,
    color: colors.textSoft,
    marginBottom: space[12],
  },
  /**
   * Nested option-list ScrollView inside a horizontally padded overlay body
   * (SelectField category/account/… pickers).
   *
   * Bleed to the card edges so the scrollbar sits flush on the right, then
   * re-apply the same horizontal inset on `contentContainerStyle` so rows
   * keep the same visual padding as the title/search above.
   */
  sheetListBleed: {
    marginHorizontal: -layout.screenHorizontalPadding,
  },
  /** Pair with `sheetListBleed` on nested option lists. */
  sheetListContent: {
    paddingHorizontal: layout.screenHorizontalPadding,
  },
  /** Default; prefer `selectSheetListMaxHeight` at the call site when option count varies. */
  sheetList: {
    maxHeight: SELECT_SHEET_SHORT_LIST_CAP,
  },
  sheetRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space[10],
    paddingVertical: space[14],
    paddingHorizontal: space[12],
    borderRadius: radii.md,
    marginBottom: space[4],
    borderWidth: 1,
    borderColor: colors.strokeStrong,
  },
  sheetRowSelected: {
    backgroundColor: colors.primaryA32,
    borderWidth: 1.5,
    borderColor: colors.primaryInk,
  },
  sheetRowLabel: {
    flex: 1,
    fontFamily: fonts.semibold,
    fontSize: fontSize.input,
    color: colors.textSoft,
    minWidth: 0,
  },
  sheetRowLabelSelected: {
    color: colors.primaryInk,
  },
  sheetRowEnd: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[8],
    flexShrink: 0,
  },
  selectedCheck: {
    width: iconSize.chevron,
  },
  selectedCheckSpacer: {
    width: iconSize.chevron,
  },
  emptySearch: {
    fontFamily: fonts.regular,
    fontSize: fontSize.base,
    color: colors.textMuted,
    textAlign: 'center',
    paddingVertical: space[20],
  },
  loading: {
    paddingVertical: space[24],
    alignItems: 'center',
  },
  /**
   * Sticky overlay Cancel / Apply / Done / Grant row (Search Filters gold).
   * Not FormFooter (that is Save/Delete). Equal width lives on the slot —
   * never `flex: 1` on Button (Android Yoga collapse).
   */
  overlayFooter: {
    flexDirection: 'row',
    gap: space[10],
    paddingHorizontal: layout.screenHorizontalPadding,
    paddingTop: space[12],
    paddingBottom: space[14],
  },
  overlayFooterSlot: {
    flex: 1,
    minWidth: 0,
  },
  overlayFooterBtn: {
    width: '100%',
  },
});

type SelectSheetTitleProps = {
  title: string;
  onGearPress?: () => void;
  gearAccessibilityLabel?: string;
  /** Use when a hint line sits under the title (Tags). */
  compactBottom?: boolean;
};

/**
 * Open-picker title row — optional Manage gear on the right (same action as
 * closed FieldLabel gear).
 */
export function SelectSheetTitle({
  title,
  onGearPress,
  gearAccessibilityLabel,
  compactBottom = false,
}: SelectSheetTitleProps) {
  return (
    <View
      style={[
        selectSheetStyles.sheetTitleRow,
        compactBottom && selectSheetStyles.sheetTitleRowWithHint,
      ]}
    >
      <Text style={selectSheetStyles.sheetTitleText}>{title}</Text>
      {onGearPress ? (
        <AppPressable
          accessibilityRole="button"
          accessibilityLabel={gearAccessibilityLabel ?? `Manage ${title}`}
          onPress={onGearPress}
          hitSlop={10}
          style={selectSheetStyles.sheetTitleGearBtn}
        >
          <Ionicons
            name="settings-outline"
            size={iconSize.chevron}
            color={colors.textMuted}
          />
        </AppPressable>
      ) : null}
    </View>
  );
}

/**
 * Overlay Cancel / Apply / Done / Grant row. Pass `Button` children only —
 * do not wrap FormFooter (Save/Delete) or date/time `pickerSheetStyles`.
 */
export function OverlaySheetFooter({ children }: { children: ReactNode }) {
  return (
    <View
      style={selectSheetStyles.overlayFooter}
      accessibilityRole="toolbar"
      collapsable={false}
    >
      {Children.map(children, (child, index) => {
        if (!isValidElement(child)) return child;
        const el = child as ReactElement<{ style?: StyleProp<ViewStyle> }>;
        return (
          <View
            key={el.key ?? index}
            style={selectSheetStyles.overlayFooterSlot}
            collapsable={false}
          >
            {cloneElement(el, {
              style: [el.props.style, selectSheetStyles.overlayFooterBtn],
            })}
          </View>
        );
      })}
    </View>
  );
}
