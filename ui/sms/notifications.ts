import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

import {
  accountLabelForHome,
  collectSmsParseCautions,
  smsParseCautionSummary,
} from '@/domain/sms';
import type { SmsCandidate, SmsAccountChip } from '@/domain/sms';
import type { DateDisplayFormat, TimeDisplayFormat } from '@/domain/dates';
import {
  DEFAULT_DATE_DISPLAY_FORMAT,
  DEFAULT_TIME_DISPLAY_FORMAT,
} from '@/domain/dates';
import { formatSignedMoneyMinor } from '@/domain/money';
import { formatSmsCandidateDate } from '@/ui/sms/formatSmsDisplay';

const SMS_CHANNEL_ID = 'sms-candidates';

/**
 * Session dedupe: Android SMS_RECEIVED can fire more than once for one message
 * (OEM / dual-SIM quirks). Without this, each fire posts a separate tray item.
 * Cleared only on process death — fine for live alerts.
 */
const notifiedFingerprints = new Set<string>();
const notifiedBodyKeys = new Set<string>();

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

export async function ensureSmsNotificationSetup(): Promise<boolean> {
  if (Platform.OS !== 'android') return false;
  const settings = await Notifications.getPermissionsAsync();
  if (!settings.granted) {
    const req = await Notifications.requestPermissionsAsync();
    if (!req.granted) return false;
  }
  await Notifications.setNotificationChannelAsync(SMS_CHANNEL_ID, {
    name: 'Bank SMS',
    importance: Notifications.AndroidImportance.HIGH,
    vibrationPattern: [0, 250, 250, 250],
  });
  return true;
}

/** Stable tray id so re-fires replace the same notification instead of stacking. */
export function smsNotificationIdentifier(fingerprint: string): string {
  return `sms-candidate:${fingerprint}`;
}

/** Body-only key when fingerprint may differ (enrich race: hash vs dev:id). */
export function smsNotificationBodyKey(body: string): string {
  return `body:${body.trim()}`;
}

/**
 * Android titles are single-line and always truncate — they cannot wrap.
 * Put the full parse summary + SMS into `body`, which expo-notifications
 * presents with BigTextStyle so the user can expand and read every line.
 */
export function buildSmsNotificationContent(
  candidate: SmsCandidate,
  accounts: readonly SmsAccountChip[],
  currencySymbol: string,
  dateDisplayFormat: DateDisplayFormat = DEFAULT_DATE_DISPLAY_FORMAT,
  timeDisplayFormat: TimeDisplayFormat = DEFAULT_TIME_DISPLAY_FORMAT,
): { title: string; body: string } {
  const amount =
    candidate.amountMinor != null
      ? formatSignedMoneyMinor(
          candidate.typeGuess === 'income'
            ? candidate.amountMinor
            : -candidate.amountMinor,
          currencySymbol,
        ).text
      : 'Amount unknown';
  const account = accountLabelForHome(candidate.accountMatch, accounts);
  const accountPart =
    account === 'Multiple matches' || account === 'No account match'
      ? account === 'Multiple matches'
        ? 'Multiple'
        : 'No account match'
      : account;
  const date = formatSmsCandidateDate(
    candidate,
    dateDisplayFormat,
    timeDisplayFormat,
  );
  const summaryLine = `${amount} · ${accountPart} · ${date}`;
  const cautionLine = smsParseCautionSummary(
    collectSmsParseCautions(candidate),
  );
  const bodyParts = [summaryLine];
  if (cautionLine) bodyParts.push(cautionLine);
  bodyParts.push('', candidate.body);
  // Title stays short (amount only) so the shade always shows the money.
  // Full summary + cautions + SMS wrap in the expandable body.
  return {
    title: amount,
    body: bodyParts.join('\n'),
  };
}

/**
 * @returns true if a new notification was scheduled, false if skipped as duplicate.
 */
export async function showSmsCandidateNotification(
  candidate: SmsCandidate,
  accounts: readonly SmsAccountChip[],
  currencySymbol: string,
  dateDisplayFormat: DateDisplayFormat = DEFAULT_DATE_DISPLAY_FORMAT,
  timeDisplayFormat: TimeDisplayFormat = DEFAULT_TIME_DISPLAY_FORMAT,
): Promise<boolean> {
  if (Platform.OS !== 'android' || candidate.amountMinor == null) return false;

  const fingerprintKey = candidate.fingerprint;
  const bodyKey = smsNotificationBodyKey(candidate.body);
  if (
    notifiedFingerprints.has(fingerprintKey) ||
    notifiedBodyKeys.has(bodyKey)
  ) {
    return false;
  }
  // Mark before await so concurrent re-fires of the same SMS are dropped.
  notifiedFingerprints.add(fingerprintKey);
  notifiedBodyKeys.add(bodyKey);

  await ensureSmsNotificationSetup();
  const { title, body } = buildSmsNotificationContent(
    candidate,
    accounts,
    currencySymbol,
    dateDisplayFormat,
    timeDisplayFormat,
  );
  await Notifications.scheduleNotificationAsync({
    identifier: smsNotificationIdentifier(fingerprintKey),
    content: {
      title,
      body,
      data: { smsFingerprint: candidate.fingerprint },
      ...(Platform.OS === 'android'
        ? { channelId: SMS_CHANNEL_ID, color: '#00B4FF' }
        : undefined),
    },
    trigger: null,
  });
  return true;
}

/** Test / dev only — clears session dedupe. */
export function __resetSmsNotificationDedupeForTests(): void {
  notifiedFingerprints.clear();
  notifiedBodyKeys.clear();
}

export function addSmsNotificationResponseListener(
  onFingerprint: (fingerprint: string) => void,
): Notifications.EventSubscription {
  return Notifications.addNotificationResponseReceivedListener((response) => {
    const fp = response.notification.request.content.data?.smsFingerprint;
    if (typeof fp === 'string' && fp.length > 0) {
      onFingerprint(fp);
    }
  });
}
