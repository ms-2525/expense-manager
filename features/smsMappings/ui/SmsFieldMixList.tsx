/**
 * Mixed values one per line with counts. More than three shows three plus
 * a Show more popup with the full list (suggestion cards, mapped compare,
 * and the mapping editor all use this).
 */

import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { AppPressable } from '@/ui/components/AppPressable';
import { Button } from '@/ui/components/Button';
import { CenteredOverlay } from '@/ui/components/CenteredOverlay';
import {
  OverlaySheetFooter,
  selectSheetStyles,
} from '@/ui/components/selectSheetStyles';
import { colors, fonts, fontSize, space } from '@/ui/theme/tokens';

import type { SmsMixItem } from './smsSuggestionsModel';

const MAX_VISIBLE_MIX = 3;

type Props = {
  items: readonly SmsMixItem[];
  /** Popup title, e.g. `Category · SWIGGY`. */
  title: string;
};

export function SmsFieldMixList({ items, title }: Props) {
  const [showAll, setShowAll] = useState(false);

  if (items.length === 0) return null;

  const extra = items.length > MAX_VISIBLE_MIX;
  const shown = extra ? items.slice(0, MAX_VISIBLE_MIX) : items;
  const rest = items.length - shown.length;

  return (
    <>
      <View style={styles.list}>
        {shown.map((item, index) => (
          <MixLine key={`${item.label}-${index}`} item={item} />
        ))}
      </View>
      {extra ? (
        <AppPressable
          accessibilityRole="button"
          accessibilityLabel={`Show all ${title}`}
          onPress={() => setShowAll(true)}
          hitSlop={6}
        >
          <Text style={styles.more}>Show {rest} more</Text>
        </AppPressable>
      ) : null}

      <CenteredOverlay
        visible={showAll}
        onDismiss={() => setShowAll(false)}
        bodyStyle={selectSheetStyles.sheet}
        footer={
          <OverlaySheetFooter>
            <Button
              variant="secondary"
              label="Close"
              onPress={() => setShowAll(false)}
            />
          </OverlaySheetFooter>
        }
      >
        <Text style={selectSheetStyles.sheetTitle}>{title}</Text>
        <View style={styles.list}>
          {items.map((item, index) => (
            <MixLine key={`${item.label}-${index}`} item={item} popup />
          ))}
        </View>
      </CenteredOverlay>
    </>
  );
}

function MixLine({ item, popup = false }: { item: SmsMixItem; popup?: boolean }) {
  return (
    <View style={styles.line}>
      <Text style={[styles.name, popup && styles.namePopup]} numberOfLines={2}>
        {item.label}
      </Text>
      <Text style={styles.count}>{item.count}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  list: {
    marginTop: space[4],
    gap: space[2],
  },
  line: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: space[8],
  },
  name: {
    flex: 1,
    fontFamily: fonts.medium,
    fontSize: fontSize.sm,
    color: colors.textSoft,
    minWidth: 0,
  },
  namePopup: {
    fontSize: fontSize.base,
    color: colors.textPrimary,
  },
  count: {
    fontFamily: fonts.bold,
    fontSize: fontSize.sm,
    color: colors.textMuted,
  },
  more: {
    marginTop: space[4],
    fontFamily: fonts.bold,
    fontSize: fontSize.sm,
    color: colors.primaryInk,
  },
});
