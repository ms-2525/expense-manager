/**
 * Shared drag list shell for Settings manage screens (PRD §12.9 / §28.11).
 * Wraps react-native-sortables Sortable.Grid — no custom drag engine.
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
import Animated, { useAnimatedRef } from 'react-native-reanimated';
import Sortable, {
  type SortableGridDragEndParams,
  type SortableGridRenderItem,
} from 'react-native-sortables';

import { colors, fonts, fontSize, radii, space } from '@/ui/theme/tokens';

export type ManageListRowChrome = 'system' | 'custom' | 'default';

export type ManageSortableListProps<T> = {
  data: T[];
  keyExtractor: (item: T) => string;
  busy: boolean;
  onDragEnd: (params: SortableGridDragEndParams<T>) => void;
  /** Leading content inside the tappable body (title, chips, etc.). */
  renderBody: (item: T) => ReactNode;
  onPressItem: (item: T) => void;
  /** Optional row chrome: system (grey) / custom (blue) / default. */
  rowChrome?: (item: T) => ManageListRowChrome;
  /** Optional accessibility label builder. */
  accessibilityLabel?: (item: T) => string;
  listStyle?: StyleProp<ViewStyle>;
  empty?: ReactNode;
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
}: ManageSortableListProps<T>) {
  const scrollableRef = useAnimatedRef<Animated.ScrollView>();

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
        style={[styles.row, rowStyle]}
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
            size={18}
            color={colors.textMuted}
          />
          <Sortable.Handle style={styles.handleWrap}>
            <View style={styles.handleHit} pointerEvents="none">
              <Ionicons name="menu" size={20} color={colors.textMuted} />
            </View>
          </Sortable.Handle>
        </View>
      </View>
    );
  }) as SortableGridRenderItem<T>;

  if (data.length === 0 && empty) {
    return <View style={styles.flex}>{empty}</View>;
  }

  return (
    <Animated.ScrollView
      ref={scrollableRef}
      style={styles.flex}
      contentContainerStyle={[styles.list, listStyle]}
      keyboardShouldPersistTaps="handled"
    >
      <Sortable.Grid
        columns={1}
        data={data}
        renderItem={renderItem}
        keyExtractor={keyExtractor}
        rowGap={space[8]}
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
    </Animated.ScrollView>
  );
}

export const ManageSortableList = memo(
  ManageSortableListInner,
) as typeof ManageSortableListInner;

/** Shared title + optional leading icon / chip helpers for manage rows. */
export function ManageRowTitle({
  title,
  iconKey,
  subtitle,
}: {
  title: string;
  iconKey?: string | null;
  subtitle?: string;
}) {
  const ionicon =
    iconKey && iconKey in Ionicons.glyphMap
      ? (iconKey as keyof typeof Ionicons.glyphMap)
      : null;

  return (
    <View style={styles.titleBlock}>
      <View style={styles.titleRow}>
        {ionicon ? (
          <Ionicons
            name={ionicon}
            size={18}
            color={colors.primaryBright}
            style={styles.leadingIcon}
          />
        ) : null}
        <Text style={styles.rowTitle} numberOfLines={1}>
          {title}
        </Text>
      </View>
      {subtitle ? (
        <Text style={styles.rowSubtitle} numberOfLines={1}>
          {subtitle}
        </Text>
      ) : null}
    </View>
  );
}

export function ManageOriginChip({
  label,
  variant = 'custom',
}: {
  label: string;
  variant?: 'system' | 'custom' | 'kind';
}) {
  return (
    <View
      style={[
        styles.originChip,
        variant === 'system'
          ? styles.originChipSystem
          : variant === 'kind'
            ? styles.originChipKind
            : styles.originChipCustom,
      ]}
    >
      <Text
        style={[
          styles.originChipText,
          variant === 'system'
            ? styles.originChipTextSystem
            : variant === 'kind'
              ? styles.originChipTextKind
              : styles.originChipTextCustom,
        ]}
      >
        {label}
      </Text>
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
  rowSystem: {
    backgroundColor: 'rgba(127, 139, 164, 0.12)',
    borderColor: 'rgba(127, 139, 164, 0.36)',
  },
  rowCustom: {
    backgroundColor: 'rgba(28, 108, 255, 0.10)',
    borderColor: 'rgba(28, 108, 255, 0.34)',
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
  rowTitle: {
    flexShrink: 1,
    fontFamily: fonts.semibold,
    fontSize: fontSize.lg,
    lineHeight: 22,
    color: colors.textPrimary,
    ...(Platform.OS === 'android' ? { includeFontPadding: false } : null),
  },
  rowSubtitle: {
    fontFamily: fonts.regular,
    fontSize: fontSize.sm,
    color: colors.textMuted,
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
    backgroundColor: colors.accentBlueSoft,
    borderColor: 'rgba(28, 108, 255, 0.40)',
  },
  originChipKind: {
    backgroundColor: 'rgba(0, 204, 75, 0.12)',
    borderColor: 'rgba(0, 204, 75, 0.40)',
  },
  originChipText: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.sm,
    letterSpacing: 0.2,
    ...(Platform.OS === 'android' ? { includeFontPadding: false } : null),
  },
  originChipTextSystem: { color: colors.textMuted },
  originChipTextCustom: { color: colors.primaryBright },
  originChipTextKind: { color: colors.moneyPositive },
  dropIndicator: {
    backgroundColor: colors.primarySoft,
    borderColor: colors.primaryBright,
    borderRadius: radii.card,
    borderStyle: 'dashed',
    borderWidth: 2,
  },
});
