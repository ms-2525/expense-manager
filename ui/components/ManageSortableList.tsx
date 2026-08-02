/**
 * Shared manage-list shell for Settings masters (PRD §12.9 / §28.11).
 *
 * Sortable.Grid is expensive to mount/unmount (gestures + layout). Nested
 * multi-grid screens (subcategories) froze for seconds on open/back.
 *
 * Reorder modes:
 * - `on-demand` (default): static Pressable rows until user taps ☰, then one
 *   Sortable.Grid + Done. Fast back-nav; same dense reorder write path.
 * - `always`: Sortable always mounted (short lists / legacy).
 *
 * Controlled mode (`reorderActive` set): parent owns which list is sorting
 * (subcategory groups — at most one Sortable app-wide).
 */

import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from 'expo-router';
import { memo, useCallback, useState, type ReactNode } from 'react';
import {
  Platform,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import Animated, {
  FadeIn,
  FadeOut,
  SlideInDown,
  useAnimatedRef,
  type AnimatedRef,
} from 'react-native-reanimated';
import Sortable, {
  type SortableGridDragEndParams,
  type SortableGridRenderItem,
} from 'react-native-sortables';

import { AppPressable } from '@/ui/components/AppPressable';
import { GradientSurface } from '@/ui/components/GradientSurface';
import { LeadingEmoji } from '@/ui/components/LeadingEmoji';
import { Subtext, TitleAboveSubtext } from '@/ui/components/Subtext';
import { resolveMasterEmoji } from '@/ui/emoji/masterEmoji';
import { motionDuration, motionEasing } from '@/ui/motion/tokens';
import {
  colors,
  fonts,
  fontSize,
  radii,
  space,
  type CardGradientVariant,
} from '@/ui/theme/tokens';

export type ManageListRowChrome = 'system' | 'custom' | 'default';

export type ManageListReorderMode = 'always' | 'on-demand';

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
  /**
   * `on-demand` (default): static until ☰; one Sortable while reordering.
   * `always`: Sortable always mounted.
   */
  reorderMode?: ManageListReorderMode;
  /**
   * Controlled on-demand flag. When provided, parent owns start/end
   * (e.g. only one subcategory group sorts at a time).
   */
  reorderActive?: boolean;
  onRequestReorder?: () => void;
  onEndReorder?: () => void;
  /** Min items before ☰ enables drag (need 2+ to reorder). Default 2. */
  reorderMinItems?: number;
};

function modeEnter() {
  return FadeIn.duration(motionDuration.fade).easing(motionEasing.enter);
}

function modeExit() {
  return FadeOut.duration(motionDuration.fade).easing(motionEasing.exit);
}

function doneBarEnter() {
  return SlideInDown.duration(motionDuration.fade).easing(motionEasing.enter);
}

function chromeToGradient(
  chrome: ManageListRowChrome,
): CardGradientVariant {
  if (chrome === 'system') return 'system';
  if (chrome === 'custom') return 'custom';
  return 'surface';
}

type RowShellProps = {
  compact: boolean;
  chrome: ManageListRowChrome;
  accessibilityLabel?: string;
  children: ReactNode;
  trail: ReactNode;
};

