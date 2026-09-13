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
import {
  DEFAULT_AMOUNT_DISPLAY_FORMAT,
  formatSignedMoneyMinor,
  type AmountDisplayFormat,
} from '@/domain/money';
import {
  ANDROID_TRAY_NOTIFICATION_COLOR,
  ensureAndroidTrayNotificationPresentation,
} from '@/ui/notifications/androidTray';
import { formatSmsCandidateDate } from '@/ui/sms/formatSmsDisplay';
import {
  rememberSmsNotificationTap,
  __resetSmsNotificationTapForTests,
} from '@/ui/sms/smsNotificationTap';

const SMS_CHANNEL_ID = 'sms-candidates';

/**
 * Wait in-process after the SMS arrives so the phone's own SMS heads-up can
 * finish. Do not use TIME_INTERVAL — Android Doze can delay that for hours.
 */
export const LIVE_SMS_NOTIFICATION_DELAY_MS = 5_000;

/**
 * Remaining wait from SMS arrival until the tray may heads-up.
 * Already past the window → 0 (post immediately).
 */
export function liveSmsNotificationDelayMs(
  receivedAt: string,
  nowMs: number = Date.now(),
): number {
  const receivedMs = Date.parse(receivedAt);
  if (!Number.isFinite(receivedMs)) return LIVE_SMS_NOTIFICATION_DELAY_MS;
  return Math.max(0, LIVE_SMS_NOTIFICATION_DELAY_MS - (nowMs - receivedMs));
}

const defaultLiveSmsSleep = (ms: number): Promise<void> =>
  new Promise((resolve) => {
    setTimeout(resolve, ms);
  });

let liveSmsSleep = defaultLiveSmsSleep;

/** Test only — avoid a real 5s wait. Pass null to restore. */
export function __setLiveSmsNotificationSleepForTests(
  fn: ((ms: number) => Promise<void>) | null,
): void {
  liveSmsSleep = fn ?? defaultLiveSmsSleep;
}

/**
 * Session dedupe: Android SMS_RECEIVED can fire more than once for one message
 * (OEM / dual-SIM quirks). Without this, each fire posts a separate tray item.
 * Cleared only on process death — fine for live alerts.
 */
const notifiedFingerprints = new Set<string>();
const notifiedBodyKeys = new Set<string>();

export async function ensureSmsNotificationSetup(): Promise<boolean> {
  if (Platform.OS !== 'android') return false;
  ensureAndroidTrayNotificationPresentation();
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
  amountDisplayFormat: AmountDisplayFormat = DEFAULT_AMOUNT_DISPLAY_FORMAT,
): { title: string; body: string } {
  const amount =
    candidate.amountMinor != null
      ? formatSignedMoneyMinor(
          candidate.typeGuess === 'income'
            ? candidate.amountMinor
            : -candidate.amountMinor,
          currencySymbol,
          amountDisplayFormat,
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
  amountDisplayFormat: AmountDisplayFormat = DEFAULT_AMOUNT_DISPLAY_FORMAT,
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

  // Permission/channel first — never mark dedupe if we cannot post (otherwise
  // one denied attempt permanently silences that SMS for the process lifetime).
  const ready = await ensureSmsNotificationSetup();
  if (!ready) return false;

  if (
    notifiedFingerprints.has(fingerprintKey) ||
    notifiedBodyKeys.has(bodyKey)
  ) {
    return false;
  }
  // Mark before wait/post so concurrent re-fires of the same SMS are dropped.
  notifiedFingerprints.add(fingerprintKey);
  notifiedBodyKeys.add(bodyKey);

  try {
    const delayMs = liveSmsNotificationDelayMs(candidate.receivedAt);
    if (delayMs > 0) {
      // In-process wait — do not use TIME_INTERVAL. Android 12+ without exact
      // alarms batches that 5s reminder into Doze windows (hours later).
      await liveSmsSleep(delayMs);
    }
    const { title, body } = buildSmsNotificationContent(
      candidate,
      accounts,
      currencySymbol,
      dateDisplayFormat,
      timeDisplayFormat,
      amountDisplayFormat,
    );
    await Notifications.scheduleNotificationAsync({
      identifier: smsNotificationIdentifier(fingerprintKey),
      content: {
        title,
        body,
        data: {
          smsFingerprint: candidate.fingerprint,
          smsBody: candidate.body,
        },
        ...(Platform.OS === 'android'
          ? {
              channelId: SMS_CHANNEL_ID,
              color: ANDROID_TRAY_NOTIFICATION_COLOR,
              // Unique id already; MAX so a later SMS can still heads-up
              // instead of only landing silently in the shade.
              priority: Notifications.AndroidNotificationPriority.MAX,
              sound: true,
              vibrate: [0, 250, 250, 250],
            }
          : undefined),
      },
      trigger: null,
    });
    return true;
  } catch (error) {
    notifiedFingerprints.delete(fingerprintKey);
    notifiedBodyKeys.delete(bodyKey);
    throw error;
  }
}

const handledTapIds = new Set<string>();

/** Test / dev only — clears session dedupe + queued tap. */
export function __resetSmsNotificationDedupeForTests(): void {
  notifiedFingerprints.clear();
  notifiedBodyKeys.clear();
  handledTapIds.clear();
  liveSmsSleep = defaultLiveSmsSleep;
  __resetSmsNotificationTapForTests();
}

type NotificationTapResponse = {
  notification?: {
    request?: {
      identifier?: string;
      content?: { data?: Record<string, unknown> | string | null };
    };
  };
} | null;

function readNotificationDataRecord(
  data: Record<string, unknown> | string | null | undefined,
): Record<string, unknown> | null {
  if (data && typeof data === 'object' && !Array.isArray(data)) {
    return data;
  }
  if (typeof data !== 'string' || data.length === 0) return null;
  try {
    const parsed: unknown = JSON.parse(data);
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      return parsed as Record<string, unknown>;
    }
  } catch {
    // Android sometimes delivers a non-JSON string; identifier fallback still works.
  }
  return null;
}

