import * as FileSystem from 'expo-file-system/legacy';
import { Platform } from 'react-native';

/**
 * JSON gate read by SmsLiveReceiver when JS is not pumping.
 * Filename must match `plugins/smsLiveNativeSources.js`.
 */
export const SMS_LIVE_NATIVE_CONFIG_FILENAME = 'sms_live_native.json';

export type SmsLiveNativeConfig = {
  enabled: boolean;
  skip: string[];
  currency: string[];
  expense: string[];
  income: string[];
};

export function buildSmsLiveNativeConfig(input: {
  parsingEnabled: boolean;
  liveNotificationsEnabled: boolean;
  skip?: readonly string[] | null;
  currency?: readonly string[] | null;
  expense?: readonly string[] | null;
  income?: readonly string[] | null;
}): SmsLiveNativeConfig {
  const clean = (values: readonly string[] | null | undefined): string[] =>
    (values ?? []).map((value) => value.trim()).filter((value) => value.length > 0);
  return {
    enabled: input.parsingEnabled === true && input.liveNotificationsEnabled === true,
    skip: clean(input.skip),
    currency: clean(input.currency),
    expense: clean(input.expense),
    income: clean(input.income),
  };
}

function configUri(): string | null {
  const base = FileSystem.documentDirectory;
  if (!base) return null;
  return `${base}${SMS_LIVE_NATIVE_CONFIG_FILENAME}`;
}

/** Persist the native gate. Missing/disabled file → receiver posts nothing. */
export async function writeSmsLiveNativeConfig(
  config: SmsLiveNativeConfig,
): Promise<void> {
  if (Platform.OS !== 'android') return;
  const uri = configUri();
  if (!uri) return;
  try {
    await FileSystem.writeAsStringAsync(uri, JSON.stringify(config));
  } catch {
    // Native fail-closed if the file is missing.
  }
}

export async function syncSmsLiveNativeGate(
  input: Parameters<typeof buildSmsLiveNativeConfig>[0],
): Promise<void> {
  await writeSmsLiveNativeConfig(buildSmsLiveNativeConfig(input));
}
