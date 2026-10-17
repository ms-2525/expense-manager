import * as FileSystem from 'expo-file-system/legacy';
import { Platform } from 'react-native';

/**
 * JSON gate read by the sole SMS notification poster, SmsLiveReceiver.
 * Filename must match `plugins/smsLiveNativeSources.js`.
 */
export const SMS_LIVE_NATIVE_CONFIG_FILENAME = 'sms_live_native.json';

// Publish snapshots in request order; native always reads the same complete file.
let pendingConfigWrite: Promise<void> = Promise.resolve();
let configWriteId = 0;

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
  if (!uri) throw new Error('Could not access SMS notification settings.');
  const temporaryUri = `${uri}.${Date.now()}.${++configWriteId}.tmp`;
  const json = JSON.stringify(config);
  const write = pendingConfigWrite.then(async () => {
    try {
      await FileSystem.writeAsStringAsync(temporaryUri, json);
      // Expo's Android file:// move uses same-directory File.renameTo: replace
      // without deleting/truncating the file the receiver may be reading.
      await FileSystem.moveAsync({ from: temporaryUri, to: uri });
    } catch (error) {
      // Cleanup is best effort; report the original failure to the caller.
      await FileSystem.deleteAsync(temporaryUri, { idempotent: true }).catch(() => {});
      throw error;
    }
  });
  // A failed write must not poison the queue; this call still reports its error.
  pendingConfigWrite = write.catch(() => {});
  await write;
}

export async function syncSmsLiveNativeGate(
  input: Parameters<typeof buildSmsLiveNativeConfig>[0],
): Promise<void> {
  await writeSmsLiveNativeConfig(buildSmsLiveNativeConfig(input));
}
