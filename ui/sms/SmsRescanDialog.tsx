import { type ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import type { DateDisplayFormat, TimeDisplayFormat } from '@/domain/dates';
import { WarningDialog } from '@/ui/components/WarningDialog';
import { type ExclusiveAction } from '@/ui/components/exclusiveActionLock';
import { formatSmsLastSyncAt } from '@/ui/sms/formatSmsDisplay';
import { SmsRescanStatusWord } from '@/ui/sms/SmsRescanStatusWord';
import {
  smsDismissedStatusWord,
  smsRescanCalloutSubtitle,
  smsRescanCalloutTitle,
  smsRescanConfirmLabel,
  smsRescanDialogTitle,
  smsRescanFootnote,
  smsRescanScanWindowShort,
  type SmsRescanKind,
} from '@/ui/sms/smsRescanCopy';
import { colors, fonts, fontSize, radii, space } from '@/ui/theme/tokens';

type SmsRescanDialogProps = {
  kind: SmsRescanKind | null;
  lastSyncAt: string | null;
  dateDisplayFormat: DateDisplayFormat;
  timeDisplayFormat: TimeDisplayFormat;
  loading?: boolean;
  onCancel: ExclusiveAction;
  onConfirm: ExclusiveAction;
};

function RescanBullet({ children }: { children: ReactNode }) {
  return (
    <View style={styles.bulletRow}>
      <Text style={styles.bulletMark}>•</Text>
      <Text style={styles.bulletText}>{children}</Text>
    </View>
  );
}

/**
 * Confirm Soft or Hard refresh — same chrome on SMS Inbox and SMS Helper.
 * Soft: re-parse; dismissed + already-added stay out.
 * Hard: re-parse; dismissed SMS will be shown again; already-added stay out.
 *
 * Always mounts `WarningDialog` with `visible` (do not early-return null) so
 * the overlay portal + exit animation stay reliable when opening from Helper.
 */
export function SmsRescanDialog({
  kind,
  lastSyncAt,
  dateDisplayFormat,
  timeDisplayFormat,
  loading = false,
  onCancel,
  onConfirm,
}: SmsRescanDialogProps) {
  const visible = kind != null;
  // Content when hidden is unused; keep last kind for stable unmount text.
  const activeKind: SmsRescanKind = kind ?? 'soft';
  const isSoft = activeKind === 'soft';

  return (
    <WarningDialog
      visible={visible}
      tone="warning"
      title={smsRescanDialogTitle(activeKind)}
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
      footnote={smsRescanFootnote(activeKind)}
      cancelLabel="Not now"
      confirmLabel={smsRescanConfirmLabel(activeKind)}
      confirmDestructive={!isSoft}
      loading={loading}
      onCancel={onCancel}
      onConfirm={onConfirm}
    >
      <View style={styles.bullets}>
        <RescanBullet>
          {'Scans bank SMS from the '}
          {smsRescanScanWindowShort}
          {' and re-matches with your current keywords and account chips.'}
        </RescanBullet>
        <RescanBullet>
          {'Already '}
          <SmsRescanStatusWord visibility="hidden">added</SmsRescanStatusWord>
          {' transactions never return to the inbox.'}
        </RescanBullet>
        {isSoft ? (
          <RescanBullet>
            <SmsRescanStatusWord visibility="hidden">
              {smsDismissedStatusWord}
            </SmsRescanStatusWord>
            {' SMS stay hidden.'}
          </RescanBullet>
        ) : (
          <RescanBullet>
            <SmsRescanStatusWord visibility="shown">
              {smsDismissedStatusWord}
            </SmsRescanStatusWord>
            {' SMS will be shown again.'}
          </RescanBullet>
        )}
      </View>
      <View style={styles.callout}>
        <Text style={styles.calloutTitle}>
          {smsRescanCalloutTitle(activeKind)}
        </Text>
        <Text style={styles.calloutSubtitle}>
          {smsRescanCalloutSubtitle(activeKind)}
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