function ManageListRowShell({
  compact,
  chrome,
  accessibilityLabel,
  children,
  trail,
}: RowShellProps) {
  return (
    <GradientSurface
      variant={chromeToGradient(chrome)}
      borderRadius={compact ? radii.md : radii.card}
      style={[styles.row, compact && styles.rowCompact]}
      accessibilityLabel={accessibilityLabel}
    >
      {children}
      <View style={styles.rowTrail}>{trail}</View>
    </GradientSurface>
  );
}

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
  reorderMode = 'on-demand',
  reorderActive: reorderActiveProp,
  onRequestReorder,
  onEndReorder,
  reorderMinItems = 2,
}: ManageSortableListProps<T>) {
  const internalScrollRef = useAnimatedRef<Animated.ScrollView>();
  const scrollableRef = externalScrollRef ?? internalScrollRef;

  const isControlled = reorderActiveProp !== undefined;
  const [internalReorder, setInternalReorder] = useState(false);
  const reorderActive =
    reorderMode === 'always'
      ? true
      : isControlled
        ? Boolean(reorderActiveProp)
        : internalReorder;

  const canReorder = data.length >= reorderMinItems && !busy;

  const startReorder = useCallback(() => {
    if (!canReorder) return;
    if (isControlled) {
      onRequestReorder?.();
      return;
    }
    setInternalReorder(true);
  }, [canReorder, isControlled, onRequestReorder]);

  const endReorder = useCallback(() => {
    if (isControlled) {
      onEndReorder?.();
      return;
    }
    setInternalReorder(false);
  }, [isControlled, onEndReorder]);

  // Uncontrolled: drop Sortable on blur so stack pops stay cheap.
  useFocusEffect(
    useCallback(() => {
      return () => {
        if (!isControlled && reorderMode === 'on-demand') {
          setInternalReorder(false);
        }
      };
    }, [isControlled, reorderMode]),
  );

  const renderSortableItem = (({ item }: { item: T }) => {
    const chrome = rowChrome?.(item) ?? 'default';
    return (
      <ManageListRowShell
        compact={compact}
        chrome={chrome}
        accessibilityLabel={accessibilityLabel?.(item)}
        trail={
          <>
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
          </>
        }
      >
        <Sortable.Touchable
          onTap={() => onPressItem(item)}
          style={styles.rowBody}
        >
          {renderBody(item)}
        </Sortable.Touchable>
      </ManageListRowShell>
    );
  }) as SortableGridRenderItem<T>;

  if (data.length === 0 && empty) {
    return <View style={embedded ? undefined : styles.flex}>{empty}</View>;
  }

  const gap = compact ? space[6] : space[8];

  const sortableGrid = (
    <Sortable.Grid
      columns={1}
      data={data}
      renderItem={renderSortableItem}
      keyExtractor={keyExtractor}
      rowGap={gap}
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

  const staticList = (
    <View style={[styles.staticList, { gap }]}>
      {data.map((item) => {
        const chrome = rowChrome?.(item) ?? 'default';
        return (
          <ManageListRowShell
            key={keyExtractor(item)}
            compact={compact}
            chrome={chrome}
            accessibilityLabel={accessibilityLabel?.(item)}
            trail={
              <>
                <Ionicons
                  name="chevron-forward"
                  size={compact ? 16 : 18}
                  color={colors.textMuted}
                />
                <AppPressable
                  onPress={startReorder}
                  disabled={!canReorder}
                  hitSlop={8}
                  accessibilityRole="button"
                  accessibilityLabel="Reorder list"
                  accessibilityState={{ disabled: !canReorder }}
                  style={[styles.handleHit, compact && styles.handleHitCompact]}
                >
                  <Ionicons
                    name="menu"
                    size={compact ? 18 : 20}
                    color={canReorder ? colors.textMuted : 'rgba(127, 139, 164, 0.45)'}
                  />
                </AppPressable>
              </>
            }
          >
            <AppPressable
              onPress={() => onPressItem(item)}
              disabled={busy}
              style={styles.rowBody}
              accessibilityRole="button"
            >
              {renderBody(item)}
            </AppPressable>
          </ManageListRowShell>
        );
      })}
    </View>
  );

  const showOnDemandChrome = reorderMode === 'on-demand' && reorderActive;

  const listBody =
    reorderMode === 'always' || reorderActive ? (
      <Animated.View
        key="manage-list-sortable"
        entering={modeEnter()}
        exiting={modeExit()}
      >
        {showOnDemandChrome ? (
          <Animated.View
            entering={doneBarEnter()}
            style={styles.reorderBar}
          >
            <Subtext style={styles.reorderHint} numberOfLines={1}>
              Drag ☰ to reorder
            </Subtext>
            <AppPressable
              accessibilityRole="button"
              accessibilityLabel="Done reordering"
              onPress={endReorder}
              style={({ pressed }) => [
                styles.doneBtn,
                pressed && styles.doneBtnPressed,
              ]}
            >
              <Text style={styles.doneBtnText}>Done</Text>
            </AppPressable>
          </Animated.View>
        ) : null}
        {sortableGrid}
      </Animated.View>
    ) : (
      <Animated.View
        key="manage-list-static"
        entering={modeEnter()}
        exiting={modeExit()}
      >
        {staticList}
      </Animated.View>
    );

  if (embedded) {
    return <View style={listStyle}>{listBody}</View>;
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
      {listBody}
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
  staticList: {
    // gap set inline from compact
  },
  reorderBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space[10],
    marginBottom: space[10],
    paddingHorizontal: space[4],
  },
  reorderHint: {
    flex: 1,
    minWidth: 0,
    color: colors.textMuted,
  },
  doneBtn: {
    paddingHorizontal: space[12],
    paddingVertical: space[6],
    borderRadius: radii.pill,
    borderWidth: 1.5,
    borderColor: colors.primaryBright,
    backgroundColor: colors.primarySoft,
  },
  doneBtnPressed: {
    opacity: 0.75,
  },
  doneBtnText: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.sm,
    color: colors.primaryBright,
  },
  row: {
    minHeight: 72,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[6],
    paddingHorizontal: space[12],
    paddingVertical: space[12],
  },
  /** Nested sub-rows — shorter so more fit inside a category box. */
  rowCompact: {
    minHeight: 48,
    paddingVertical: space[8],
    paddingHorizontal: space[10],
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
