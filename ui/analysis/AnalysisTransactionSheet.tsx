import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from 'react-native';

import type { AnalysisLine } from '@/domain/analysis';
import { analysisFormToCashflowDisplayMinor } from '@/domain/analysis';
import {
  formatIsoForDisplay,
  formatRelativeDayFromTodayLabel,
  type DateDisplayFormat,
} from '@/domain/dates';
import type { AmountDisplayFormat, LedgerListScope } from '@/domain/money';
import { globalListDayTotalsFromSignedRows } from '@/domain/money';
import { HeaderIconButton } from '@/ui/components/AppHeader';
import { CenteredOverlay } from '@/ui/components/CenteredOverlay';
import { EmptyState } from '@/ui/components/EmptyState';
import { LeadingEmoji } from '@/ui/components/LeadingEmoji';
import { LedgerLoadNextButton } from '@/ui/components/LedgerLoadNextButton';
import {
  buildDaySections,
  buildGroupedDaySections,
} from '@/ui/components/ledgerDaySections';
import { LedgerDaySectionHeader } from '@/ui/components/LedgerDaySectionHeader';
import {
  LedgerDaySectionListEmpty,
  LedgerGroupLabel,
  LedgerTxnRows,
} from '@/ui/components/LedgerDaySectionList';
import { GlobalTransactionLedgerCard } from '@/ui/components/GlobalTransactionLedgerCard';
import { RelativeDayHint } from '@/ui/components/RelativeDayHint';
import { selectSheetStyles } from '@/ui/components/selectSheetStyles';
import { resolveMasterEmoji } from '@/ui/emoji/masterEmoji';
import { useReopenSheetAfterManageGear } from '@/ui/hooks/useReopenSheetAfterManageGear';
import { colors, fonts, fontSize, layout, radii, space } from '@/ui/theme/tokens';

import { analysisLineToLedgerCard } from './analysisLineToLedgerCard';
import {
  ANALYSIS_SHEET_PAGE_SIZE,
  analysisSheetCountLabel,
  analysisSheetHasMore,
  analysisSheetNextLimit,
  analysisSheetSliceLineGroups,
  analysisSheetVisibleLimit,
  type AnalysisSheetLineGroup,
} from './analysisSheetPaging';
import {
  analysisSheetLimitAfterListChange,
  analysisSheetRestoreScrollY,
  captureAnalysisSheetTxnRestore,
  type AnalysisSheetTxnRestore,
} from './analysisSheetTxnRestore';

/**
 * Sheet body: same L/R as select sheets / Screen (`layout.screenHorizontalPadding`).
 * The list then bleeds like {@link LedgerDaySectionList} `bleedHorizontal` so
 * cards + {@link LedgerTxnDivider} sit on the Screen canvas, not overlay `surface`.
 */
const SHEET_BODY_PAD_H = layout.screenHorizontalPadding;

type Props = {
  visible: boolean;
  title: string;
  /**
   * Civil ISO for cash-flow day sheets. When set, the title uses the profile
   * date format + weekday, and a RelativeDayHint (same as new transaction).
   */
  titleDateIso?: string | null;
  subtitle: string;
  currencySymbol: string;
  amountDisplayFormat: AmountDisplayFormat;
  /** Profile date format — same labels as detail linked cards. */
  dateDisplayFormat: DateDisplayFormat;
  /** When set, drill cards use account-scope transfer signing. */
  accountFilterId?: string | null;
  /** Full sorted analysis lines — this sheet pages them. Do not pre-slice. */
  transactions: AnalysisLine[];
  /**
   * Statement **Show all**: Paid then Cycle charges. Rows still come from
   * `transactions` (flatten of these groups). Hub / Budget omit this.
   */
  lineGroups?: AnalysisSheetLineGroup<AnalysisLine>[];
  onClose: () => void;
  /**
   * Show this sheet again after Back from a tapped transaction.
   * Parent must pass rebuilt `transactions` for the same tap (not a snapshot).
   * Scroll + Load next are restored inside this sheet.
   */
  onReopen: () => void;
  onPressTransaction: (transactionId: string) => void;
  /**
   * Sticky actions under the list (Budget **Edit budget**).
   * Analysis hosts omit this. Ignored when `hosted`.
   */
  footer?: ReactNode;
  /**
   * Render the list inside an already-open overlay (landscape calendar Modal).
   * Do not wrap in CenteredOverlay — that would nest Modals.
   */
  hosted?: boolean;
  /**
   * Budget lists only: Transactions-tab day pills inside this overlay scroll.
   * Analysis hosts omit this (stay flat amount-desc). Do not nest SectionList.
   */
  groupByDay?: boolean;
  /**
   * Category / sub emoji on the title (Budget). Analysis hosts omit this.
   */
  titleIcon?: string | null;
  /**
   * Budget lists only: tighter title stack (one hint line, less pad).
   * Analysis hosts omit this so hub/report drills stay unchanged.
   */
  compactHeader?: boolean;
};

