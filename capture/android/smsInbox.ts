import type { CapturedSmsMessage } from '../smsTypes';

type SmsAndroidRow = {
  _id: number;
  body?: string;
  date: string;
  address?: string;
};

type SmsAndroidModule = {
  list: (
    filter: string,
    fail: (error: string) => void,
    success: (count: number, smsList: string) => void,
  ) => void;
};

function loadSmsAndroid(): SmsAndroidModule | null {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    return require('react-native-get-sms-android') as SmsAndroidModule;
  } catch {
    return null;
  }
}

function mapRow(row: SmsAndroidRow): CapturedSmsMessage | null {
  const body = row.body?.trim();
  if (!body) return null;
  const receivedMs = Number(row.date);
  if (!Number.isFinite(receivedMs)) return null;
  return {
    body,
    receivedAt: new Date(receivedMs).toISOString(),
    originatingAddress: row.address ?? null,
    deviceSmsId: String(row._id),
  };
}

export type ReadDeviceSmsOptions = {
  /** Inclusive lower bound (epoch ms). */
  minDateMs?: number;
  maxCount?: number;
};

/**
 * Read device SMS inbox — thin adapter only (PRD §7.0 catch-up / Full Rescan).
 */
export function readDeviceSmsInbox(
  options: ReadDeviceSmsOptions = {},
): Promise<CapturedSmsMessage[]> {
  const SmsAndroid = loadSmsAndroid();
  if (!SmsAndroid) {
    throw new Error('SMS inbox reader is not available on this build.');
  }

  const filter: Record<string, unknown> = {
    box: 'inbox',
    maxCount: options.maxCount ?? 500,
  };
  if (options.minDateMs != null) {
    filter.minDate = options.minDateMs;
  }

  return new Promise((resolve, reject) => {
    SmsAndroid.list(
      JSON.stringify(filter),
      (fail) => reject(new Error(fail || 'Could not read SMS inbox.')),
      (_count, smsList) => {
        try {
          const rows = JSON.parse(smsList) as SmsAndroidRow[];
          const messages = rows
            .map(mapRow)
            .filter((m): m is CapturedSmsMessage => m != null);
          resolve(messages);
        } catch {
          reject(new Error('Could not parse SMS inbox response.'));
        }
      },
    );
  });
}
