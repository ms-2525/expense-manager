import * as FileSystem from 'expo-file-system/legacy';
import { Platform } from 'react-native';

/**
 * JS heartbeat so SmsLiveReceiver can tell a frozen UI from a live listener.
 * Filename + max age must match `plugins/smsLiveNativeSources.js`.
 */
export const SMS_JS_LIVENESS_FILENAME = 'sms_js_liveness';
export const SMS_JS_LIVENESS_MAX_AGE_MS = 4_000;
export const SMS_JS_LIVENESS_PULSE_MS = 1_000;

let pulseTimer: ReturnType<typeof setInterval> | null = null;

export function isSmsJsLivenessFresh(
  writtenAtMs: number | null | undefined,
  nowMs: number,
  maxAgeMs: number = SMS_JS_LIVENESS_MAX_AGE_MS,
): boolean {
  if (writtenAtMs == null || !Number.isFinite(writtenAtMs)) return false;
  const age = nowMs - writtenAtMs;
  return age >= 0 && age <= maxAgeMs;
}

function livenessUri(): string | null {
  const base = FileSystem.documentDirectory;
  if (!base) return null;
  return `${base}${SMS_JS_LIVENESS_FILENAME}`;
}

async function pulseSmsJsLiveness(): Promise<void> {
  if (Platform.OS !== 'android') return;
  const uri = livenessUri();
  if (!uri) return;
  try {
    await FileSystem.writeAsStringAsync(uri, String(Date.now()));
  } catch {
    // Fail open: native path runs if the file is missing/stale.
  }
}

async function clearSmsJsLiveness(): Promise<void> {
  if (Platform.OS !== 'android') return;
  const uri = livenessUri();
  if (!uri) return;
  try {
    await FileSystem.deleteAsync(uri, { idempotent: true });
  } catch {
    // Same fail-open as a missing file.
  }
}

/** Call while the JS SMS listener is subscribed and AppState is active. */
export function startSmsJsLivenessHeartbeat(): void {
  if (Platform.OS !== 'android') return;
  if (pulseTimer) return;
  void pulseSmsJsLiveness();
  pulseTimer = setInterval(() => {
    void pulseSmsJsLiveness();
  }, SMS_JS_LIVENESS_PULSE_MS);
}

/** Call on Home / listener teardown so native can run immediately. */
export async function stopSmsJsLivenessHeartbeat(): Promise<void> {
  if (pulseTimer) {
    clearInterval(pulseTimer);
    pulseTimer = null;
  }
  await clearSmsJsLiveness();
}

/** Test only — drop the interval without touching disk. */
export function __resetSmsJsLivenessHeartbeatForTests(): void {
  if (pulseTimer) {
    clearInterval(pulseTimer);
    pulseTimer = null;
  }
}
