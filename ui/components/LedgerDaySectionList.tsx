/**
 * Shared day-sectioned transaction list chrome (account ledger + Global tab).
 * Overlay drill lists reuse {@link LedgerTxnDivider} / {@link LedgerTxnRows}
 * so they do not invent a gapped well on overlay `surface`.
 */

import {
  Fragment,
  forwardRef,
  type ReactElement,
  type ReactNode,
  type Ref,
} from 'react';
import {
  Platform,
  SectionList,
  Text,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  type RefreshControlProps,
  type SectionListProps,
  StyleSheet,
  View,
  type ViewStyle,
} from 'react-native';

import type { AmountDisplayFormat } from '@/domain/money';
import type { LedgerDaySection, LedgerDaySectionLine } from '@/ui/components/ledgerDaySections';
import { LedgerDaySectionHeader } from '@/ui/components/LedgerDaySectionHeader';
import { MoneyPolarityPill } from '@/ui/components/MoneyPolarityPill';
import { signedCashFlowAmountDisplay } from '@/ui/presentation';
import {
  colors,
  fonts,
  fontSize,
  layout,
  space,
} from '@/ui/theme/tokens';

type LedgerDaySectionListProps<T extends LedgerDaySectionLine> = {
  sections: LedgerDaySection<T>[];
  keyExtractor: (item: T) => string;
  renderItem: (info: { item: T }) => ReactElement | null;
  currencySymbol: string;
  amountDisplayFormat: AmountDisplayFormat;
  ListHeaderComponent?: SectionListProps<T>['ListHeaderComponent'];
  ListEmptyComponent?: SectionListProps<T>['ListEmptyComponent'];
  ListFooterComponent?: SectionListProps<T>['ListFooterComponent'];
  contentContainerStyle?: ViewStyle | ViewStyle[];
  style?: ViewStyle | ViewStyle[];
  onScroll?: (e: NativeSyntheticEvent<NativeScrollEvent>) => void;
  onContentSizeChange?: (width: number, height: number) => void;
  scrollEventThrottle?: number;
  /** When true, list bleeds horizontally like account ledger txn list. */
  bleedHorizontal?: boolean;
  /** Day header totals mode — import preview + catch-up use type counts. */
  dayTotalsDensity?: 'inline' | 'typeCounts';
  refreshControl?: ReactElement<RefreshControlProps>;
};

function LedgerDaySectionListInner<T extends LedgerDaySectionLine>(
  {
    sections,
    keyExtractor,
    renderItem,
    currencySymbol,
    amountDisplayFormat,
    ListHeaderComponent,
    ListEmptyComponent,
    ListFooterComponent,
    contentContainerStyle,
    style,
    onScroll,
    onContentSizeChange,
    scrollEventThrottle = 16,
    bleedHorizontal = false,
    dayTotalsDensity = 'inline',
    refreshControl,
  }: LedgerDaySectionListProps<T>,
  ref: Ref<SectionList<T>>,
) {
  return (
    <SectionList
      ref={ref}
      style={[bleedHorizontal ? styles.listBleed : null, style]}
      sections={sections}
      keyExtractor={keyExtractor}
      stickySectionHeadersEnabled={false}
      // Search / link picker: first tap on a row must select, not only dismiss keyboard.
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
      overScrollMode="never"
      onScroll={onScroll}
      onContentSizeChange={onContentSizeChange}
      scrollEventThrottle={scrollEventThrottle}
      ListHeaderComponent={ListHeaderComponent}
      ListEmptyComponent={ListEmptyComponent}
      ListFooterComponent={ListFooterComponent}
      contentContainerStyle={contentContainerStyle}
      refreshControl={refreshControl}
      // Virtualization defaults are too greedy for dense ledger cards and
      // fight scroll animations on mid-range Android.
      initialNumToRender={8}
      maxToRenderPerBatch={6}
      windowSize={7}
      updateCellsBatchingPeriod={50}
      removeClippedSubviews={Platform.OS === 'android'}
      renderSectionHeader={({ section }) => (
        <View>
          {section.groupLabel ? (
            <LedgerGroupLabel
              title={section.groupLabel}
              amountMinor={section.groupAmountMinor}
              currencySymbol={currencySymbol}
              amountDisplayFormat={amountDisplayFormat}
            />
          ) : null}
          <LedgerDaySectionHeader
            title={section.title}
            totals={section.totals}
            currencySymbol={currencySymbol}
            amountDisplayFormat={amountDisplayFormat}
            totalsDensity={dayTotalsDensity}
          />
        </View>
      )}
      ItemSeparatorComponent={LedgerTxnDivider}
      renderItem={renderItem}
    />
  );
}

