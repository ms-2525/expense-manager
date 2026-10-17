import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

import { ensureAndroidTrayNotificationPresentation } from '@/ui/notifications/androidTray';
import {
  rememberSmsNotificationTap,
  __resetSmsNotificationTapForTests,
} from '@/ui/sms/smsNotificationTap';

const SMS_CHANNEL_ID = 'sms-candidates';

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

const handledTapIds = new Set<string>();

/** Test / dev only — clears response dedupe + queued tap. */
export function __resetSmsNotificationDedupeForTests(): void {
  handledTapIds.clear();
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
    if (fromId.startsWith('dev:') || fromId.startsWith('hash:')) {
      return fromId;
    }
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
