import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

import { format, parseISO } from 'date-fns';

import { accountLabelForHome } from '@/domain/sms';
import type { SmsCandidate, SmsAccountChip } from '@/domain/sms';
import { formatSignedMoneyMinor } from '@/domain/money';

const SMS_CHANNEL_ID = 'sms-candidates';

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

function buildNotificationTitle(
  candidate: SmsCandidate,
  accounts: readonly SmsAccountChip[],
  currencySymbol: string,
): string {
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
  const date = format(parseISO(candidate.transactionDate), 'd MMM');
  return `${amount} · ${accountPart} · ${date}`;
}

export async function showSmsCandidateNotification(
  candidate: SmsCandidate,
  accounts: readonly SmsAccountChip[],
  currencySymbol: string,
): Promise<void> {
  if (Platform.OS !== 'android' || candidate.amountMinor == null) return;
  await ensureSmsNotificationSetup();
  await Notifications.scheduleNotificationAsync({
    content: {
      title: buildNotificationTitle(candidate, accounts, currencySymbol),
      body: candidate.body,
      data: { smsFingerprint: candidate.fingerprint },
      ...(Platform.OS === 'android'
        ? { channelId: SMS_CHANNEL_ID }
        : undefined),
    },
    trigger: null,
  });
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