export function LedgerGroupLabel({
  title,
  amountMinor,
  currencySymbol,
  amountDisplayFormat,
}: {
  title: string;
  amountMinor?: number;
  currencySymbol: string;
  amountDisplayFormat: AmountDisplayFormat;
}) {
  const amount =
    amountMinor != null
      ? signedCashFlowAmountDisplay(
          amountMinor,
          currencySymbol,
          amountDisplayFormat,
        )
      : null;

  return (
    <View
      style={styles.groupLabelRow}
      accessibilityRole="header"
      accessibilityLabel={amount ? `${title} ${amount.text}` : title}
    >
      <Text style={styles.groupLabel}>{title}</Text>
      {amount != null && amountMinor != null ? (
        <MoneyPolarityPill text={amount.text} minor={amountMinor} />
      ) : null}
    </View>
  );
}

/**
 * Hairline between ledger cards — same weights as the Global Transactions tab.
 * Overlay sheets that cannot nest SectionList must use this (or
 * {@link LedgerTxnRows}), not `gap` on overlay `surface`.
 */
export function LedgerTxnDivider() {
  return <View style={styles.txnDivider} />;
}

/**
 * Map cards with {@link LedgerTxnDivider} between them (not after the last).
 * Use inside overlay ScrollViews — do not nest {@link LedgerDaySectionList}.
 */
export function LedgerTxnRows<T>({
  items,
  keyExtractor,
  renderItem,
}: {
  items: readonly T[];
  keyExtractor: (item: T, index: number) => string;
  renderItem: (item: T, index: number) => ReactElement | null;
}) {
  return (
    <>
      {items.map((item, index) => (
        <Fragment key={keyExtractor(item, index)}>
          {index > 0 ? <LedgerTxnDivider /> : null}
          {renderItem(item, index)}
        </Fragment>
      ))}
    </>
  );
}

export const LedgerDaySectionList = forwardRef(LedgerDaySectionListInner) as <
  T extends LedgerDaySectionLine,
>(
  props: LedgerDaySectionListProps<T> & {
    ref?: Ref<SectionList<T>>;
  },
) => ReactElement | null;

/**
 * Wrap `ListEmptyComponent` when `bleedHorizontal` is set — restores Screen L/R inset.
 */
export function LedgerDaySectionListEmpty({
  children,
}: {
  children: ReactNode;
}) {
  return <View style={styles.emptyInset}>{children}</View>;
}

const styles = StyleSheet.create({
  listBleed: {
    marginHorizontal: -layout.screenHorizontalPadding,
  },
  txnDivider: {
    height: StyleSheet.hairlineWidth * 2,
    backgroundColor: colors.dividerSoft,
    marginHorizontal: layout.screenHorizontalPadding + space[12],
    marginVertical: space[6],
  },
  emptyInset: {
    paddingHorizontal: layout.screenHorizontalPadding,
  },
  groupLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    flexWrap: 'wrap',
    gap: space[8],
    paddingTop: space[16],
    paddingBottom: space[8],
    paddingHorizontal: layout.screenHorizontalPadding,
  },
  groupLabel: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.base,
    color: colors.textMuted,
  },
});
