/**
 * Cap buckets block for Cashback amount report.
 */

import { Ionicons } from '@expo/vector-icons';
import { useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import {
  formatIsoRangeForDisplay,
  type DateDisplayFormat,
} from '@/domain/dates';
import { formatMoneyMinor, formatPercentLabel } from '@/domain/money';
import type { AmountDisplayFormat } from '@/domain/money';
import type { Account } from '@/storage/local';
import { AppPressable } from '@/ui/components/AppPressable';
import { LedgerCashbackPill } from '@/ui/components/LedgerCashbackPill';
import { MoneyText } from '@/ui/components/MoneyText';
import { analysisMatrixRowAlign } from '@/ui/analysis/analysisMatrixChrome';
import { analysisPanelStyles } from '@/ui/analysis/analysisPanelStyles';
import {
  colors,
  fonts,
  fontSize,
  iconSize,
  radii,
  space,
} from '@/ui/theme/tokens';

import { formatCashbackCapPeriodKindLabel } from '../domain';
import type { CashbackCapBucket, CashbackCapBucketSlice } from '../domain';

type Props = {
  buckets: readonly CashbackCapBucket[];
  accounts: readonly Account[];
  currencySymbol: string;
  amountDisplayFormat: AmountDisplayFormat;
  dateDisplayFormat: DateDisplayFormat;
  onEditReversal: (bucket: CashbackCapBucket) => void;
};

function moneyLabel(
  minor: number,
  currencySymbol: string,
  amountDisplayFormat: AmountDisplayFormat,
): string {
  return formatMoneyMinor(minor, currencySymbol, amountDisplayFormat).text;
}

type MatrixRow = {
  key: string;
  label: string;
  current: boolean;
  total: boolean;
  rawMinor: number;
  reversalMinor: number;
  netMinor: number;
};

const MATRIX_COLS = [
  { key: 'raw', label: 'Raw', field: 'rawMinor' },
  { key: 'rev', label: 'Rev', field: 'reversalMinor' },
  { key: 'net', label: 'Net', field: 'netMinor' },
] as const;

function CapBucketCard({
  bucket,
  accountName,
  currencySymbol,
  amountDisplayFormat,
  dateDisplayFormat,
  onEditReversal,
}: {
  bucket: CashbackCapBucket;
  accountName: string;
  currencySymbol: string;
  amountDisplayFormat: AmountDisplayFormat;
  dateDisplayFormat: DateDisplayFormat;
  onEditReversal: (bucket: CashbackCapBucket) => void;
}) {
  const periodRange = formatIsoRangeForDisplay(
    bucket.periodStartIso,
    bucket.periodEndIso,
    dateDisplayFormat,
  );
  const periodKind = formatCashbackCapPeriodKindLabel(bucket.periodKind);

  return (
    <AppPressable
      onPress={() => onEditReversal(bucket)}
      accessibilityRole="button"
      accessibilityLabel={`Edit reversal for ${accountName}`}
      style={styles.card}
    >
      <View style={styles.cardMain}>
        <View style={styles.story}>
          <Text style={styles.accountName} numberOfLines={1}>
            {accountName}
          </Text>
          <View style={styles.pillRow}>
            {bucket.percentBps.map((bp, index) => (
              <View key={`${bp}-${index}`} style={styles.pillGroup}>
                {index > 0 ? <Text style={styles.pillSep}>+</Text> : null}
                <LedgerCashbackPill label={formatPercentLabel(bp)} />
              </View>
            ))}
          </View>
          <Text style={styles.periodLine} numberOfLines={2}>
            <Text style={styles.periodKind}>{periodKind}</Text>
            <Text style={styles.periodDot}> · </Text>
            <Text style={styles.periodRange}>{periodRange}</Text>
          </Text>
        </View>
        <View style={styles.capCol}>
          <Text style={styles.capAmount} numberOfLines={1}>
            {moneyLabel(bucket.capMinor, currencySymbol, amountDisplayFormat)}
          </Text>
          <Text style={styles.capLabel}>Cap</Text>
        </View>
      </View>

      <CapBucketMatrix
        bucket={bucket}
        dateDisplayFormat={dateDisplayFormat}
        currencySymbol={currencySymbol}
        amountDisplayFormat={amountDisplayFormat}
      />
    </AppPressable>
  );
}

function sliceRowLabel(
  slice: CashbackCapBucketSlice,
  dateDisplayFormat: DateDisplayFormat,
): string {
  if (slice.kind === 'window') return 'Current Period';
  return formatIsoRangeForDisplay(
    slice.startIso,
    slice.endIso,
    dateDisplayFormat,
  );
}

function capBucketMatrixRows(
  bucket: CashbackCapBucket,
  dateDisplayFormat: DateDisplayFormat,
): MatrixRow[] {
  const rows: MatrixRow[] = [
    {
      key: 'total',
      label: 'Total',
      current: false,
      total: true,
      rawMinor: bucket.rawMinor,
      reversalMinor: bucket.reversalMinor,
      netMinor: bucket.netMinor,
    },
  ];
  for (const slice of bucket.slices) {
    const coversWholePeriod =
      slice.kind === 'window' &&
      slice.startIso === bucket.periodStartIso &&
      slice.endIso === bucket.periodEndIso;
    if (coversWholePeriod) continue;
    rows.push({
      key: `${slice.kind}|${slice.startIso}`,
      label: sliceRowLabel(slice, dateDisplayFormat),
      current: slice.kind === 'window',
      total: false,
      rawMinor: slice.rawMinor,
      reversalMinor: slice.reversalMinor,
      netMinor: slice.netMinor,
    });
  }
  return rows;
}

function CapBucketMatrix({
  bucket,
  dateDisplayFormat,
  currencySymbol,
  amountDisplayFormat,
}: {
  bucket: CashbackCapBucket;
  dateDisplayFormat: DateDisplayFormat;
  currencySymbol: string;
  amountDisplayFormat: AmountDisplayFormat;
}) {
  const rows = capBucketMatrixRows(bucket, dateDisplayFormat);
  return (
    <View style={styles.grid}>
      <View style={styles.headerRow}>
        <View style={[styles.labelCol, styles.headCell]} />
        {MATRIX_COLS.map((col) => (
          <View key={col.key} style={styles.metricCol}>
            <View style={styles.headCell}>
              <Text style={styles.colHeadText}>{col.label}</Text>
            </View>
          </View>
        ))}
      </View>
      {rows.map((row) => (
        <View key={row.key} style={styles.bodyRow}>
          <View style={[styles.labelCol, styles.bodyCell]}>
            <Text
              style={[
                styles.rowLabel,
                row.current && styles.rowLabelCurrent,
                row.total && styles.rowLabelTotal,
              ]}
              numberOfLines={2}
            >
              {row.label}
            </Text>
          </View>
          {MATRIX_COLS.map((col) => (
            <View key={col.key} style={styles.metricCol}>
              <View style={styles.bodyCell}>
                <MoneyText
                  minor={row[col.field]}
                  currencySymbol={currencySymbol}
                  amountDisplayFormat={amountDisplayFormat}
                  style={[
                    styles.cellAmount,
                    col.key === 'net' && styles.cellAmountNet,
                    row.total && styles.cellAmountTotal,
                  ]}
                  numberOfLines={1}
                />
              </View>
            </View>
          ))}
        </View>
      ))}
    </View>
  );
}

export function CashbackCapBucketsSection({
  buckets,
  accounts,
  currencySymbol,
  amountDisplayFormat,
  dateDisplayFormat,
  onEditReversal,
}: Props) {
  const [collapsed, setCollapsed] = useState(buckets.length > 1);

  const accountNames = useMemo(() => {
    const map = new Map<string, string>();
    for (const account of accounts) {
      map.set(account.id, account.name);
    }
    return map;
  }, [accounts]);

  if (buckets.length === 0) return null;

  const bucketCountLabel = `${buckets.length} bucket${buckets.length === 1 ? '' : 's'}`;

  return (
    <View style={[analysisPanelStyles.panel, styles.panel]}>
      <AppPressable
        accessibilityRole="button"
        accessibilityLabel="Cap buckets section"
        accessibilityState={{ expanded: !collapsed }}
        onPress={() => setCollapsed((open) => !open)}
        style={[styles.sectionHead, !collapsed && styles.sectionHeadOpen]}
      >
        <Ionicons
          name={collapsed ? 'chevron-forward' : 'chevron-down'}
          size={iconSize.chevron}
          color={colors.textMuted}
        />
        <Text style={styles.sectionTitle}>Cap buckets</Text>
        <Text style={styles.sectionMeta} numberOfLines={1}>
          {bucketCountLabel}
        </Text>
      </AppPressable>

      {collapsed ? null : (
        <View style={styles.body}>
          {buckets.map((bucket) => (
            <CapBucketCard
              key={`${bucket.ruleId}|${bucket.periodStartIso}`}
              bucket={bucket}
              accountName={
                accountNames.get(bucket.accountId) ?? 'Unknown account'
              }
              currencySymbol={currencySymbol}
              amountDisplayFormat={amountDisplayFormat}
              dateDisplayFormat={dateDisplayFormat}
              onEditReversal={onEditReversal}
            />
          ))}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  panel: {
    marginBottom: space[4],
  },
  sectionHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[6],
    paddingHorizontal: space[10],
    paddingVertical: space[8],
  },
  sectionHeadOpen: {
    borderBottomWidth: 1,
    borderBottomColor: colors.stroke,
    paddingBottom: space[6],
  },
  sectionTitle: {
    fontFamily: fonts.bold,
    fontSize: fontSize.sm,
    color: colors.textPrimary,
    flexShrink: 0,
  },
  sectionMeta: {
    flex: 1,
    minWidth: 0,
    textAlign: 'right',
    fontFamily: fonts.medium,
    fontSize: fontSize.xs,
    color: colors.textMuted,
  },
  body: {
    paddingHorizontal: space[8],
    paddingBottom: space[8],
    gap: space[6],
  },
  card: {
    backgroundColor: colors.backgroundElevated,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.stroke,
    overflow: 'hidden',
  },
  cardMain: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: space[8],
    paddingHorizontal: space[10],
    paddingVertical: space[8],
  },
  story: {
    flex: 1,
    minWidth: 0,
    gap: space[2],
  },
  accountName: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.sm,
    color: colors.textPrimary,
  },
  capCol: {
    alignItems: 'flex-end',
    flexShrink: 0,
    minWidth: 64,
    paddingTop: 1,
  },
  capAmount: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.sm,
    color: colors.textPrimary,
    textAlign: 'right',
  },
  capLabel: {
    fontFamily: fonts.medium,
    fontSize: fontSize['2xs'],
    color: colors.textSoft,
    textAlign: 'right',
  },
  pillRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: space[2],
  },
  pillGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[2],
  },
  pillSep: {
    fontFamily: fonts.medium,
    fontSize: fontSize['2xs'],
    color: colors.textMuted,
  },
  periodLine: {
    fontFamily: fonts.regular,
    fontSize: fontSize.xs,
    lineHeight: fontSize.xs + 4,
  },
  periodKind: {
    fontFamily: fonts.medium,
    color: colors.accentPurple,
  },
  periodDot: {
    color: colors.textMuted,
  },
  periodRange: {
    color: colors.textMuted,
  },
  grid: {
    width: '100%',
  },
  headerRow: {
    ...analysisMatrixRowAlign,
  },
  bodyRow: {
    ...analysisMatrixRowAlign,
  },
  labelCol: {
    flex: 1.35,
    minWidth: 0,
  },
  metricCol: {
    flex: 1,
    minWidth: 0,
    justifyContent: 'center',
    borderLeftWidth: StyleSheet.hairlineWidth,
    borderLeftColor: colors.strokeStrong,
  },
  headCell: {
    minHeight: space[32],
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: space[2],
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.strokeStrong,
  },
  bodyCell: {
    minHeight: space[32],
    justifyContent: 'center',
    paddingHorizontal: space[2],
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.strokeStrong,
  },
  rowLabel: {
    fontFamily: fonts.medium,
    fontSize: fontSize.xs,
    color: colors.textMuted,
    paddingLeft: space[10],
    paddingRight: space[2],
  },
  rowLabelCurrent: {
    color: colors.accentPurple,
  },
  rowLabelTotal: {
    fontFamily: fonts.semibold,
    color: colors.textPrimary,
  },
  colHeadText: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.sm,
    color: colors.textMuted,
  },
  cellAmount: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.sm,
    color: colors.textPrimary,
    textAlign: 'center',
  },
  cellAmountNet: {
    fontFamily: fonts.bold,
  },
  cellAmountTotal: {
    fontFamily: fonts.bold,
  },
});
