import { type ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import type { DateDisplayFormat, TimeDisplayFormat } from '@/domain/dates';
import { WarningDialog } from '@/ui/components/WarningDialog';
import { formatSmsLastSyncAt } from '@/ui/sms/formatSmsLastSyncAt';
import { SmsRescanStatusWord } from '@/ui/sms/SmsRescanStatusWord';
import {
  smsFullRescanCalloutTitle,
  smsFullRescanFootnote,
  smsRescanScanWindowShort,
} from '@/ui/sms/smsRescanCopy';
import { colors, fonts, fontSize, radii, space } from '@/ui/theme/tokens';

type SmsFullRescanDialogProps = {
  visible: boolean;
  lastSyncAt: string | null;
  dateDisplayFormat: DateDisplayFormat;
  timeDisplayFormat: TimeDisplayFormat;
  loading?: boolean;
  onCancel: () => void;
  onConfirm: () => void;
};

function RescanBullet({ children }: { children: ReactNode }) {
  return (
    <View style={styles.bulletRow}>
      <Text style={styles.bulletMark}>•</Text>
      <Text style={styles.bulletText}>{children}</Text>
    </View>
  );
}

/** Confirm before Full Rescan from the inbox header (same WarningDialog chrome). */
export function SmsFullRescanDialog({
  visible,
  lastSyncAt,
  dateDisplayFormat,
  timeDisplayFormat,
  loading = false,
  onCancel,
  onConfirm,
}: SmsFullRescanDialogProps) {
  return (
    <WarningDialog
      visible={visible}
      tone="warning"
      title="Refresh SMS inbox?"
      details={[
        {
          label: 'Last processed',
          value: formatSmsLastSyncAt(
            lastSyncAt,
            dateDisplayFormat,
            timeDisplayFormat,
          ),
        },
      ]}
      footnote={smsFullRescanFootnote}
      cancelLabel="Not now"
      confirmLabel="Refresh"
      loading={loading}
      onCancel={onCancel}
      onConfirm={onConfirm}
    >
      <View style={styles.bullets}>
        <RescanBullet>
          {'Now showing: bank SMS from the '}
          {smsRescanScanWindowShort}
          {', except messages you already '}
          <SmsRescanStatusWord visibility="hidden">added</SmsRescanStatusWord>
          {' or '}
          <SmsRescanStatusWord visibility="hidden">cancelled</SmsRescanStatusWord>
          .
        </RescanBullet>
        <RescanBullet>
          {'After refresh: same window ('}
          {smsRescanScanWindowShort}
          {'). '}
          <SmsRescanStatusWord visibility="hidden">Added</SmsRescanStatusWord>
          {' transactions will not show; '}
          <SmsRescanStatusWord visibility="shown">cancelled</SmsRescanStatusWord>
          {' messages will appear again.'}
        </RescanBullet>
      </View>
      <View style={styles.callout}>
        <Text style={styles.calloutTitle}>{smsFullRescanCalloutTitle}</Text>
        <Text style={styles.calloutSubtitle}>
          <SmsRescanStatusWord visibility="shown" style={styles.calloutStatusWord}>
            Cancelled
          </SmsRescanStatusWord>
          {' items will appear again'}
        </Text>
      </View>
    </WarningDialog>
  );
}

const styles = StyleSheet.create({
  callout: {
    marginTop: space[12],
    paddingHorizontal: space[12],
    paddingVertical: space[10],
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.btnWarningBorder,
    backgroundColor: colors.btnWarningBg,
    gap: space[4],
  },
  calloutTitle: {
    fontFamily: fonts.bold,
    fontSize: fontSize.body,
    color: colors.btnWarningLabel,
  },
  calloutSubtitle: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.sm,
    color: colors.btnWarningLabel,
    lineHeight: 18,
  },
  calloutStatusWord: {
    fontFamily: fonts.bold,
    fontSize: fontSize.sm,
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
});