/**
 * Drill sheet: same ledger chrome as the Transactions tab
 * ({@link GlobalTransactionLedgerCard} + {@link LedgerTxnRows} dividers on
 * `colors.background`). Do not gap cards on overlay `surface`.
 * Dates use {@link formatIsoForDisplay} like transaction-detail linked cards.
 */
export function AnalysisTransactionSheet({
  visible,
  title,
  titleDateIso = null,
  subtitle,
  currencySymbol,
  amountDisplayFormat,
  dateDisplayFormat,
  accountFilterId = null,
  transactions,
  lineGroups,
  onClose,
  onReopen,
  onPressTransaction,
  footer,
  hosted = false,
  groupByDay = false,
  titleIcon = null,
  compactHeader = false,
}: Props) {
  // Same close → push → Back reopen as picker Manage gears (do not leave
  // this Modal up while the transaction stack screen mounts).
  const { pressSheetGear } = useReopenSheetAfterManageGear(onReopen, onClose);
  const [visibleLimit, setVisibleLimit] = useState(ANALYSIS_SHEET_PAGE_SIZE);
  const scrollRef = useRef<ScrollView>(null);
  const scrollYRef = useRef(0);
  const restoreRef = useRef<AnalysisSheetTxnRestore | null>(null);

  const grouped = lineGroups != null && lineGroups.length > 0;
  const listByDay = groupByDay || grouped;

  const sourceRows = useMemo(
    () =>
      lineGroups != null
        ? lineGroups.flatMap((group) => [...group.transactions])
        : transactions,
    [lineGroups, transactions],
  );

  useEffect(() => {
    setVisibleLimit(
      analysisSheetLimitAfterListChange(
        restoreRef.current,
        sourceRows.length,
        ANALYSIS_SHEET_PAGE_SIZE,
      ),
    );
  }, [transactions, lineGroups, sourceRows.length]);

  const total = sourceRows.length;
  const limit = analysisSheetVisibleLimit(total, visibleLimit);
  const pageRows = sourceRows.slice(0, limit);
  const hasMore = analysisSheetHasMore(limit, total);
  const countLabel = analysisSheetCountLabel(limit, total);
  const dayTotals = useMemo(() => {
    if (!listByDay) return null;
    return globalListDayTotalsFromSignedRows(
      sourceRows.map((line) => ({
        transactionDate: line.transactionDate,
        type: line.type,
        amountMinor: analysisFormToCashflowDisplayMinor(
          line.type,
          line.amountMinor,
        ),
        categoryIsInvestment: line.categoryIsInvestment,
      })),
    );
  }, [listByDay, sourceRows]);
  const daySections = useMemo(() => {
    if (!listByDay || dayTotals == null) return null;
    if (lineGroups != null) {
      const visibleGroups = analysisSheetSliceLineGroups(lineGroups, limit);
      return buildGroupedDaySections(
        visibleGroups.map((group) => ({
          key: group.key,
          title: group.title,
          lines: group.transactions.map((line) => ({
            ...line,
            id: line.transactionId,
          })),
          totalMinor: group.totalMinor,
        })),
        dayTotals,
        dateDisplayFormat,
      );
    }
    return buildDaySections(
      pageRows.map((line) => ({ ...line, id: line.transactionId })),
      dayTotals,
      dateDisplayFormat,
    );
  }, [
    listByDay,
    dayTotals,
    lineGroups,
    limit,
    pageRows,
    dateDisplayFormat,
  ]);

  const loadMore = useCallback(() => {
    setVisibleLimit((current) => analysisSheetNextLimit(current, total));
  }, [total]);

  const handleScroll = useCallback(
    (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      scrollYRef.current = event.nativeEvent.contentOffset.y;
    },
    [],
  );

  const tryRestoreScroll = useCallback(
    (contentHeight?: number) => {
      if (!visible) return;
      const pending = restoreRef.current;
      if (!pending) return;
      const y = analysisSheetRestoreScrollY(pending);
      if (y <= 0) {
        restoreRef.current = null;
        return;
      }
      if (
        contentHeight != null &&
        contentHeight < y + 1 &&
        visibleLimit < pending.visibleLimit
      ) {
        return;
      }
      scrollRef.current?.scrollTo({ y, animated: false });
      restoreRef.current = null;
    },
    [visible, visibleLimit],
  );

  const handleContentSizeChange = useCallback(
    (_width: number, height: number) => {
      tryRestoreScroll(height);
    },
    [tryRestoreScroll],
  );

  const handleDismiss = useCallback(() => {
    restoreRef.current = null;
    scrollYRef.current = 0;
    setVisibleLimit(ANALYSIS_SHEET_PAGE_SIZE);
    onClose();
  }, [onClose]);

  const handlePressTransaction = useCallback(
    (transactionId: string) => {
      restoreRef.current = captureAnalysisSheetTxnRestore(
        scrollYRef.current,
        visibleLimit,
      );
      // Hosted list unmounts when the sheet closes — parent owns the
      // reopen gate so navigate is not cancelled.
      if (hosted) {
        onPressTransaction(transactionId);
        return;
      }
      pressSheetGear(() => onPressTransaction(transactionId));
    },
    [hosted, pressSheetGear, onPressTransaction, visibleLimit],
  );
  const ledgerScope: LedgerListScope =
    accountFilterId != null ? 'account' : 'global';

  const renderLedgerCard = (t: AnalysisLine, dateOnCard: boolean) => (
    <GlobalTransactionLedgerCard
      item={analysisLineToLedgerCard(t, accountFilterId)}
      ledgerScope={ledgerScope}
      currencySymbol={currencySymbol}
      amountDisplayFormat={amountDisplayFormat}
      dateLabel={
        dateOnCard
          ? formatIsoForDisplay(t.transactionDate, dateDisplayFormat)
          : null
      }
      onPress={() => handlePressTransaction(t.transactionId)}
    />
  );

  const dayIso =
    titleDateIso != null && titleDateIso.length >= 10 ? titleDateIso : null;
  const displayTitle = dayIso
    ? formatIsoForDisplay(dayIso, dateDisplayFormat)
    : title;
  const a11yTitle = dayIso
    ? `${displayTitle} · ${formatRelativeDayFromTodayLabel(dayIso)}`
    : displayTitle;
  const titleEmoji = resolveMasterEmoji(titleIcon);
  const compactHint = compactHeader
    ? [subtitle.trim(), countLabel].filter((part) => part.length > 0).join(' · ')
    : '';
  const bodyStyle = compactHeader ? styles.sheetBodyCompact : styles.sheetBody;

  const body = (
    <>
      {dayIso ? (
        <View
          style={styles.dayTitleRow}
          accessibilityRole="header"
          accessibilityLabel={a11yTitle}
        >
          <Text style={[selectSheetStyles.sheetTitle, styles.dayTitleText]}>
            {displayTitle}
          </Text>
          <Text style={styles.dayRelativeBullet}> · </Text>
          <Text style={styles.dayRelativeParen}>(</Text>
          <RelativeDayHint iso={dayIso} />
          <Text style={styles.dayRelativeParen}>)</Text>
        </View>
      ) : titleEmoji || compactHeader ? (
        <View
          style={[
            styles.plainTitleRow,
            compactHeader ? styles.plainTitleRowCompact : null,
          ]}
          accessibilityRole="header"
          accessibilityLabel={a11yTitle}
        >
          {titleEmoji ? <LeadingEmoji emoji={titleEmoji} /> : null}
          <Text
            style={[selectSheetStyles.sheetTitle, styles.plainTitleText]}
            numberOfLines={1}
          >
            {displayTitle}
          </Text>
        </View>
      ) : (
        <Text style={selectSheetStyles.sheetTitle}>{displayTitle}</Text>
      )}
      {compactHeader ? (
        compactHint.length > 0 ? (
          <Text style={[selectSheetStyles.sheetHint, styles.compactHint]}>
            {compactHint}
          </Text>
        ) : null
      ) : (
        <>
          {subtitle.trim().length > 0 ? (
            <Text
              style={[
                selectSheetStyles.sheetHint,
                countLabel ? styles.subtitleAboveCount : null,
              ]}
            >
              {subtitle}
            </Text>
          ) : null}
          {countLabel ? (
            <Text style={selectSheetStyles.sheetHint}>{countLabel}</Text>
          ) : null}
        </>
      )}

      <View style={[styles.list, compactHeader ? styles.listCompact : null]}>
        {total === 0 ? (
          <LedgerDaySectionListEmpty>
            <EmptyState
              icon="receipt-outline"
              title="No transactions"
              body="No transactions found for this selection."
            />
          </LedgerDaySectionListEmpty>
        ) : daySections != null ? (
          daySections.map((section) => (
            <View key={section.key}>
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
              />
              <LedgerTxnRows
                items={section.data}
                keyExtractor={(t) => t.transactionId}
                renderItem={(t) => renderLedgerCard(t, false)}
              />
            </View>
          ))
        ) : (
          <LedgerTxnRows
            items={pageRows}
            keyExtractor={(t) => t.transactionId}
            renderItem={(t) => renderLedgerCard(t, true)}
          />
        )}
      </View>
      {hasMore ? (
        <LedgerLoadNextButton
          bleedHorizontal={false}
          pageSize={ANALYSIS_SHEET_PAGE_SIZE}
          onPress={loadMore}
        />
      ) : null}
    </>
  );

  if (hosted) {
    if (!visible) return null;
    return (
      <View style={styles.hostedRoot}>
        <View style={styles.hostedHead}>
          <View style={styles.hostedHeadSpacer} />
          <HeaderIconButton
            icon="close"
            accessibilityLabel="Close transaction list"
            onPress={handleDismiss}
          />
        </View>
        <ScrollView
          ref={scrollRef}
          style={styles.hostedScroll}
          contentContainerStyle={bodyStyle}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator
          onScroll={handleScroll}
          scrollEventThrottle={16}
          onContentSizeChange={handleContentSizeChange}
        >
          {body}
        </ScrollView>
      </View>
    );
  }

  return (
    <CenteredOverlay
      visible={visible}
      onDismiss={handleDismiss}
      motionVariant="sheet"
      edgePaddingHorizontal={layout.screenHorizontalPadding}
      cardStyle={styles.overlayCard}
      bodyStyle={bodyStyle}
      footer={footer}
      scrollRef={scrollRef}
      onScroll={handleScroll}
      onContentSizeChange={handleContentSizeChange}
    >
      {body}
    </CenteredOverlay>
  );
}

