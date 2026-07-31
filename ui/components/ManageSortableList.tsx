/**
 * Shared drag list shell for Settings manage screens (PRD §12.9 / §28.11).
 * Wraps react-native-sortables Sortable.Grid — no custom drag engine.
 *
 * Default: owns its ScrollView.
 * `embedded`: grid only — parent passes `scrollableRef` (e.g. grouped subcategories).
 */

import { Ionicons } from '@expo/vector-icons';
import { memo, type ReactNode } from 'react';
import {
  Platform,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import Animated, {
  useAnimatedRef,
  type AnimatedRef,
} from 'react-native-reanimated';
import Sortable, {
  type SortableGridDragEndParams,
  type SortableGridRenderItem,
} from 'react-native-sortables';

import { LeadingEmoji } from '@/ui/components/LeadingEmoji';
import { Subtext, TitleAboveSubtext } from '@/ui/components/Subtext';
import { resolveMasterEmoji } from '@/ui/emoji/masterEmoji';
import {
  colors,
  fonts,
  fontSize,
  radii,
  space,
} from '@/ui/theme/tokens';

export type ManageListRowChrome = 'system' | 'custom' | 'default';

export type ManageSortableListProps<T> = {
  data: T[];
  keyExtractor: (item: T) => string;
  busy: boolean;
  onDragEnd: (params: SortableGridDragEndParams<T>) => void;
  /** Leading content inside the tappable body (title, chips, etc.). */
  renderBody: (item: T) => ReactNode;
  onPressItem: (item: T) => void;
  /** Optional row chrome: system (grey) / custom (sky blue) / default. */
  rowChrome?: (item: T) => ManageListRowChrome;
  /** Optional accessibility label builder. */
  accessibilityLabel?: (item: T) => string;
  listStyle?: StyleProp<ViewStyle>;
  empty?: ReactNode;
  /**
   * When true, no outer ScrollView — parent scrolls and must pass scrollableRef.
   * Used for category-group boxes with per-group drag lists.
   */
  embedded?: boolean;
  /** Required when embedded; outer Animated.ScrollView ref for auto-scroll while dragging. */
  scrollableRef?: AnimatedRef<Animated.ScrollView>;
  /** Tighter row height (subcategories inside category boxes). */
  compact?: boolean;
};

function ManageSortableListInner<T>({
  data,
  keyExtractor,
  busy,
  onDragEnd,
  renderBody,
  onPressItem,
  rowChrome,
  accessibilityLabel,
  listStyle,
  empty,
  embedded = false,
  scrollableRef: externalScrollRef,
  compact = false,
}: ManageSortableListProps<T>) {
  const internalScrollRef = useAnimatedRef<Animated.ScrollView>();
  const scrollableRef = externalScrollRef ?? internalScrollRef;

  const renderItem = (({ item }: { item: T }) => {
    const chrome = rowChrome?.(item) ?? 'default';
    const rowStyle =
      chrome === 'system'
        ? styles.rowSystem
        : chrome === 'custom'
          ? styles.rowCustom
          : styles.rowDefault;

    return (
      <View
        style={[styles.row, compact && styles.rowCompact, rowStyle]}
        accessibilityLabel={accessibilityLabel?.(item)}
      >
        <Sortable.Touchable
          onTap={() => onPressItem(item)}
          style={styles.rowBody}
        >
          {renderBody(item)}
        </Sortable.Touchable>
        <View style={styles.rowTrail}>
          <Ionicons
            name="chevron-forward"
            size={compact ? 16 : 18}
            color={colors.textMuted}
          />
          <Sortable.Handle style={styles.handleWrap}>
            <View
              style={[styles.handleHit, compact && styles.handleHitCompact]}
              pointerEvents="none"
            >
              <Ionicons
                name="menu"
                size={compact ? 18 : 20}
                color={colors.textMuted}
              />
            </View>
          </Sortable.Handle>
        </View>
      </View>
    );
  }) as SortableGridRenderItem<T>;

  if (data.length === 0 && empty) {
    return <View style={embedded ? undefined : styles.flex}>{empty}</View>;
  }

  const grid = (
    <Sortable.Grid
      columns={1}
      data={data}
      renderItem={renderItem}
      keyExtractor={keyExtractor}
      rowGap={compact ? space[6] : space[8]}
      customHandle
      sortEnabled={!busy}
      strategy="insert"
      reorderTriggerOrigin="center"
      showDropIndicator
      dropIndicatorStyle={styles.dropIndicator}
      activeItemScale={1.04}
      activeItemOpacity={1}
      inactiveItemOpacity={0.55}
      inactiveItemScale={0.98}
      dragActivationDelay={120}
      overDrag="vertical"
      scrollableRef={scrollableRef}
      onDragEnd={onDragEnd}
    />
  );

  if (embedded) {
    return <View style={listStyle}>{grid}</View>;
  }

  return (
    <Animated.ScrollView
      ref={scrollableRef}
      style={styles.flex}
      contentContainerStyle={[styles.list, listStyle]}
      keyboardShouldPersistTaps="handled"
      // Fabric: avoid ReactClippingViewManager reparent races with overlays.
      removeClippedSubviews={false}
    >
      {grid}
    </Animated.ScrollView>
  );
}

export const ManageSortableList = memo(
  ManageSortableListInner,
) as typeof ManageSortableListInner;

/**
 * Shared title + optional leading emoji / subtitle for manage rows.
 * Title = `textStyles.titleAboveSubtext` (15); subtitle = `textStyles.subtext` (12).
 */
export function ManageRowTitle({
  title,
  icon,
  subtitle,
}: {
  title: string;
  /** Stored emoji (or legacy Ionicons key — resolved for display). */
  icon?: string | null;
  /** Secondary line (e.g. “3 subcategories”) — always subtext size. */
  subtitle?: string;
}) {
  const emoji = resolveMasterEmoji(icon);

  return (
    <View style={styles.titleBlock}>
      <View style={styles.titleRow}>
        {emoji ? <LeadingEmoji emoji={emoji} /> : null}
        <TitleAboveSubtext style={styles.rowTitle} numberOfLines={1}>
          {title}
        </TitleAboveSubtext>
      </View>
      {subtitle ? (
        <Subtext style={styles.rowSubtitle} numberOfLines={1}>
          {subtitle}
        </Subtext>
      ) : null}
    </View>
  );
}

export function ManageOriginChip({
  label,
  variant = 'custom',
}: {
  label: string;
  /** income/expense use the same green/red scheme as signed amounts. */
  variant?: 'system' | 'custom' | 'income' | 'expense';
}) {
  const chipStyle =
    variant === 'system'
      ? styles.originChipSystem
      : variant === 'income'
        ? styles.originChipIncome
        : variant === 'expense'
          ? styles.originChipExpense
          : styles.originChipCustom;
  const textStyle =
    variant === 'system'
      ? styles.originChipTextSystem
      : variant === 'income'
        ? styles.originChipTextIncome
        : variant === 'expense'
          ? styles.originChipTextExpense
          : styles.originChipTextCustom;

  return (
    <View style={[styles.originChip, chipStyle]}>
      <Text style={[styles.originChipText, textStyle]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  list: {
    paddingBottom: space[24],
  },
  row: {
    minHeight: 72,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[6],
    paddingHorizontal: space[12],
    paddingVertical: space[12],
    borderRadius: radii.card,
    borderWidth: 1.5,
  },
  /** Nested sub-rows — shorter so more fit inside a category box. */
  rowCompact: {
    minHeight: 48,
    paddingVertical: space[8],
    paddingHorizontal: space[10],
    borderRadius: radii.md,
  },
  rowSystem: {
    backgroundColor: 'rgba(127, 139, 164, 0.12)',
    borderColor: 'rgba(127, 139, 164, 0.36)',
  },
  /** Vivid sky blue — clear vs system grey on the navy canvas. */
  rowCustom: {
    backgroundColor: 'rgba(77, 163, 255, 0.14)',
    borderColor: 'rgba(77, 163, 255, 0.50)',
  },
  rowDefault: {
    backgroundColor: colors.surface,
    borderColor: colors.strokeStrong,
  },
  rowTrail: {
    flexShrink: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[2],
  },
  handleWrap: { flexShrink: 0 },
  handleHit: {
    padding: space[4],
    justifyContent: 'center',
    alignItems: 'center',
  },
  handleHitCompact: {
    padding: space[2],
  },
  rowBody: {
    flex: 1,
    minWidth: 0,
    justifyContent: 'center',
    gap: space[6],
  },
  titleBlock: {
    gap: space[4],
    minWidth: 0,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[8],
    minWidth: 0,
  },
  leadingIcon: { flexShrink: 0 },
  /** Layout only — type comes from TitleAboveSubtext (15). */
  rowTitle: {
    flexShrink: 1,
    lineHeight: 20,
    ...(Platform.OS === 'android' ? { includeFontPadding: false } : null),
  },
  /** Layout only — type comes from Subtext (12). */
  rowSubtitle: {
    lineHeight: 16,
  },
  originChip: {
    alignSelf: 'flex-start',
    paddingHorizontal: space[8],
    paddingVertical: space[2],
    borderRadius: radii.pill,
    borderWidth: 1,
  },
  originChipSystem: {
    backgroundColor: 'rgba(127, 139, 164, 0.18)',
    borderColor: 'rgba(127, 139, 164, 0.40)',
  },
  originChipCustom: {
    backgroundColor: 'rgba(77, 163, 255, 0.16)',
    borderColor: 'rgba(77, 163, 255, 0.48)',
  },
  // Income/expense chips use the same green/red as signed amounts (colors.*).
  originChipIncome: {
    backgroundColor: colors.successSoft,
    borderColor: 'rgba(61, 222, 122, 0.40)',
  },
  originChipExpense: {
    backgroundColor: colors.dangerSoft,
    borderColor: 'rgba(255, 122, 138, 0.40)',
  },
  originChipText: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.sm,
    letterSpacing: 0.2,
    ...(Platform.OS === 'android' ? { includeFontPadding: false } : null),
  },
  originChipTextSystem: { color: colors.textMuted },
  originChipTextCustom: { color: '#7ec4ff' },
  originChipTextIncome: { color: colors.moneyPositive },
  originChipTextExpense: { color: colors.moneyNegative },
  dropIndicator: {
    backgroundColor: colors.primarySoft,
    borderColor: colors.primaryBright,
    borderRadius: radii.card,
    borderStyle: 'dashed',
    borderWidth: 2,
  },
});
