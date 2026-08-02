/**
 * Shared full-backup summary tables (create / restore preview / success).
 */

import { StyleSheet, Text, View } from 'react-native';

import {
  formatAttachmentBytes,
  type FullBackupCounts,
} from '@/importExport/fullBackup';
import {
  colors,
  fonts,
  fontSize,
  radii,
  space,
} from '@/ui/theme/tokens';

const MASTER_ROWS: {
  key: keyof FullBackupCounts['masters'];
  label: string;
}[] = [
  { key: 'accounts', label: 'Accounts' },
  { key: 'accountTypes', label: 'Account types' },
  { key: 'categories', label: 'Categories' },
  { key: 'subcategories', label: 'Subcategories' },
  { key: 'payees', label: 'Payees' },
  { key: 'paymentModes', label: 'Payment modes' },
  { key: 'tags', label: 'Tags' },
  { key: 'cashbackRates', label: 'Cashback rates' },
  { key: 'recurringTemplates', label: 'Recurring templates' },
];

export function FullBackupSummaryTables({
  counts,
}: {
  counts: FullBackupCounts;
}) {
  return (
    <View style={styles.wrap}>
      <Text style={styles.sectionTitle}>Masters</Text>
      <View style={styles.table}>
        {MASTER_ROWS.map((row) => (
          <View key={row.key} style={styles.tr}>
            <Text style={styles.tdLabel}>{row.label}</Text>
            <Text style={styles.tdValue}>{counts.masters[row.key]}</Text>
          </View>
        ))}
      </View>

      <Text style={[styles.sectionTitle, styles.sectionGap]}>Transactions</Text>
      <View style={styles.countGrid}>
        <CountCell
          n={counts.transactions.expense}
          label="Expense"
          tone="exp"
        />
        <CountCell
          n={counts.transactions.income}
          label="Income"
          tone="inc"
        />
        <CountCell
          n={counts.transactions.transfer}
          label="Transfer"
          tone="xfer"
        />
      </View>
      <View style={styles.totalRow}>
        <Text style={styles.tdLabel}>Total</Text>
        <Text style={styles.tdValue}>{counts.transactions.total}</Text>
      </View>

      <Text style={[styles.sectionTitle, styles.sectionGap]}>Attachments</Text>
      <View style={styles.table}>
        <View style={styles.tr}>
          <Text style={styles.tdLabel}>Records · size</Text>
          <Text style={styles.tdValue}>
            {counts.attachments} · {formatAttachmentBytes(counts.attachmentsBytes)}
          </Text>
        </View>
      </View>
    </View>
  );
}

export function AttachmentsZipTip({ visible }: { visible: boolean }) {
  if (!visible) return null;
  return (
    <View style={styles.softNote}>
      <Text style={styles.softNoteText}>
        File contents are not in this backup. Use Backup & Restore → Attachments
        to back up or restore the attachments .zip.
      </Text>
    </View>
  );
}

function CountCell({
  n,
  label,
  tone,
}: {
  n: number;
  label: string;
  tone: 'exp' | 'inc' | 'xfer';
}) {
  return (
    <View style={styles.countCell}>
      <Text
        style={[
          styles.countN,
          tone === 'exp' && styles.nExp,
          tone === 'inc' && styles.nInc,
          tone === 'xfer' && styles.nXfer,
        ]}
      >
        {n}
      </Text>
      <Text style={styles.countL}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: space[8] },
  sectionTitle: {
    fontFamily: fonts.bold,
    fontSize: fontSize.md,
    color: colors.textPrimary,
    letterSpacing: -0.2,
  },
  sectionGap: { marginTop: space[12] },
  table: {
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.stroke,
    overflow: 'hidden',
    backgroundColor: 'rgba(255,255,255,0.03)',
  },
  tr: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: space[10],
    paddingHorizontal: space[12],
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.stroke,
  },
  tdLabel: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.sm,
    color: colors.textMuted,
  },
  tdValue: {
    fontFamily: fonts.bold,
    fontSize: fontSize.sm,
    color: colors.textPrimary,
  },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: space[8],
    paddingHorizontal: space[4],
  },
  countGrid: {
    flexDirection: 'row',
    gap: space[8],
  },
  countCell: {
    flex: 1,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.stroke,
    paddingVertical: space[12],
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.03)',
  },
  countN: {
    fontFamily: fonts.bold,
    fontSize: fontSize.xl,
    color: colors.textPrimary,
  },
  countL: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.xs,
    color: colors.textMuted,
    marginTop: 4,
  },
  nExp: { color: colors.moneyNegative },
  nInc: { color: colors.moneyPositive },
  nXfer: { color: colors.primaryBright },
  softNote: {
    marginTop: space[12],
    padding: space[12],
    borderRadius: radii.sm,
    backgroundColor: 'rgba(160,120,30,0.22)',
    borderWidth: 1,
    borderColor: 'rgba(200,160,50,0.35)',
  },
  softNoteText: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.sm,
    color: colors.btnWarningLabel,
    lineHeight: 18,
  },
});
