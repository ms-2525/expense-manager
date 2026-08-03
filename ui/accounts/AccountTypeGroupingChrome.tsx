/**
 * Option F structure for “Group accounts by type”:
 * - Filter chips with All first
 * - Small full-width collapsible type headers (icon · title · count · sum)
 *
 * Layout note: row content lives in inner Views (not Pressable alone).
 * On some Android builds, Pressable style arrays do not keep flexDirection
 * reliably — stacking icon/label/count vertically (see screenshot fix).
 * Theme tokens only — matches Home / Settings surfaces.
 */

import { type ReactNode } from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { AppPressable } from '@/ui/components/AppPressable';

import {
  ACCOUNT_NO_TYPE_KEY,
  type AccountTypeGroup,
} from '@/domain/accounts';
import {
  formatMoneyMinor,
  type AmountDisplayFormat,
} from '@/domain/money';
import { moneyColorRoleForMinor } from '@/ui/presentation';
import {
  colors,
  fonts,
  fontSize,
  radii,
  space,
} from '@/ui/theme/tokens';

/** Chip key for the unfiltered “All types” view. */
export const ACCOUNT_TYPE_FILTER_ALL = 'all';

export type AccountTypeFilterChipModel = {
  key: string;
  label: string;
  count: number;
};

/**
 * Build filter chips: All (total count) first, then each group in order.
 * Labels only (no type icons — account types have no icon).
 */
export function buildAccountTypeFilterChips<T>(
  groups: readonly AccountTypeGroup<T>[],
  totalCount: number,
): AccountTypeFilterChipModel[] {
  return [
    {
      key: ACCOUNT_TYPE_FILTER_ALL,
      label: 'All',
      count: totalCount,
    },
    ...groups.map((g) => ({
      key: g.key,
      label: g.label,
      count: g.items.length,
    })),
  ];
}

/** Groups to show for the active filter chip. */
export function filterAccountTypeGroups<T>(
  groups: readonly AccountTypeGroup<T>[],
  filterKey: string,
): AccountTypeGroup<T>[] {
  if (filterKey === ACCOUNT_TYPE_FILTER_ALL) {
    return [...groups];
  }
  return groups.filter((g) => g.key === filterKey);
}

type AccountTypeFilterChipsProps = {
  chips: readonly AccountTypeFilterChipModel[];
  selectedKey: string;
  onSelect: (key: string) => void;
  style?: StyleProp<ViewStyle>;
};

/** Horizontal type filter: All first, then in-use types. */
export function AccountTypeFilterChips({
  chips,
  selectedKey,
  onSelect,
  style,
}: AccountTypeFilterChipsProps) {
  return (
    <View style={[styles.chipSection, style]}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        nestedScrollEnabled
        keyboardShouldPersistTaps="handled"
        style={styles.chipScroll}
        contentContainerStyle={styles.chipStrip}
      >
        {chips.map((chip) => {
          const on = chip.key === selectedKey;
          return (
            <AppPressable
              key={chip.key === ACCOUNT_NO_TYPE_KEY ? 'no-type' : chip.key}
              accessibilityRole="button"
              accessibilityState={{ selected: on }}
              accessibilityLabel={
                chip.key === ACCOUNT_TYPE_FILTER_ALL
                  ? `All account types, ${chip.count}`
                  : `${chip.label}, ${chip.count} accounts`
              }
              onPress={() => onSelect(chip.key)}
              style={({ pressed }) => pressed && styles.pressed}
            >
              {/*
                Spacing on the pill View (not Pressable) — margin on Pressable
                is often ignored on Android, so chips looked stuck together.
              */}
              <View style={[styles.chipRow, on && styles.chipRowOn]}>
                <Text
                  style={[styles.chipLabel, on && styles.chipLabelOn]}
                  numberOfLines={1}
                >
                  {chip.label}
                </Text>
                <View style={[styles.chipCount, on && styles.chipCountOn]}>
                  <Text
                    style={[
                      styles.chipCountText,
                      on && styles.chipCountTextOn,
                    ]}
                  >
                    {chip.count}
                  </Text>
                </View>
              </View>
            </AppPressable>
          );
        })}
      </ScrollView>
    </View>
  );
}

type AccountTypeGroupSectionProps = {
  groupKey: string;
  label: string;
  count: number;
  /** Sum of account balances (or outstanding) for this type. */
  sumMinor: number;
  currencySymbol: string;
  amountDisplayFormat: AmountDisplayFormat;
  collapsed: boolean;
  onToggleCollapse: () => void;
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
};

/**
 * Soft panel + small end-to-end collapsible header.
 * Header: triangle bullet · title · count · sum (types have no icon).
 * Triangle points down when open, right when collapsed.
 */