function readFingerprintString(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

/**
 * SMS id from a tray tap. Prefer payload; fall back to our stable identifier
 * (`sms-candidate:{fingerprint}`) when extras are missing.
 */
export function smsFingerprintFromNotificationResponse(
  response: NotificationTapResponse,
): string | null {
  const data = readNotificationDataRecord(
    response?.notification?.request?.content?.data,
  );
  const fromData = readFingerprintString(data?.smsFingerprint);
  if (fromData) return fromData;
  const identifier = response?.notification?.request?.identifier;
  if (
    typeof identifier === 'string' &&
    identifier.startsWith('sms-candidate:')
  ) {
    const fromId = identifier.slice('sms-candidate:'.length);
    if (fromId.length > 0) return fromId;
  }
  return null;
}

export function smsBodyFromNotificationResponse(
  response: NotificationTapResponse,
): string | null {
  const data = readNotificationDataRecord(
    response?.notification?.request?.content?.data,
  );
  return readFingerprintString(data?.smsBody);
}

function takeUnseenSmsFingerprint(
  response: NotificationTapResponse,
): string | null {
  const fp = smsFingerprintFromNotificationResponse(response);
  if (!fp) return null;
  const id =
    response?.notification?.request?.identifier ?? `sms-fingerprint:${fp}`;
  if (handledTapIds.has(id)) return null;
  handledTapIds.add(id);
  rememberSmsNotificationTap(fp, smsBodyFromNotificationResponse(response));
  return fp;
}

/** Call only after Add has been opened so a remount can still replay. */
export function clearSmsNotificationTapResponse(): void {
  Notifications.clearLastNotificationResponse();
}

export function addSmsNotificationResponseListener(
  onFingerprint: (fingerprint: string) => void,
): Notifications.EventSubscription {
  return Notifications.addNotificationResponseReceivedListener((response) => {
    const fp = takeUnseenSmsFingerprint(response);
    if (!fp) return;
    onFingerprint(fp);
  });
}

/**
 * Tap that launched the process is not delivered to the live listener.
 * Queues the SMS id only — do not navigate here (UI may still be cold).
 * Same consume + listener pair as `consumeColdStartCardPaymentReminderTap`.
 */
export async function consumeColdStartSmsNotificationTap(
  onFingerprint: (fingerprint: string) => void,
): Promise<void> {
  if (Platform.OS !== 'android') return;
  const last = await Notifications.getLastNotificationResponseAsync();
  const fp = smsFingerprintFromNotificationResponse(last);
  if (!fp) return;
  const unseen = takeUnseenSmsFingerprint(last);
  if (unseen) onFingerprint(unseen);
}