const styles = StyleSheet.create({
  sheetBody: {
    paddingTop: space[16],
    paddingBottom: space[16],
    paddingHorizontal: SHEET_BODY_PAD_H,
  },
  /** Budget lists: drop the empty band above the title / first day pill. */
  sheetBodyCompact: {
    paddingTop: space[10],
    paddingBottom: space[12],
    paddingHorizontal: SHEET_BODY_PAD_H,
  },
  plainTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[10],
    marginBottom: space[12],
  },
  plainTitleRowCompact: {
    marginBottom: space[4],
  },
  plainTitleText: {
    flex: 1,
    minWidth: 0,
    marginBottom: 0,
  },
  compactHint: {
    marginBottom: space[6],
  },
  /** Date + (N days ago) on one line — same pattern as FieldLabel date + RelativeDayHint. */
  dayTitleRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'baseline',
    marginBottom: space[12],
  },
  /** Drop sheetTitle bottom margin — spacing is on dayTitleRow. */
  dayTitleText: {
    marginBottom: 0,
  },
  dayRelativeBullet: {
    fontFamily: fonts.bold,
    fontSize: fontSize.xl,
    color: colors.textMuted,
  },
  dayRelativeParen: {
    fontFamily: fonts.regular,
    fontSize: fontSize.sm,
    color: colors.accentPurple,
  },
  /** Same navy as Screen / Global Transactions — not overlay `surface`. */
  overlayCard: {
    backgroundColor: colors.background,
  },
  /**
   * Bleed like LedgerDaySectionList so cards keep the default 12px inset
   * and LedgerTxnDivider uses the same horizontal margins as the tab.
   */
  list: {
    marginTop: space[8],
    marginHorizontal: -SHEET_BODY_PAD_H,
    backgroundColor: colors.background,
  },
  listCompact: { marginTop: 0 },
  /** Keep the count line tight under the period / scope hint. */
  subtitleAboveCount: {
    marginBottom: space[2],
  },
  hostedRoot: {
    flex: 1,
    minHeight: 0,
    borderRadius: radii.md,
    overflow: 'hidden',
    borderWidth: 1.5,
    borderColor: colors.strokeStrong,
    backgroundColor: colors.background,
  },
  hostedHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    paddingHorizontal: space[8],
    paddingTop: space[8],
  },
  hostedHeadSpacer: {
    flex: 1,
  },
  hostedScroll: {
    flex: 1,
    minHeight: 0,
  },
});