export function AccountTypeGroupSection({
  groupKey: _groupKey,
  label,
  count,
  sumMinor,
  currencySymbol,
  amountDisplayFormat,
  collapsed,
  onToggleCollapse,
  children,
  style,
}: AccountTypeGroupSectionProps) {
  const sum = formatMoneyMinor(sumMinor, currencySymbol, amountDisplayFormat);
  const sumRole = moneyColorRoleForMinor(sum.minor);
  const sumColor =
    sumRole === 'positive'
      ? colors.moneyPositive
      : sumRole === 'negative'
        ? colors.moneyNegative
        : colors.textPrimary;

  return (
    <View style={[styles.panel, style]}>
      <AppPressable
        accessibilityRole="button"
        accessibilityState={{ expanded: !collapsed }}
        accessibilityLabel={`${label}, ${count} accounts, ${sum.text}. ${
          collapsed ? 'Expand' : 'Collapse'
        }`}
        onPress={onToggleCollapse}
        style={({ pressed }) => [
          styles.headerHit,
          collapsed && styles.headerHitCollapsed,
          pressed && styles.pressed,
        ]}
      >
        <View style={styles.headerRow}>
          <Text
            style={styles.headerTriangle}
            allowFontScaling={false}
            accessibilityElementsHidden
            importantForAccessibility="no"
          >
            {collapsed ? '▶' : '▼'}
          </Text>
          <Text style={styles.headerTitle} numberOfLines={1}>
            {label}
          </Text>
          <View style={styles.headerCount}>
            <Text style={styles.headerCountText}>{count}</Text>
          </View>
          <Text
            style={[styles.headerSum, { color: sumColor }]}
            numberOfLines={1}
          >
            {sum.text}
          </Text>
        </View>
      </AppPressable>
      {collapsed ? null : <View style={styles.body}>{children}</View>}
    </View>
  );
}

const styles = StyleSheet.create({
  chipSection: {
    marginBottom: space[10],
  },
  chipScroll: {
    flexGrow: 0,
    flexShrink: 0,
  },
  chipStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: space[2],
  },
  chipRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: space[4],
    paddingVertical: space[6],
    paddingHorizontal: space[10],
    borderRadius: radii.pill,
    borderWidth: 1.5,
    borderColor: colors.strokeStrong,
    backgroundColor: colors.surface,
  },
  chipRowOn: {
    backgroundColor: colors.primarySoft,
    borderColor: 'rgba(61, 130, 255, 0.5)',
  },
  chipLabel: {
    fontFamily: fonts.bold,
    fontSize: fontSize.sm,
    color: colors.textSoft,
    marginRight: space[4],
  },
  chipLabelOn: {
    color: colors.primaryBright,
  },
  chipCount: {
    minWidth: space[16],
    height: space[16],
    paddingHorizontal: space[4],
    borderRadius: radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
  },
  chipCountOn: {
    backgroundColor: 'rgba(28, 108, 255, 0.35)',
  },
  chipCountText: {
    fontFamily: fonts.bold,
    fontSize: fontSize.xs,
    color: colors.textMuted,
  },
  chipCountTextOn: {
    color: colors.primaryBright,
  },

  panel: {
    overflow: 'hidden',
    marginBottom: space[10],
    borderRadius: radii.md,
    borderWidth: 1.5,
    borderColor: colors.strokeStrong,
    backgroundColor: colors.surfaceAlt,
  },
  headerHit: {
    width: '100%',
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.strokeStrong,
    backgroundColor: 'rgba(0, 8, 20, 0.35)',
  },
  headerHitCollapsed: {
    borderBottomWidth: 0,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    width: '100%',
    paddingTop: space[8],
    /** Space after title → first card (only this; body has no extra top pad). */
    paddingBottom: space[8],
    paddingHorizontal: space[8],
  },
  /** Triangle bullet before type name (▶ collapsed, ▼ expanded) — same 15 as title row. */
  headerTriangle: {
    flexShrink: 0,
    width: space[16],
    marginRight: space[6],
    fontFamily: fonts.bold,
    fontSize: fontSize.body,
    color: colors.textMuted,
    textAlign: 'center',
    lineHeight: fontSize.body + 2,
  },
  /** Title row: type name, count, balance total — all 15 bold (fontSize.body). */
  headerTitle: {
    flexGrow: 1,
    flexShrink: 1,
    minWidth: 0,
    fontFamily: fonts.bold,
    fontSize: fontSize.body,
    color: colors.textPrimary,
    marginRight: space[8],
  },
  /** Count badge — fixed circle (equal width/height; not an elongated oval). */
  headerCount: {
    flexShrink: 0,
    width: space[24],
    height: space[24],
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.stroke,
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    marginRight: space[8],
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerCountText: {
    fontFamily: fonts.bold,
    fontSize: fontSize.body,
    color: colors.textMuted,
    textAlign: 'center',
    includeFontPadding: false,
  },
  headerSum: {
    flexShrink: 0,
    fontFamily: fonts.bold,
    fontSize: fontSize.body,
    letterSpacing: -0.2,
    marginRight: space[4],
    textAlign: 'right',
  },
  body: {
    paddingTop: 0,
    paddingHorizontal: space[8],
    paddingBottom: space[8],
  },
  pressed: {
    opacity: 0.88,
  },
});
