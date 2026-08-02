/**
 * One parent-category box on the Subcategories manage screen.
 *
 * Uses shared ManageSortableList on-demand reorder (static until ☰) so only
 * one Sortable.Grid is ever parent-controlled across groups.
 */

import { memo, useCallback, useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Animated, { type AnimatedRef } from 'react-native-reanimated';
import type { SortableGridDragEndParams } from 'react-native-sortables';

import type { Category, Subcategory } from '@/storage/local';
import { AppPressable } from '@/ui/components/AppPressable';
import { LeadingEmoji } from '@/ui/components/LeadingEmoji';
import {
  ManageOriginChip,
  ManageRowTitle,
  ManageSortableList,
} from '@/ui/components/ManageSortableList';
import { Subtext, TitleAboveSubtext } from '@/ui/components/Subtext';
import { resolveMasterEmoji } from '@/ui/emoji/masterEmoji';
import { colors, radii, space } from '@/ui/theme/tokens';

export type SubcategoryGroup = {
  category: Category;
  subs: Subcategory[];
};

const getId = (row: Subcategory) => row.id;

const rowChrome = () => 'custom' as const;

function renderSubBody(item: Subcategory) {
  return <ManageRowTitle title={item.name} icon={item.icon} />;
}

const styles = StyleSheet.create({
  categoryBox: {
    backgroundColor: colors.surface,
    borderRadius: radii.card,
    borderWidth: 1.5,
    borderColor: colors.strokeStrong,
    padding: space[12],
    gap: space[10],
  },
  categoryBoxHighlight: {
    borderColor: colors.primaryBright,
    backgroundColor: colors.primarySoft,
  },
  categoryBoxReordering: {
    borderColor: colors.primaryBright,
  },
  categoryHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[10],
    paddingBottom: space[4],
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.strokeStrong,
  },
  categoryHeaderBody: {
    flex: 1,
    minWidth: 0,
    gap: space[6],
  },
  categoryTitleBlock: {
    gap: space[4],
    minWidth: 0,
  },
  categoryTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[8],
    minWidth: 0,
  },
  categoryTitle: {
    flexShrink: 1,
    lineHeight: 20,
  },
  categorySubCount: {
    lineHeight: 16,
  },
  groupAddBtn: {
    flexShrink: 0,
  },
  groupAddBtnPressed: {
    opacity: 0.75,
  },
  groupAddRing: {
    width: space[36],
    height: space[36],
    borderRadius: radii.pill,
    borderWidth: 1.5,
    borderColor: colors.primaryBright,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  groupEmpty: {
    paddingVertical: space[8],
    paddingHorizontal: space[4],
  },
});

const emptySubs = (
  <Subtext style={styles.groupEmpty}>
    No subcategories yet. Tap + to add under this category.
  </Subtext>
);

export type SubcategoryGroupCardProps = {
  group: SubcategoryGroup;
  highlighted: boolean;
  listBusy: boolean;
  /**
   * When true, this group is the active on-demand Sortable.
   * Parent ensures only one group is active (back-nav safety).
   */
  reorderActive: boolean;
  scrollableRef: AnimatedRef<Animated.ScrollView>;
  onMeasureY: (categoryId: string, y: number) => void;
  onAdd: (categoryId: string) => void;
  onPressSub: (row: Subcategory) => void;
  onStartReorder: (categoryId: string) => void;
  onEndReorder: () => void;
  onDragEnd: (
    categoryId: string,
    params: SortableGridDragEndParams<Subcategory>,
  ) => void;
};

function SubcategoryGroupCardInner({
  group,
  highlighted,
  listBusy,
  reorderActive,
  scrollableRef,
  onMeasureY,
  onAdd,
  onPressSub,
  onStartReorder,
  onEndReorder,
  onDragEnd,
}: SubcategoryGroupCardProps) {
  const { category, subs } = group;
  const categoryEmoji = useMemo(
    () => resolveMasterEmoji(category.icon),
    [category.icon],
  );
  const subCountLabel =
    subs.length === 0
      ? 'No subcategories'
      : `${subs.length} subcategor${subs.length === 1 ? 'y' : 'ies'}`;

  const handleDragEnd = useCallback(
    (params: SortableGridDragEndParams<Subcategory>) => {
      onDragEnd(category.id, params);
    },
    [category.id, onDragEnd],
  );

  const handleAdd = useCallback(() => {
    if (!listBusy) onAdd(category.id);
  }, [listBusy, onAdd, category.id]);

  const handleRequestReorder = useCallback(() => {
    onStartReorder(category.id);
  }, [onStartReorder, category.id]);

  return (
    <View
      style={[
        styles.categoryBox,
        highlighted && styles.categoryBoxHighlight,
        reorderActive && styles.categoryBoxReordering,
      ]}
      onLayout={(e) => {
        onMeasureY(category.id, e.nativeEvent.layout.y);
      }}
    >
      <View style={styles.categoryHeader}>
        <View style={styles.categoryHeaderBody}>
          <View style={styles.categoryTitleBlock}>
            <View style={styles.categoryTitleRow}>
              {categoryEmoji ? <LeadingEmoji emoji={categoryEmoji} /> : null}
              <TitleAboveSubtext style={styles.categoryTitle} numberOfLines={1}>
                {category.name}
              </TitleAboveSubtext>
            </View>
            <Subtext style={styles.categorySubCount} numberOfLines={1}>
              {subCountLabel}
            </Subtext>
          </View>
          <ManageOriginChip
            label={category.kind === 'income' ? 'Income' : 'Expense'}
            variant={category.kind === 'income' ? 'income' : 'expense'}
          />
        </View>
        <AppPressable
          accessibilityRole="button"
          accessibilityLabel={`Add subcategory under ${category.name}`}
          onPress={handleAdd}
          disabled={listBusy || reorderActive}
          hitSlop={8}
          style={({ pressed }) => [
            styles.groupAddBtn,
            pressed && styles.groupAddBtnPressed,
          ]}
        >
          <View style={styles.groupAddRing} pointerEvents="none">
            <Ionicons name="add" size={20} color={colors.primaryBright} />
          </View>
        </AppPressable>
      </View>

      <ManageSortableList
        embedded
        compact
        reorderMode="on-demand"
        reorderActive={reorderActive}
        onRequestReorder={handleRequestReorder}
        onEndReorder={onEndReorder}
        scrollableRef={scrollableRef}
        data={subs}
        keyExtractor={getId}
        busy={listBusy}
        onDragEnd={handleDragEnd}
        onPressItem={onPressSub}
        rowChrome={rowChrome}
        empty={emptySubs}
        renderBody={renderSubBody}
      />
    </View>
  );
}

export const SubcategoryGroupCard = memo(SubcategoryGroupCardInner);
