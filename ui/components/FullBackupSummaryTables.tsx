/**
 * Shared full-backup summary tables (create / restore preview / success).
 */

import { StyleSheet, Text, View } from 'react-native';

import { formatGroupedCount, type AmountDisplayFormat } from '@/domain/money';
import {
  formatAttachmentBytes,
  type FullBackupCounts,
} from '@/importExport/fullBackup';
import { CountCell, CountGrid } from '@/ui/components/CountCell';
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
  amountDisplayFormat,
}: {
  counts: FullBackupCounts;
  amountDisplayFormat: AmountDisplayFormat;
}) {
  return (
    <View style={styles.wrap}>
      <Text style={styles.sectionTitle}>Masters</Text>
      <View style={styles.table}>
        {MASTER_ROWS.map((row) => (
          <View key={row.key} style={styles.tr}>
            <Text style={styles.tdLabel}>{row.label}</Text>
            <Text style={styles.tdValue}>
              {formatGroupedCount(
                counts.masters[row.key],
                amountDisplayFormat,
              )}
            </Text>
          </View>
        ))}
      </View>

      <Text style={[styles.sectionTitle, styles.sectionGap]}>Transactions</Text>
      <CountGrid>
        <CountCell
          n={counts.transactions.expense}
          label="Expense"
          tone="exp"
          amountDisplayFormat={amountDisplayFormat}
        />
        <CountCell
          n={counts.transactions.income}
          label="Income"
          tone="inc"
          amountDisplayFormat={amountDisplayFormat}
        />
        <CountCell
          n={counts.transactions.transfer}
          label="Transfer"
          tone="xfer"
          amountDisplayFormat={amountDisplayFormat}
        />
        <CountCell
          n={counts.transactions.total}
          label="Total"
          amountDisplayFormat={amountDisplayFormat}
        />
      </CountGrid>

      <Text style={[styles.sectionTitle, styles.sectionGap]}>Also replacing</Text>
      <CountGrid>
        <CountCell
          n={counts.budgets}
          label="Budgets"
          amountDisplayFormat={amountDisplayFormat}
        />
        <CountCell
          n={counts.billTrackers}
          label="Trackers"
          amountDisplayFormat={amountDisplayFormat}
        />
        <CountCell
          n={counts.accountNotes}
          label="Notes"
          amountDisplayFormat={amountDisplayFormat}
        />
        <CountCell
          n={counts.smsFingerprints}
          label="SMS memory"
          amountDisplayFormat={amountDisplayFormat}
        />
        <CountCell
          n={counts.smsMappings}
          label="SMS mappings"
          amountDisplayFormat={amountDisplayFormat}
        />
        <CountCell
          n={counts.payeeAliases}
          label="Payee aliases"
          amountDisplayFormat={amountDisplayFormat}
        />
        <CountCell
          n={counts.cashbackCapRules}
          label="Cap rules"
          amountDisplayFormat={amountDisplayFormat}
        />
        <CountCell
          n={counts.bankCheckDays}
          label="Bank check days"
          amountDisplayFormat={amountDisplayFormat}
        />
      </CountGrid>

      <Text style={[styles.sectionTitle, styles.sectionGap]}>Attachments</Text>
      <View style={styles.table}>
        <View style={styles.tr}>
          <Text style={styles.tdLabel}>Records · size</Text>
          <Text style={styles.tdValue}>
            {formatGroupedCount(counts.attachments, amountDisplayFormat)} ·{' '}
            {formatAttachmentBytes(counts.attachmentsBytes)}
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
    backgroundColor: colors.whiteA05,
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
  softNote: {
    marginTop: space[12],
    padding: space[12],
    borderRadius: radii.sm,
    backgroundColor: colors.btnWarningBg,
    borderWidth: 1,
    borderColor: colors.goldA35,
  },
  softNoteText: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.sm,
    color: colors.btnWarningLabel,
    lineHeight: 18,
  },
});
