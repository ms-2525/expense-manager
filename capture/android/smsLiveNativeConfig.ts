import * as FileSystem from 'expo-file-system/legacy';
import { Platform } from 'react-native';

/**
 * JSON gate read by SmsLiveReceiver when JS is not pumping.
 * Filename must match `plugins/smsLiveNativeSources.js`.
 */
export const SMS_LIVE_NATIVE_CONFIG_FILENAME = 'sms_live_native.json';

export type SmsLiveNativePayee = {
  name: string;
  /** Null when the payee is global. */
  accountId: string | null;
  aliases: string[];
};

export type SmsLiveNativeAccount = {
  id: string;
  keywords: string[];
};

export type SmsLiveNativeConfig = {
  enabled: boolean;
  skip: string[];
  currency: string[];
  expense: string[];
  income: string[];
  /** `global` or `account_wise` — same values as master scope. */
  payeeScope: 'global' | 'account_wise';
  /** Profile date display key (`DD-MM-YYYY` and the other three). */
  dateFormat: string;
  /** `12h` or `24h`. */
  timeFormat: string;
  payees: SmsLiveNativePayee[];
  accounts: SmsLiveNativeAccount[];
};

export function buildSmsLiveNativeConfig(input: {
  parsingEnabled: boolean;
  liveNotificationsEnabled: boolean;
  skip?: readonly string[] | null;
  currency?: readonly string[] | null;
  expense?: readonly string[] | null;
  income?: readonly string[] | null;
  payeeScope?: 'global' | 'account_wise' | null;
  dateFormat?: string | null;
  timeFormat?: string | null;
  payees?: readonly SmsLiveNativePayee[] | null;
  accounts?: readonly SmsLiveNativeAccount[] | null;
}): SmsLiveNativeConfig {
  const clean = (values: readonly string[] | null | undefined): string[] =>
    (values ?? []).map((value) => value.trim()).filter((value) => value.length > 0);
  const payees = (input.payees ?? [])
    .map((payee) => ({
      name: payee.name.trim(),
      accountId:
        payee.accountId == null || payee.accountId.trim() === ''
          ? null
          : payee.accountId.trim(),
      aliases: clean(payee.aliases),
    }))
    .filter((payee) => payee.name.length > 0);
  const accounts = (input.accounts ?? [])
    .map((account) => ({
      id: account.id.trim(),
      keywords: clean(account.keywords),
    }))
    .filter((account) => account.id.length > 0);
  const dateFormat = (input.dateFormat ?? '').trim();
  const timeFormat = (input.timeFormat ?? '').trim();
  return {
    enabled: input.parsingEnabled === true && input.liveNotificationsEnabled === true,
    skip: clean(input.skip),
    currency: clean(input.currency),
    expense: clean(input.expense),
    income: clean(input.income),
    payeeScope: input.payeeScope === 'account_wise' ? 'account_wise' : 'global',
    dateFormat: dateFormat.length > 0 ? dateFormat : 'DD-MM-YYYY',
    timeFormat: timeFormat === '12h' ? '12h' : '24h',
    payees,
    accounts,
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
