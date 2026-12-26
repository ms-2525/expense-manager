/**
 * Drill transaction list body shared by the full-page drill routes and the
 * landscape cash-flow calendar pane. Paging + Back-from-detail scroll restore
 * stay here; callers own the page/pane chrome.
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  type StyleProp,
  type ViewStyle,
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
import { colors, fonts, fontSize, layout, space } from '@/ui/theme/tokens';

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

export type TransactionDrillListProps = {
  title: string;
  /** Civil ISO for cash-flow day lists. */
  titleDateIso?: string | null;
  subtitle: string;
  currencySymbol: string;
  amountDisplayFormat: AmountDisplayFormat;
  dateDisplayFormat: DateDisplayFormat;
  /** When set, drill cards use account-scope transfer signing. */
  accountFilterId?: string | null;
  /** Full sorted lines — this list pages them. Do not pre-slice. */
  transactions: AnalysisLine[];
  /** Statement Show all: Paid then Cycle charges groups. */
  lineGroups?: AnalysisSheetLineGroup<AnalysisLine>[];
  onPressTransaction: (transactionId: string) => void;
  /** `page` is full-width inside Screen; `hosted` sits in the landscape pane. */
  variant?: 'page' | 'hosted';
  /** Hosted pane renders the title inside the list; full page uses stack header. */
  showTitle?: boolean;
  /** Budget / statement lists: day pills + compact hint line. */
  groupByDay?: boolean;
  /** Budget / statement title emoji (hosted pane). */
  titleIcon?: string | null;
  /** Budget / statement: one subtitle · count hint line. */
  compactHeader?: boolean;
  /** Landscape hosted pane: restore scroll + Load next after Back from detail. */
  restoreFrom?: AnalysisSheetTxnRestore | null;
  /** Reports the current scroll + Load next snapshot (parent owns restore). */
  onSnapshotChange?: (snapshot: AnalysisSheetTxnRestore) => void;
  style?: StyleProp<ViewStyle>;
};

export function TransactionDrillList({
  title,
  titleDateIso = null,
  subtitle,
  currencySymbol,
  amountDisplayFormat,
  dateDisplayFormat,
  accountFilterId = null,
  transactions,
  lineGroups,
  onPressTransaction,
  variant = 'page',
  showTitle = false,
  groupByDay = false,
  titleIcon = null,
  compactHeader = false,
  restoreFrom = null,
  onSnapshotChange,
  style,
}: TransactionDrillListProps) {
  const [visibleLimit, setVisibleLimit] = useState(() => {
    const requested = restoreFrom?.visibleLimit;
    return requested != null && Number.isFinite(requested) && requested > 0
      ? requested
      : ANALYSIS_SHEET_PAGE_SIZE;
  });
  const scrollRef = useRef<ScrollView>(null);
  const scrollYRef = useRef(0);
  const contentHeightRef = useRef<number | null>(null);
  const restoreRef = useRef<AnalysisSheetTxnRestore | null>(restoreFrom);

  const grouped = lineGroups != null && lineGroups.length > 0;
  const listByDay = groupByDay || grouped;

  const sourceRows = useMemo(
    () =>
      lineGroups != null
        ? lineGroups.flatMap((group) => [...group.transactions])
        : transactions,
    [lineGroups, transactions],
  );

  // Only a pending Back-from-detail snapshot keeps a larger Load-next window.
  useEffect(() => {
    const pending = restoreRef.current;
    if (!pending) return;
    setVisibleLimit(
      analysisSheetLimitAfterListChange(
        pending,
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

  const reportSnapshot = useCallback(
    (limitValue: number) => {
      onSnapshotChange?.(
        captureAnalysisSheetTxnRestore(scrollYRef.current, limitValue),
      );
    },
    [onSnapshotChange],
  );

  const reportedLimitRef = useRef(visibleLimit);
  useEffect(() => {
    if (reportedLimitRef.current === visibleLimit) return;
    reportedLimitRef.current = visibleLimit;
    reportSnapshot(visibleLimit);
  }, [reportSnapshot, visibleLimit]);

  const handleScroll = useCallback(
    (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      scrollYRef.current = event.nativeEvent.contentOffset.y;
      reportSnapshot(visibleLimit);
    },
    [reportSnapshot, visibleLimit],
  );

  const tryRestoreScroll = useCallback(
    (contentHeight?: number) => {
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
    [visibleLimit],
  );

  const handleContentSizeChange = useCallback(
    (_width: number, height: number) => {
      contentHeightRef.current = height;
      tryRestoreScroll(height);
    },
    [tryRestoreScroll],
  );

  // Retry after a live reload changes the rows while a Back restore is pending.
  useEffect(() => {
    if (contentHeightRef.current == null) return;
    tryRestoreScroll(contentHeightRef.current);
  }, [transactions, lineGroups, visibleLimit, tryRestoreScroll]);

  const handlePressTransaction = useCallback(
    (transactionId: string) => {
      const snapshot = captureAnalysisSheetTxnRestore(
        scrollYRef.current,
        visibleLimit,
      );
      restoreRef.current = snapshot;
      onSnapshotChange?.(snapshot);
      onPressTransaction(transactionId);
    },
    [onPressTransaction, onSnapshotChange, visibleLimit],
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

  const header = showTitle ? (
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
    </>
  ) : (
    <View style={styles.pageHead}>
      {dayIso ? (
        <View style={styles.dayHintRow}>
          <Text style={styles.dayRelativeParen}>(</Text>
          <RelativeDayHint iso={dayIso} />
          <Text style={styles.dayRelativeParen}>)</Text>
          {countLabel ? (
            <Text style={styles.pageHint}> · {countLabel}</Text>
          ) : null}
        </View>
      ) : compactHeader ? (
        compactHint.length > 0 ? (
          <Text style={styles.pageHintCompact}>{compactHint}</Text>
        ) : null
      ) : (
        <>
          {subtitle.trim().length > 0 ? (
            <Text style={styles.pageHint}>{subtitle}</Text>
          ) : null}
          {countLabel ? (
            <Text style={styles.pageHint}>{countLabel}</Text>
          ) : null}
        </>
      )}
    </View>
  );

  return (
    <ScrollView
      ref={scrollRef}
      style={[styles.scroll, style]}
      contentContainerStyle={
        variant === 'hosted' ? styles.hostedContent : styles.pageContent
      }
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
      onScroll={handleScroll}
      scrollEventThrottle={16}
      onContentSizeChange={handleContentSizeChange}
    >
      {header}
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
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: {
    flex: 1,
  },
  pageContent: {
    paddingBottom: layout.screenBottomPadding,
  },
  hostedContent: {
    paddingTop: space[16],
    paddingBottom: space[16],
    paddingHorizontal: layout.screenHorizontalPadding,
  },
  pageHead: {
    paddingTop: space[8],
  },
  pageHint: {
    fontFamily: fonts.regular,
    fontSize: fontSize.sm,
    color: colors.textSoft,
    marginBottom: space[2],
  },
  pageHintCompact: {
    fontFamily: fonts.regular,
    fontSize: fontSize.sm,
    color: colors.textSoft,
    marginBottom: space[4],
  },
  dayHintRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    flexWrap: 'wrap',
    marginBottom: space[2],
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
  subtitleAboveCount: {
    marginBottom: space[2],
  },
  /**
   * Bleed like LedgerDaySectionList so cards keep the default 12px inset
   * and LedgerTxnDivider uses the same horizontal margins as the tab.
   */
  list: {
    marginTop: space[8],
    marginHorizontal: -layout.screenHorizontalPadding,
    backgroundColor: colors.background,
  },
  listCompact: { marginTop: 0 },
});
