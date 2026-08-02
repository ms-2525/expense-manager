import SmsListener, {
  type ReceivedSmsMessage,
} from 'react-native-android-sms-listener';

import type { CapturedSmsMessage, SmsCaptureSubscription } from '../smsTypes';

/**
 * Listen for **one** incoming SMS at a time — no inbox re-query (PRD §7.0 live path).
 */
export function subscribeToIncomingSms(
  onMessage: (message: CapturedSmsMessage) => void,
): SmsCaptureSubscription {
  const subscription = SmsListener.addListener((msg: ReceivedSmsMessage) => {
    onMessage({
      body: msg.body,
      receivedAt: new Date().toISOString(),
      originatingAddress: msg.originatingAddress ?? null,
    });
  });

  return {
    remove: () => subscription.remove(),
  };
}
