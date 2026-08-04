/**
 * Shared manage-list shell for Settings masters (PRD §12.9 / §28.11).
 * Drag engine: react-native-sortables Sortable.Grid + Sortable.Handle.
 *
 * Nested multi-grid screens (subcategories) freeze if every group mounts a
 * Sortable at once — those use `reorderMode="on-demand"` (static until ☰).
 *
 * Flat master lists default to `always`: ☰ is always a real drag handle so
 * gestures stay warm (measurements complete on open; no remount race).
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
import { SORTABLE_TAP_FAIL_DISTANCE } from '@/ui/components/pressMoveCancel';
import { Subtext, TitleAboveSubtext } from '@/ui/components/Subtext';
import { resolveMasterEmoji } from '@/ui/emoji/masterEmoji';
import { fadeSceneMotion, sheetChromeMotion } from '@/ui/motion';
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

/**
 * Shared Sortable.Grid props for custom-handle drag (flat masters + accounts).
 * dragActivationDelay=0 matches the library custom-handle example — a short
 * delay + 5px fail offset cancels real handle drags while the scroll view moves.
 */
export const MANAGE_SORTABLE_GRID_DRAG_PROPS = {
  columns: 1 as const,
  customHandle: true as const,
  strategy: 'insert' as const,
  reorderTriggerOrigin: 'center' as const,
  showDropIndicator: true as const,
  activeItemScale: 1.04,
  activeItemOpacity: 1,
  inactiveItemOpacity: 0.55,
  inactiveItemScale: 0.98,
  /** Immediate activate on handle (custom-handle path; no long-press needed). */
  dragActivationDelay: 0,
  /** Tolerate small finger jitter before activation completes. */
  dragActivationFailOffset: 16,
  overDrag: 'vertical' as const,
};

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
   * `always` (default): Sortable always mounted — ☰ is the drag handle.
   * `on-demand`: static until ☰; one Sortable while reordering (multi-grid).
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

/** Title + chevron inside the open-row tap target (☰ stays in `trail`). */
function ManageRowOpenContent({
  compact,
  children,
}: {
  compact: boolean;
  children: ReactNode;
}) {
  return (
    <>
      <View style={styles.rowBody}>{children}</View>
      <Ionicons
        name="chevron-forward"
        size={compact ? 16 : 18}
        color={colors.textMuted}
      />
    </>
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
  reorderMode = 'always',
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
          <Sortable.Handle style={styles.handleWrap}>
            {/* pointerEvents none: icon must not steal hits from the handle detector */}
            <View
              style={[styles.handleHit, compact && styles.handleHitCompact]}
              pointerEvents="none"
              collapsable={false}
            >
              <Ionicons
                name="menu"
                size={compact ? 18 : 20}
                color={colors.textMuted}
              />
            </View>
          </Sortable.Handle>
        }
      >
        <Sortable.Touchable
          onTap={() => onPressItem(item)}
          failDistance={SORTABLE_TAP_FAIL_DISTANCE}
          style={styles.rowPress}
        >
          <ManageRowOpenContent compact={compact}>
            {renderBody(item)}
          </ManageRowOpenContent>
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
      {...MANAGE_SORTABLE_GRID_DRAG_PROPS}
      data={data}
      renderItem={renderSortableItem}
      keyExtractor={keyExtractor}
      rowGap={gap}
      sortEnabled={!busy && data.length >= reorderMinItems}
      dropIndicatorStyle={styles.dropIndicator}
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
            }
          >
            <AppPressable
              onPress={() => onPressItem(item)}
              disabled={busy}
              style={styles.rowPress}
              accessibilityRole="button"
            >
              <ManageRowOpenContent compact={compact}>
                {renderBody(item)}
              </ManageRowOpenContent>
            </AppPressable>
          </ManageListRowShell>
        );
      })}
    </View>
  );

  const showOnDemandChrome = reorderMode === 'on-demand' && reorderActive;
  const listMotion = fadeSceneMotion();
  const chromeMotion = sheetChromeMotion();

  const listBody =
    reorderMode === 'always' || reorderActive ? (
      <Animated.View
        key="manage-list-sortable"
        entering={listMotion.entering}
        exiting={listMotion.exiting}
      >
        {showOnDemandChrome ? (
          <Animated.View
            entering={chromeMotion.entering}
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
        entering={listMotion.entering}
        exiting={listMotion.exiting}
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
  handleWrap: {
    flexShrink: 0,
    // Give the gesture detector a solid hit box (library measures this ref).
    minWidth: 40,
    minHeight: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
  handleHit: {
    minWidth: 40,
    minHeight: 40,
    padding: space[8],
    justifyContent: 'center',
    alignItems: 'center',
  },
  handleHitCompact: {
    minWidth: 36,
    minHeight: 36,
    padding: space[6],
  },
  /** Full-height tap band (title + chevron); ☰ stays in the trail. */
  rowPress: {
    flex: 1,
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'stretch',
    gap: space[2],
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
