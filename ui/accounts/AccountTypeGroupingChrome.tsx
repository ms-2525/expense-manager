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
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { AppPressable } from '@/ui/components/AppPressable';
import { MotionView } from '@/ui/motion';
import {
  FilterChipStrip,
  type FilterChipItem,
} from '@/ui/components/FilterChipStrip';

import {
  ACCOUNT_NO_TYPE_KEY,
  type AccountTypeGroup,
} from '@/domain/accounts';
import { type AmountDisplayFormat } from '@/domain/money';
import { stockBalanceAmountDisplay } from '@/ui/presentation';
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

/**
 * Shared a11y label for type section headers.
 * Pass `sumText` on Home / Accounts; omit for count-only (master picker).
 */
export function accountTypeGroupHeaderAccessibilityLabel(opts: {
  label: string;
  count: number;
  sumText?: string;
  collapsed: boolean;
}): string {
  const { label, count, sumText, collapsed } = opts;
  const action = collapsed ? 'Expand' : 'Collapse';
  if (sumText != null && sumText.length > 0) {
    return `${label}, ${count} accounts, ${sumText}. ${action}`;
  }
  return `${label}, ${count} accounts. ${action}`;
}

type AccountTypeFilterChipsProps = {
  chips: readonly AccountTypeFilterChipModel[];
  selectedKey: string;
  onSelect: (key: string) => void;
  style?: StyleProp<ViewStyle>;
  /** Home section row: title stays put, chips take the rest and scroll. */
  fill?: boolean;
};

/** Horizontal type filter: All first, then in-use types. */
export function AccountTypeFilterChips({
  chips,
  selectedKey,
  onSelect,
  style,
  fill = false,
}: AccountTypeFilterChipsProps) {
  const items: FilterChipItem[] = chips.map((chip) => ({
    // Empty-string domain key is invalid as a React key — use a stable alias.
    key: chip.key === ACCOUNT_NO_TYPE_KEY ? '__no_type__' : chip.key,
    label: chip.label,
    count: chip.count,
    tone: 'blue',
    accessibilityLabel:
      chip.key === ACCOUNT_TYPE_FILTER_ALL
        ? `All account types, ${chip.count}`
        : `${chip.label}, ${chip.count} accounts`,
  }));

  const selected =
    selectedKey === ACCOUNT_NO_TYPE_KEY ? '__no_type__' : selectedKey;

  return (
    <FilterChipStrip
      chips={items}
      selectedKey={selected}
      onSelect={(key) =>
        onSelect(key === '__no_type__' ? ACCOUNT_NO_TYPE_KEY : key)
      }
      fill={fill}
      style={[styles.chipSection, fill && styles.chipSectionFill, style]}
    />
  );
}

type AccountTypeGroupSectionProps = {
  groupKey: string;
  label: string;
  count: number;
  /**
   * Sum of account balances (or outstanding) for this type.
   * Omit with currency/format for count-only headers (master account picker).
   */
  sumMinor?: number;
  currencySymbol?: string;
  amountDisplayFormat?: AmountDisplayFormat;
  collapsed: boolean;
  onToggleCollapse: () => void;
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
};

/**
 * Soft panel + small end-to-end collapsible header.
 * Header: triangle bullet · title · count · optional sum (types have no icon).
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
  const showSum =
    sumMinor != null &&
    currencySymbol != null &&
    amountDisplayFormat != null;
  const sum = showSum
    ? stockBalanceAmountDisplay(sumMinor, currencySymbol, amountDisplayFormat)
    : null;
  const sumColor = sum?.color ?? colors.textPrimary;

  return (
    <View style={[styles.panel, style]}>
      <AppPressable
        accessibilityRole="button"
        accessibilityState={{ expanded: !collapsed }}
        accessibilityLabel={accountTypeGroupHeaderAccessibilityLabel({
          label,
          count,
          sumText: sum?.text,
          collapsed,
        })}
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
          {sum ? (
            <>
              <View style={styles.headerSpacer} />
              <Text
                style={[styles.headerSum, { color: sumColor }]}
                numberOfLines={1}
              >
                {sum.text}
              </Text>
            </>
          ) : null}
        </View>
      </AppPressable>
      {collapsed ? null : <MotionView style={styles.body}>{children}</MotionView>}
    </View>
  );
}

const styles = StyleSheet.create({
  chipSection: {
    marginBottom: space[10],
  },
  chipSectionFill: {
    marginBottom: 0,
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
    backgroundColor: colors.scrimSoft,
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
  /** Type name sits tight with the count badge (not stretched to the far edge). */
  headerTitle: {
    flexGrow: 0,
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
    backgroundColor: colors.whiteA05,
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
  /** Pushes optional money sum to the trailing edge. */
  headerSpacer: {
    flexGrow: 1,
    flexShrink: 1,
    minWidth: space[8],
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
