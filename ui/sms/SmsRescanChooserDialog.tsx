import { type ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import type { DateDisplayFormat, TimeDisplayFormat } from '@/domain/dates';
import { Button } from '@/ui/components/Button';
import { dialogConfirmPaint } from '@/ui/components/dialogActionPaint';
import { WarningDialog } from '@/ui/components/WarningDialog';
import { formatSmsLastSyncAt } from '@/ui/sms/formatSmsDisplay';
import { SmsRescanStatusWord } from '@/ui/sms/SmsRescanStatusWord';
import {
  smsDismissedStatusWord,
  smsHardRefreshAccessibilityLabel,
  smsRescanScanWindowShort,
  smsSoftRefreshAccessibilityLabel,
} from '@/ui/sms/smsRescanCopy';
import { colors, fonts, fontSize, radii, space } from '@/ui/theme/tokens';

type SmsRescanChooserDialogProps = {
  visible: boolean;
  lastSyncAt: string | null;
  dateDisplayFormat: DateDisplayFormat;
  timeDisplayFormat: TimeDisplayFormat;
  loading?: boolean;
  /** Which action is running (dims the other). */
  activeKind?: 'soft' | 'hard' | null;
  onCancel: () => void;
  onSoft: () => void;
  onHard: () => void;
};

function Bullet({ children }: { children: ReactNode }) {
  return (
    <View style={styles.bulletRow}>
      <Text style={styles.bulletMark}>•</Text>
      <Text style={styles.bulletText}>{children}</Text>
    </View>
  );
}

/**
 * SMS Inbox header ↻ — one warning popup with Soft + Hard actions.
 * (SMS Helper keeps separate Soft/Hard buttons + single-kind confirm.)
 */
export function SmsRescanChooserDialog({
  visible,
  lastSyncAt,
  dateDisplayFormat,
  timeDisplayFormat,
  loading = false,
  activeKind = null,
  onCancel,
  onSoft,
  onHard,
}: SmsRescanChooserDialogProps) {
  return (
    <WarningDialog
      visible={visible}
      mode="notice"
      tone="warning"
      title="Refresh SMS inbox?"
      cancelLabel="Not now"
      loading={loading}
      onCancel={onCancel}
    >
      <View style={styles.detailsBox}>
        <View style={styles.detailRow}>
          <Text style={styles.detailLabel}>Last processed</Text>
          <Text style={styles.detailValue}>
            {formatSmsLastSyncAt(
              lastSyncAt,
              dateDisplayFormat,
              timeDisplayFormat,
            )}
          </Text>
        </View>
      </View>

      <View style={styles.bullets}>
        <Bullet>
          <Text style={styles.kindLabel}>Soft refresh</Text>
          {' — re-match keywords; '}
          <SmsRescanStatusWord visibility="hidden">
            {smsDismissedStatusWord}
          </SmsRescanStatusWord>
          {' SMS stay hidden.'}
        </Bullet>
        <Bullet>
          <Text style={styles.kindLabel}>Hard refresh</Text>
          {' — same re-match; '}
          <SmsRescanStatusWord visibility="shown">
            {smsDismissedStatusWord}
          </SmsRescanStatusWord>
          {' SMS will be shown again.'}
        </Bullet>
      </View>

      <Text style={styles.footnote}>
        {`Scans ${smsRescanScanWindowShort}. Already-added transactions never return.`}
      </Text>

      <View style={styles.choiceRow}>
        <Button
          label={loading && activeKind === 'soft' ? 'Scanning…' : 'Soft refresh'}
          {...dialogConfirmPaint(false)}
          accessibilityLabel={smsSoftRefreshAccessibilityLabel}
          onPress={onSoft}
          loading={loading && activeKind === 'soft'}
          disabled={loading}
          style={styles.choiceBtn}
        />
        <Button
          label={loading && activeKind === 'hard' ? 'Scanning…' : 'Hard refresh'}
          {...dialogConfirmPaint(true)}
          accessibilityLabel={smsHardRefreshAccessibilityLabel}
          onPress={onHard}
          loading={loading && activeKind === 'hard'}
          disabled={loading}
          style={styles.choiceBtn}
        />
      </View>
    </WarningDialog>
  );
}

const styles = StyleSheet.create({
  detailsBox: {
    marginTop: space[14],
    borderRadius: radii.md,
    backgroundColor: colors.surfaceAlt,
    borderWidth: 1,
    borderColor: colors.strokeStrong,
    paddingHorizontal: space[12],
    paddingVertical: space[4],
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space[12],
    paddingVertical: space[8],
  },
  detailLabel: {
    flexShrink: 1,
    fontFamily: fonts.medium,
    fontSize: fontSize.base,
    color: colors.textMuted,
  },
  detailValue: {
    flexShrink: 0,
    fontFamily: fonts.semibold,
    fontSize: fontSize.base,
    color: colors.textPrimary,
    textAlign: 'right',
  },
  bullets: {
    marginTop: space[12],
    gap: space[8],
  },
  bulletRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: space[8],
  },
  bulletMark: {
    fontFamily: fonts.bold,
    fontSize: fontSize.body,
    lineHeight: 22,
    color: colors.textSoft,
  },
  bulletText: {
    flex: 1,
    fontFamily: fonts.regular,
    fontSize: fontSize.body,
    lineHeight: 22,
    color: colors.textSoft,
  },
  kindLabel: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.body,
    color: colors.textPrimary,
  },
  footnote: {
    marginTop: space[12],
    fontFamily: fonts.medium,
    fontSize: fontSize.sm,
    lineHeight: 18,
    color: colors.textMuted,
  },
  choiceRow: {
    marginTop: space[14],
    flexDirection: 'column',
    gap: space[10],
  },
  choiceBtn: {
    alignSelf: 'stretch',
  },
});
